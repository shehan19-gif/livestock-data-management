const Farm = require("../models/Farm");
const Animal = require("../models/Animal");
const User = require("../models/User");

const MIN_CHARS = 2;
const MAX_CHARS = 60;
const DEFAULT_LIMIT = 5;
const MAX_LIMIT = 10;

// Escape user inputs so charcters like ( ) . * are searched literally
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]]/g, '\\$&');

// Any of these fields contain the text filter
const anyField = (fields, rx) => ({ $or: fields.map((f) => ({ [f]: rx })) });

const globalSearch = async (req, res) => {
    try {
        const q = String(req.query.q || '').trim();

        if (q.length < MIN_CHARS) {
            return res.status(400).json({
                success: false,
                message: `Enter at least ${MIN_CHARS} characters to search.`
            });
        }

        if (q.length > MAX_CHARS) {
            return res.status(400).json({
                success: false,
                message: `Search text cannot exceed ${MAX_CHARS} characters.`
            });
        }

        const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || DEFAULT_LIMIT, 1), MAX_LIMIT);
        const rx =  new RegExp(escapeRegex(q), "i");
        const isAdmin = req.user.role === "Admin";

        const farmFilter = anyField(['farmerName', 'farmRegNumber', 'nicNumber', 'telephoneNumber', 'address', 'district', 'gsDivision', 'divisionalSecretariat'], rx);
        const animalFilter = anyField(['earmark', 'name'], rx);
        const userFilter = anyField(['username', 'email'], rx);

        const [farms, farmTotal, animals, animalTotal, users, userTotal] = await Promise.all([
            Farm.find(farmFilter)
                .sort({ createdAt: -1 }).limit(limit)
                .populate("farmerId", "farmerName farmRegNumber")
                .select("earMark name category breed farmerId")
                .lean(),
            Farm.countDocuments(farmFilter),

            Animal.find(animalFilter)
                .sort({ createdAt: -1 }).limit(limit)
                .populate("farmerId", "farmerName farmRegNumber")
                .select("earMark name category breed farmerId")
                .lean(),
            Animal.countDocuments(animalFilter),

            // Technicians never see user accounts
            isAdmin ? User.find(userFilter).sort({ createdAt: -1 }).limit(limit).select("username email role").lean() : [],

            isAdmin ? User.countDocuments(userFilter) : 0
        ]);

        const groups = [
            {
                type: "farm",
                label: "Owners & Farms",
                total: farmTotal,
                items: farms.map((f) => ({
                    type: "farm",
                    id: String(f._id),
                    farmRegNumber: f.farmRegNumber,
                    title: f.farmerName,
                    subtitle: [f.farmRegNumber, f.district, f.gsDivision].filter(Boolean).join(" . ")
                }))
            },
            {
                type: 'animal',
                label: 'Animals',
                total: animalTotal,
                items: animals.map((a) => ({
                    type: 'animal',
                    id: String(a._id),
                    earMark: a.earMark,
                    farmRegNumber: a.farmerId?.farmRegNumber || null,
                    title: `Ear mark ${a.earMark}${a.name ? ` — ${a.name}` : ''}`,
                    subtitle: [a.category, a.breed, a.farmerId ? `${a.farmerId.farmerName} (${a.farmerId.farmRegNumber})` : null].filter(Boolean).join(' · ')
                }))
            },
            {
                type:  'user',
                label: 'Users',
                total: userTotal,
                items: users.map((u) => ({
                    type:     'user',
                    id:       String(u._id),
                    title:    u.username,
                    subtitle: `${u.role} · ${u.email}`
                })),
            }
        ].filter((g) => g.items.length > 0);

        return res.status(200).json({
            success: true,
            query: q,
            total: farmTotal + animalTotal + userTotal,
            groups,
        });

    } catch (err) {

        console.error(err);
        return res.status(500).json({ success: false, message: 'Error while searching.' });

    }
}

module.exports = { globalSearch };