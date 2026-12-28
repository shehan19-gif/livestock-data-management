const Farm = require("../models/Farm");
const Animal = require("../models/Animal");
const User = require("../models/User");

const MIN_CHARS = 1;
const MAX_CHARS = 60;
const DEFAULT_LIMIT = 5;
const MAX_LIMIT = 10;

// Escape user inputs so charcters like ( ) . * are searched literally
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]]/g, '\\$&');

// Any of these fields contain the text filter
const anyField = (fields, q) => {
  const regex = escapeRegex(q);
  return {
    $or: fields.map((f) => ({
      $expr: { $regexMatch: { input: { $toString: `$${f}` }, regex, options: 'i' } },
    })),
  };
};

const globalSearch = async (req, res) => {
    try {
        const q = String(req.query.q || '').trim();

        if (q.length < MIN_CHARS) {
            return res.status(400).json({
                success: false,
                message: 'Type something to search.'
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
        const isAdmin = req.user?.role === 'Admin';

        const farmFilter = anyField(
            ['farmerName', 'farmRegNumber', 'nicNumber', 'telephoneNumber',
            'address', 'district', 'gsDivision', 'divisionalSecretariat'],
            q
        );
        const animalFilter = anyField(['earMark', 'name'], q);
        const userFilter   = anyField(['username', 'email'], q);

        const [farms, farmTotal, animals, animalTotal, users, userTotal] = await Promise.all([
            Farm.find(farmFilter)
                .sort({ createdAt: -1 }).limit(limit)
                // .populate("farmerId", "farmerName farmRegNumber")
                .select("earMark name category breed farmerId")
                .lean(),
            Farm.countDocuments(farmFilter),

            Animal.find(animalFilter)
                .sort({ createdAt: -1 }).limit(limit)
                // .populate("farmerId", "farmerName farmRegNumber")
                // .select("earMark name category breed farmerId")
                .lean(),
            Animal.countDocuments(animalFilter),

            // Technicians never see user accounts
            isAdmin ? User.find(userFilter).sort({ createdAt: -1 }).limit(limit).select("username email role").lean() : [],

            isAdmin ? User.countDocuments(userFilter) : 0
        ]);

        // CHANGED: look up the owners of the matched animals ourselves
        const farmRefs = animals.map((a) => a.farmerId || a.farmerId).filter(Boolean);
        const owners = farmRefs.length ? await Farm.find({ _id: { $in: farmRefs } }).select('farmerName farmRegNumber').lean() : [];
        const ownerById = new Map(owners.map((f) => [String(f._id), f]));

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
                items: animals.map((a) => {
                    const owner = ownerById.get(String(a.farmId || a.farmerId));
                    
                    return { 
                        type: 'animal',
                        id: String(a._id),
                        earMark: a.earMark,
                        farmRegNumber: a.farmerId?.farmRegNumber || null,
                        title: `Ear mark ${a.earMark}${a.name ? ` — ${a.name}` : ''}`,
                        subtitle: [a.category, a.breed, a.farmerId ? `${a.farmerId.farmerName} (${a.farmerId.farmRegNumber})` : null].filter(Boolean).join(' · ')
                    }
                })
            },
            {
                type: 'user',
                label: 'Users',
                total: userTotal,
                items: users.map((u) => ({
                    type: 'user',
                    id: String(u._id),
                    title: u.username,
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
        return res.status(500).json({
            success: false,
            message: `Error while searching: ${err.message}`
        });

    }
}

module.exports = { globalSearch };