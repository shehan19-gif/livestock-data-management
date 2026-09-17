const Farm = require("../models/Farm");
const Animal = require("../models/Animal");
const AIRegister = require("../models/AIRegister");
const PregnancyTest = require("../models/PregnancyTest");
const Birth = require("../models/Birth");
const Issue = require("../models/Issue");

// Helpers

const getMonthRange = (month, year) => {
    const start = new Date(year, month - 1, 1);
    const end = new Date(year, month, 0, 23, 59, 59, 999);

    return { start, end };
};

const getDayRange = (dateStr) => {
    const date = new Date(dateStr);
    const start = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0);
    const end = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 23, 59, 59, 999);

    return { start, end };
};

// Total counts - Overall system totals

const getTotalCounts = async (req, res) => {
    try {

        const [
            totalFarmers,
            totalAnimals,
            totalAI,
            totalPregnancies,
            totalBirths,
            totalIssues,
            pregnantCount,
            notPregnantCount,
            maleBirths,
            femaleBirths,
            envIssues,
            otherIssues
        ] = await Promise.all([
            Farm.countDocuments(),
            Animal.countDocuments(),
            AIRegister.countDocuments(),
            PregnancyTest.countDocuments(),
            Birth.countDocuments(),
            Issue.countDocuments(),
            PregnancyTest.countDocuments({ status: "Pregnant" }),
            PregnancyTest.countDocuments({ status: "NotPregnant" }),
            Birth.countDocuments({ heiferType: "Male" }),
            Birth.countDocuments({ heiferType: "Female" }),
            Issue.countDocuments({ environmentIssue: "Yes" }),
            Issue.countDocuments({ otherIssue: "Yes" })
        ]);

        return res.status(200).json({
            success: true,
            data: {
                farmers: {
                    total: totalFarmers
                },

                animals: {
                    total: totalAnimals
                },
                ai: {
                    total: totalAI,
                    pregnant: pregnantCount,
                    notPregnant: notPregnantCount
                },
                births: {
                    total: totalBirths,
                    male: maleBirths,
                    female: femaleBirths
                },
                issues: {
                    total: totalIssues,
                    environment: envIssues,
                    other: otherIssues
                }
            }
        });

    } catch (err) {

        console.error(err);
        return res.status(500).json({
            success: false,
            message: "Error fetching total counts."
        });
    }
};

// Daily totals - Stats for a specific date

const getDailyStats = async (req, res) => {
    try {

        const { date } = req.query;

        if (!date) {
            return res.status(400).json({
                success: false,
                message: "Date is required. Format: YYYY-MM-DD"
            });
        }

        const { start, end } = getDayRange(date);

        const [
            farmersToday,
            animalsToday,
            aiToday,
            pregnancyToday,
            birthsToday,
            issuesToday
        ] = await Promise.all([
            Farm.countDocuments({ createdAt: { $gte: start, $lte: end } }),
            Animal.countDocuments({ createdAt: { $gte: start, $lte: end } }),
            AIRegister.countDocuments({ aiDate: { $gte: start, $lte: end } }),
            PregnancyTest.countDocuments({ testDate: { $gte: start, $lte: end } }),
            Birth.countDocuments({ birthDate: { $gte: start, $lte: end } }),
            Issue.countDocuments({ recordedDate: { $gte: start, $lte: end } })
        ]);

        return res.status(200).json({
            success: true,
            data: {
                date,
                farmers: farmersToday,
                animals: animalsToday,
                ai: aiToday,
                pregnancy: pregnancyToday,
                births: birthsToday,
                issues: issuesToday
            }
        });

    } catch (err) {

        console.error(err);
        return res.status(500).json({
            success: false,
            message: "Error fetching daily stats."
        });

    }
};

// Monthly totals - Stats per month for a year

const getMonthlyStats = async (req, res) => {
    try {

        const { year } = req.query;

        if (!year) {
            return res.status(400).json({
                success: false,
                message: "Year is required"
            });
        }

        const months = Array.from({ length: 12 }, (_, i) => i + 1);
        const monthNames = ["jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

        const results = await Promise.all(
            months.map(async (month) => {
                const { start, end } = getMonthRange(month, Number(year));

                const [farmers, animals, ai, pregnancy, births, issues] = await Promise.all([
                    Farm.countDocuments({ createdAt: { $gte: start, $lte: end } }),
                    Animal.countDocuments({ createdAt: { $gte: start, $lte: end } }),
                    AIRegister.countDocuments({ aiDate: { $gte: start, $lte: end } }),
                    PregnancyTest.countDocuments({ testDate: { $gte: start, $lte: end } }),
                    Birth.countDocuments({ birthDate: { $gte: start, $lte: end } }),
                    Issue.countDocuments({ recordedDate: { $gte: start, $lte: end } })
                ]);
                
                return {
                    month: monthNames[month - 1],
                    farmers,
                    animals,
                    ai,
                    pregnancy,
                    births,
                    issues
                };
            })

        );

        return res.status(200).json({
            success: true,
            data: {
                year,
                results
            }
        });

    } catch (err) {

        console.error(err);
        return res.status(500).json({
            success: false,
            message: "Error fetching monthly stats."
        });

    }
};

// Yearly totals - Stats per year overall

const getYearlyStats = async (req, res) => {
    try {

        const firstFarm = await Farm.findOne().sort({ createdAt: 1 });
        
        const startYear = firstFarm
        ? new Date(firstFarm.createdAt).getFullYear()
        : new Date().getFullYear();

        const endYear = new Date().getFullYear();

        const years = Array.from(
            { length: endYear - startYear + 1 },
            (_, i) => startYear + i
        );

        const results = await Promise.all(
            years.map(async (year) => {
                const start = new Date(year, 0, 1);
                const end = new Date(year, 11, 31, 23, 59, 59, 999);

                const [farmers, animals, ai, births, issues] = await Promise.all([
                    Farm.countDocuments({ createdAt: { $gte: start, $lte: end } }),
                    Animal.countDocuments({ createdAt: { $gte: start, $lte: end } }),
                    AIRegister.countDocuments({ aiDate: { $gte: start, $lte: end } }),
                    Birth.countDocuments({ birthDate: { $gte: start, $lte: end } }),
                    Issue.countDocuments({ recordedDate: { $gte: start, $lte: end } })
                ]);

                return {
                    year,
                    farmers,
                    animals,
                    ai,
                    births,
                    issues
                };
            })
        );

        return res.status(200).json({
            success: true,
            data: results
        });

    } catch (err) {

        console.error(err);
        return res.status(500).json({
            success: false,
            message: "Error fetching yearly stats."
        });

    }
};

// Breed-wise breakdown

const getBreedStats = async (req, res) => {
    try {

        const { month, year } = req.query;

        const filter = {};

        if (month && year) {
            const { start, end } = getMonthRange(Number(month), Number(year));
            filter.createdAt = { $gte: start, $lte: end };
        }

        const breedStats = await Animal.aggregate([
            { $match: filter },
            {
                $group: {
                    _id: { breed: "$breed", breedDetail: "$breedDetail" },
                    count: { $sum: 1 }
                }
            },
            { $sort: { count: -1 } }
        ]);

        const formatted = breedStats.map(b => ({
            breed: b._id.breed,
            breedDetail: b._id.breedDetail || "N/A",
            count: b.count,
            label: b._id.breedDetail 
                ? `${b._id.breed} - ${b._id.breedDetail}`
                : b._id.breed 
        }));

        return res.status(200).json({
            success: true,
            data: formatted
        });

    } catch (err) {

        console.error(err);
        return res.status(500).json({
            success: false,
            message: "Error fetching bredd stats."
        });

    }
};

// Category-wise breakdown

const getCategoryStats = async (req, res) => {
    try {

        const { month, year } = req.query;

        const filter = {};

        if (month && year) {
            const { start, end } = getMonthRange(Number(month), Number(year));
            filter.createdAt = { $gte: start, $lte: end };
        }

        const categoryStats = await Animal.aggregate([
            { $match: filter },
            {
                $group: {
                    _id: "$category",
                    count: { $sum: 1 }
                }
            },
            { $sort: { count: -1 } }
        ]);

        return res.status(200).json({
            success: true,
            data: categoryStats.map(c => ({
                category: c._id,
                count: c.count
            }))
        });

    } catch (err) {

        console.error(err);
        return res.status(500).json({
            success: false,
            message: "Error fetching category stats."
        });

    }
};

// District / GS Division breakdown

const getLocationStats = async (req, res) => {
    try {

        const { month, year } = req.query;

        const filter = {};
        
        if (month && year) {
            const { start, end } = getMonthRange(Number(month), Number(year));
            filter.createdAt = { $gte: start, $lte: end };
        }

        const [districtStats, gsDivisionStats] = await Promise.all([
            Farm.aggregate([
                { $match: filter },
                {
                    $group: {
                        _id: "$district",
                        count: { $sum: 1 }
                    }
                },
                { $sort: { count: -1 } }
            ]),

            Farm.aggregate([
                { $match: filter },
                {
                    $group: {
                        _id: "$gsDivision",
                        count: { $sum: 1 }
                    }
                },
                { $sort: { count: -1 } }
            ])

        ]);

        return res.status(200).json({
            success: true,
            data: {
                districts: districtStats.map(d => ({
                    district: d._id,
                    count: d.count
                })),
                gsDivisions: gsDivisionStats.map(g => ({
                    gsDivision: g._id,
                    count: g.count
                }))
            }
        });

    } catch (err) {

        console.error(err);
        return res.status(500).json({
            success: false,
            message: "Error fetching location stats."
        });

    }
};

// Full dashboard summary

const getDashboardSummary = async (req, res) => {
    try {

        const now = new Date();
        const month = now.getMonth() + 1;
        const year = now.getFullYear();
        const today = now.toISOString().split("T")[0];

        const { start: monthStart, end: monthEnd } = getMonthRange(month, year);
        const { start: dayStart, end: dayEnd } = getDayRange(today);

        const [
            // All time totals
            totalFarmers,
            totalAnimals,
            totalAI,
            totalBirths,
            totalIssues,

            // This month
            farmersThisMonth,
            animalsThisMonth,
            aiThisMonth,
            birthsThisMonth,
            issuesThisMonth,

            // Today
            farmersToday,
            animalsToday,
            aiToday,

            // Pregnancy breakdown
            pregnant,
            notPregnant,

            // Birth breakdown
            maleBirths,
            femaleBirths,

            // Issue breakdown
            envIssues,
            otherIssues
        ] = await Promise.all([
            Farm.countDocuments(),
            Animal.countDocuments(),
            AIRegister.countDocuments(),
            Birth.countDocuments(),
            Issue.countDocuments(),
            Farm.countDocuments({ createdAt: { $gte: monthStart, $lte: monthEnd } }),
            Animal.countDocuments({ createdAt: { $gte: monthStart, $lte: monthEnd } }),
            AIRegister.countDocuments({ aiDate: { $gte: monthStart, $lte: monthEnd } }),
            Birth.countDocuments({ birthDate: { $gte: monthStart, $lte: monthEnd } }),
            Issue.countDocuments({ recordedDate: { $gte: monthStart, $lte: monthEnd } }),
            Farm.countDocuments({ createdAt: { $gte: dayStart, $lte: dayEnd } }),
            Animal.countDocuments({ createdAt: { $gte: dayStart, $lte: dayEnd } }),
            AIRegister.countDocuments({ aiDate: { $gte: dayStart, $lte: dayEnd } }),
            PregnancyTest.countDocuments({ status: "Pregnant" }),
            PregnancyTest.countDocuments({ status: "NotPregnant" }),
            Birth.countDocuments({ heiferType: "Male" }),
            Birth.countDocuments({ heiferType: "Female" }),
            Issue.countDocuments({ environmentIssue: "Yes" }),
            Issue.countDocuments({ otherIssue: "Yes" })
        ]);

        return res.status(200).json({
            success: true,
            data: {
                allTime: {
                    farmers: totalFarmers,
                    animals: totalAnimals,
                    ai: totalAI,
                    births: totalBirths,
                    issues: totalIssues
                },

                thisMonth: {
                    month: month,
                    year: year,
                    farmers: farmersThisMonth,
                    animals: animalsThisMonth,
                    ai: aiThisMonth,
                    births: birthsThisMonth,
                    issues: issuesThisMonth
                },

                today: {
                    date: today,
                    farmers: farmersToday,
                    animals: animalsToday,
                    ai: aiToday
                },

                pregnancy: {
                    pregnant: pregnant,
                    notPregnant: notPregnant,
                    total: pregnant + notPregnant
                },

                births: {
                    male: maleBirths,
                    female: femaleBirths,
                    total: totalBirths
                },

                issues: {
                    environment: envIssues,
                    other: otherIssues,
                    total: totalIssues
                }
            }
        });

    } catch (err) {

        console.error(err);
        return res.status(500).json({
            success: false,
            message: "Error fetching dashboard summary."
        });
    }
};

module.exports = {
    getTotalCounts,
    getDailyStats,
    getMonthlyStats,
    getYearlyStats,
    getBreedStats,
    getCategoryStats,
    getLocationStats,
    getDashboardSummary
};