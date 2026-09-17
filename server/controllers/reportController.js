const Farm = require("../models/Farm");
const Animal = require("../models/Animal");
const AIRegister = require("../models/AIRegister");
const PregnancyTest = require("../models/PregnancyTest");
const Birth = require("../models/Birth");
const Issue = require("../models/Issue");
const {
    generatePDF,
    generateExcel,
    formatDate
} = require("../config/reportHelper");

// Range helpers

const getMonthRange = (month, year) => {
    const start = new Date(year, month - 1, 1);
    const end = new Date(year, month, 0, 23, 59, 59, 999);

    return { start, end };
};

const getYearRange = (year) => {
    const start = new Date(year, 0, 1, 0, 0, 0, 0);
    const end = new Date(year, 11, 31, 23, 59, 59, 999);

    return { start, end };
};

const getMonthName = (month, year) => {
    return new Date(year, month - 1, 1).toLocaleDateString("en-LK", { month: "long", timeZone: "Asia/Colombo" });
};

// Validate month / year params

const validateMonthYear = (month, year, res) => {
    if (!month || !year) {
        res.status(400).json({
            success: false,
            message: "Month and year are required."
        });
        return false;
    }

    if (month < 1 || month > 12) {
        res.status(400).json({
            success: false,
            message: "Month must be between 1 and 12."
        });
        return false;
    }

    return true;
};

// Validate year param

const validateYear = (year, res) => {
    if (!year) {
        res.status(400).json({
            success: false,
            message: "Year is required."
        });
    }

    return true;
};

// ================================
// Farmer reports
// ================================

const farmerMonthlyReport = async (req, res) => {
    try {

        const { format = "pdf", month, year } = req.query;

        if (!validateMonthYear(month, year, res)) return;

        const { start, end } = getMonthRange(Number(month), Number(year));

        const farmers = await Farm.find({
            createdAt: { $gte: start, $lte: end }
        }).populate("userId", "username").sort({ createdAt: 1 });

        const title = `Farmer Registration Report - ${getMonthName(Number(month), Number(year))} ${year}`;

        const headers = [
            "Reg. Number", "Farmer Name", "NIC",
            "Address", "Telephone", "District",
            "GS Division", "Vet. Division",
            "Registered By", "Date"
        ];

        const rows = farmers.map(f => [
            f.farmRegNumber,
            f.farmerName,
            f.nicNumber,
            f.address,
            f.telephoneNumber,
            f.district,
            f.gsDivision,
            f.veterinaryDivision,
            f.userId?.username || "-",
            formatDate(createdAt)
        ]);

        if (format === "excel") return await generateExcel(res, title, headers, rows);

        return generatePDF(res, title, headers, rows);

    } catch (err) {

        console.error(err);
        return res.status(500).json({
            success: false,
            message: "Error generating monthly farmer rport."
        });

    }
};

const farmerYearlyReport = async (req, res) => {
    try {

        const { format = "pdf", year } = req.query;

        if (!validateYear(year, res)) return;

        const { start, end } = getYearRange(Number(year));

        const farmers = await Farm.find({
            createdAt: { $gte: start, $lte: end }
        }).populate("userId", "username").sort({ createdAt: 1 });

        const title = `Farmer Registration Report - Year ${ year }`;

        const headers = [
            "Reg. Number", "Farmer Name", "NIC",
            "Address", "Telephone", "District",
            "GS Division", "Vet. Division",
            "Registered By", "Date"
        ];

        const rows = farmers.map(f => [
            f.farmRegNumber,
            f.farmerName,
            f.nicNumber,
            f.address,
            f.telephoneNumber,
            f.district,
            f.gsDivision,
            f.veterinaryDivision,
            f.userId?.username || "-",
            formatDate(createdAt)
        ]);

        if (format === "excel") return await generateExcel(res, title, headers, rows);

        return generatePDF(res, title, headers, rows);

    } catch (err) {

        console.error(err);
        return res.status(500).json({
            success: false,
            message: "Error generating yearly farmer rport."
        });

    }
};

// ================================
// Animal reports
// ================================

const animalMonthlyReport = async (req, res) => {
    try {

        const { format = "pdf", month, year, category, breed } = req.query;

        if (!validateMonthYear(month, year, res)) return;

        const { start, end } = getMonthRange(Number(month), Number(year));
        const filter = { createdAt: { $gte: start, $lte: end } };

        if (category) filter.category = category;
        if (breed) filter.breed = breed;

        const animals = await Animal.find(filter)
                                    .populate("farmId", "farmerName farmRegNumber")
                                    .populate("userId", "username")
                                    .sort({ createdAt: 1 });

        const title = `Animal Registration Report - ${getMonthName(Number(month), Number(year))} ${year}`;

        const headers = [
            "Ear Mark", "Name", "Gender",
            "Category", "Breed", "Breed Detail",
            "Birthdate", "Farmer", "Farm Reg. No.",
            "Registered By", "Date"
        ];

        const rows = animals.map(a => [
            a.earMark,
            a.name || "-",
            a.gender,
            a.category,
            a.breed,
            a.breedDetail || "-",
            formatDate(a.birthDate),
            a.farmId?.farmerName || "-",
            a.farmId?.farmRegNumber || "-",
            a.userId?.username || "-",
            formatDate(a.createdAt)
        ]);

        if (format === "excel") return await generateExcel(res, title, headers, rows);

        return generatePDF(res, title, headers, rows);

    } catch (err) {

        console.error(err);
        return res.status(500).json({
            success: false,
            message: "Error generating monthly animal report."
        });

    }
};

const animalYearlyReport = async (req, res) => {
    try {

        const { format = "pdf", year, category, breed } = req.query;

        if (!validateYear(year, res)) return;

        const { start, end } = getYearRange(Number(year));
        const filter = {createdAt: { $gte: start, $lte: end }};

        if (category) filter.category = category;
        if (breed) filter.breed = breed;

        const animals = await Animal.find(filter)
                                    .populate("farmId", "farmerName farmRegNumber")
                                    .populate("userId", "username")
                                    .sort({ createdAt: 1 });

        const title = `Animal Registration Report - Year ${year}`;

        const headers = [
            "Ear Mark", "Name", "Gender",
            "Category", "Breed", "Breed Detail",
            "Birthdate", "Farmer", "Farm Reg. No.",
            "Registered By", "Date"
        ];

        const rows = animals.map(a => [
            a.earMark,
            a.name || "-",
            a.gender,
            a.category,
            a.breed,
            a.breedDetail || "-",
            formatDate(a.birthDate),
            a.farmId?.farmerName || "-",
            a.farmId?.farmRegNumber || "-",
            a.userId?.username || "-",
            formatDate(a.createdAt)
        ]);

        if (format === "excel") return await generateExcel(res, title, headers, rows);

        return generatePDF(res, title, headers, rows);

    } catch (err) {

        console.error(err);
        return res.status(500).json({
            success: false,
            message: "Error generating yearly animal report."
        });

    }
};

// ================================
// AI Register reports
// ================================

const aiMonthlyReport = async (req, res) => {
    try {

        const { format = "pdf", month, year } = req.query;

        if (!validateMonthYear(month, year, res)) return;

        const { start, end } = getMonthRange(Number(month), Number(year));
        const aiRecords = await AIRegister.find({
            aiDate: { $gte: start, $lte: end }
        })
            .populate("animalId", "earMark name")
            .populate("farmId", "farmerName farmRegNumber")
            .populate("userId", "username")
            .sort({ aiDate: 1 });

        const title = `AI Register Report - ${getMonthName(Number(month), Number(year))} ${year}`;

        const headers = [
            "AI Date", "Certificate No.", "Technician No.",
            "PUNGAWA No.", "Ear Mark", "Animal Name",
            "Farmer", "Farm Reg. No.", "Past Birth Date",
            "Past Heifer Type", "Recorded By"
        ];

        const rows = aiRecords.map(ai => [
            formatDate(ai.aiDate),
            ai.aiCertificateNumber,
            ai.technicianId || "-",
            ai.numberPungawa || "-",
            ai.animalId?.earMark || "-",
            ai.animalId?.name || "-",
            ai.farmId?.farmerName || "-",
            ai.farmId?.farmRegNumber || "-",
            formatDate(ai.pastBirthDate),
            ai.pastBirthHeiferType || "-",
            ai.userId?.username || "-"
        ]);

        if (format === "excel") return await generateExcel(res, title, headers, rows);
        
        return generatePDF(res, title, headers, rows);

    } catch (err) {

        console.error(err);
        return res.status(500).json({
            success: false,
            message: "Error generating monthly AI report."
        });
        
    }
};

const aiYearlyReport = async (req, res) => {
    try {

        const { format = "pdf", year } = req.query;

        if (!validateYear(year, res)) return;

        const { start, end } = getYearRange(Number(year));
        const aiRecords = await AIRegister.find({
            aiDate: { $gte: start, $lte: end }
        })
            .populate("animalId", "earMark name")
            .populate("farmId", "farmerName farmRegNumber")
            .populate("userId", "username")
            .sort({ aiDate: 1 });

        const title = `AI Register Report - Year ${year}`;

        const headers = [
            "AI Date", "Certificate No.", "Technician No.",
            "PUNGAWA No.", "Ear Mark", "Animal Name",
            "Farmer", "Farm Reg. No.", "Past Birth Date",
            "Past Heifer Type", "Recorded By"
        ];

        const rows = aiRecords.map(ai => [
            formatDate(ai.aiDate),
            ai.aiCertificateNumber,
            ai.technicianId || "-",
            ai.numberPungawa || "-",
            ai.animalId?.earMark || "-",
            ai.animalId?.name || "-",
            ai.farmId?.farmerName || "-",
            ai.farmId?.farmRegNumber || "-",
            formatDate(ai.pastBirthDate),
            ai.pastBirthHeiferType || "-",
            ai.userId?.username || "-"
        ]);

        if (format === "excel") return await generateExcel(res, title, headers, rows);
        
        return generatePDF(res, title, headers, rows);

    } catch (err) {

        console.error(err);
        return res.status(500).json({
            success: false,
            message: "Error generating yearly AI report."
        });
        
    }
};

// ================================
// Pregnancy reports
// ================================

const pregnancyMonthlyReport = async (req, res) => {
    try {

        const { format = "pdf", month, year, status } = req.query;

        if (!validateMonthYear(month, year, res)) return;

        const { start, end } = getMonthRange(Number(month), Number(year));

        const filter = { testDate: { $gte: start, $lte: end } };
        if (status) filter.status = status;

        const records = await PregnancyTest.find(filter)
                                            .populate("animalId", "earMark name")
                                            .populate({
                                                path: "aiRegisteredId",
                                                populate: { path: "farmId", select: "farmerName farmRegNumber" }
                                            })
                                            .sort({ testDate: 1 });

        const title = `Pregnancy Test Report - ${getMonthName(Number(month), Number(year))} ${year}`;

        const headers = [
            "Test Date", "Status", "Ear Mark",
            "Animal Name", "AI Date",
            "Farmer", "Farm Reg. No."
        ];

        const rows = records.map(p => [
            formatDate(p.testDate),
            p.status,
            p.animalId?.earMark || "-",
            p.animalId?.name || "-",
            formatDate(p.aiRegisteredId?.aiDate),
            p.aiRegisteredId?.farmId?.farmerName || "-",
            p.aiRegisteredId?.farmId?.farmRegNumber || "-"
        ]);

        if (format === "excel") return await generateExcel(res, title, headers, rows);
        return generatePDF(res, title, headers, rows);

    } catch (err) {

        console.error(err);
        return res.status(500).json({
            success: false,
            message: "Error generating monthly pregnancy report."
        });

    }
};

const pregnancyYearlyReport = async (req, res) => {
    try {

        const { format = "pdf", year, status } = req.query;

        if (!validateYear(year, res)) return;

        const { start, end } = getYearRange(Number(year));

        const filter = { testDate: { $gte: start, $lte: end } };
        if (status) filter.status = status;

        const records = await PregnancyTest.find(filter)
                                            .populate("animalId", "earMark name")
                                            .populate({
                                                path: "aiRegisteredId",
                                                populate: { path: "farmId", select: "farmerName farmRegNumber" }
                                            })
                                            .sort({ testDate: 1 });

        const title = `Pregnancy Test Report - Year ${year}`;

        const headers = [
            "Test Date", "Status", "Ear Mark",
            "Animal Name", "AI Date",
            "Farmer", "Farm Reg. No."
        ];

        const rows = records.map(p => [
            formatDate(p.testDate),
            p.status,
            p.animalId?.earMark || "-",
            p.animalId?.name || "-",
            formatDate(p.aiRegisteredId?.aiDate),
            p.aiRegisteredId?.farmId?.farmerName || "-",
            p.aiRegisteredId?.farmId?.farmRegNumber || "-"
        ]);

        if (format === "excel") return await generateExcel(res, title, headers, rows);
        return generatePDF(res, title, headers, rows);

    } catch (err) {

        console.error(err);
        return res.status(500).json({
            success: false,
            message: "Error generating yearly pregnancy report."
        });

    }
};

// ================================
// Birth reports
// ================================

const birthMonthlyReport = async (req, res) => {
    try {

        const { format = "pdf", month, year, heiferType } = req.query;

        if (!validateMonthYear(month, year, res)) return;

        const { start, end } = getMonthRange(Number(month), Number(year));

        const filter = { birthDate: { $gte: start, $lte: end } };
        if (heiferType) filter.heiferType = heiferType;

        const records = await Birth.find(filter)
                                    .populate("animalId", "earMark name")
                                    .populate({
                                        path: "aiRegisteredId",
                                        populate: { path: "farmId", select: "farmerName farmRegNumber" }
                                    })
                                    .sort({ birthDate: 1 });

        const title = `Birth Records Report - ${getMonthName(Number(month), Number(year))} ${year}`;

        const headers = [
            "Birth Date", "Heifer Type", "Ear Mark",
            "Animal Name", "AI Date",
            "Farmer", "Farm Reg. No."
        ];

        const rows = records.map(b => [
            formatDate(b.birthDate),
            b.heiferType,
            b.animalId?.earMark || "-",
            b.animalId?.name || '-',
            formatDate(b.aiRegisteredId?.aiDate),
            b.aiRegisteredId?.farmId?.farmerName || '-',
            b.aiRegisteredId?.farmId?.farmRegNumber || '-',
        ]);

        if (format === 'excel') return await generateExcel(res, title, headers, rows);
        return generatePDF(res, title, headers, rows);

    } catch (err) {

        console.error(err);
        return res.status(500).json({
            success: false,
            message: "Error generating monthly birth report."
        });

    }
};

const birthYearlyReport = async (req, res) => {
    try {

        const { format = "pdf", year, heiferType } = req.query;

        if (!validateYear(year, res)) return;

        const { start, end } = getYearRange(Number(year));

        const filter = { birthDate: { $gte: start, $lte: end } };
        if (heiferType) filter.heiferType = heiferType;

        const records = await Birth.find(filter)
                                    .populate("animalId", "earMark name")
                                    .populate({
                                        path: "aiRegisteredId",
                                        populate: { path: "farmId", select: "farmerName farmRegNumber" }
                                    })
                                    .sort({ birthDate: 1 });

        const title = `Birth Records Report - Year ${year}`;

        const headers = [
            "Birth Date", "Heifer Type", "Ear Mark",
            "Animal Name", "AI Date",
            "Farmer", "Farm Reg. No."
        ];

        const rows = records.map(b => [
            formatDate(b.birthDate),
            b.heiferType,
            b.animalId?.earMark || "-",
            b.animalId?.name || '-',
            formatDate(b.aiRegisteredId?.aiDate),
            b.aiRegisteredId?.farmId?.farmerName || '-',
            b.aiRegisteredId?.farmId?.farmRegNumber || '-',
        ]);

        if (format === 'excel') return await generateExcel(res, title, headers, rows);
        return generatePDF(res, title, headers, rows);

    } catch (err) {

        console.error(err);
        return res.status(500).json({
            success: false,
            message: "Error generating yearly birth report."
        });

    }
};

// ================================
// Issue reports
// ================================

const issueMonthlyReport = async (req,res) => {
    try {

        const { format = "pdf", month, year, environmentIssue, otherIssue } = req.query;

        if (!validateMonthYear(month, year, res)) return;

        const { start, end } = getMonthRange(Number(month), Number(year));

        const filter = { recordedDate: { $gte: start, $lte: end } };
        
        if (environmentIssue) filter.environmentIssue = environmentIssue;
        if (otherIssue) filter.otherIssue = otherIssue;

        const records = await Issue.find(filter)
            .populate("farmId", "farmerName farmRegNumber gsDivision district")
            .populate("userId", "username")
            .sort({ recordedDate: 1 });

    const title = `Issue Report - ${getMonthName(Number(month), Number(year))} ${year}`;

    const headers = [
      "Recorded Date", "Farmer", "Farm Reg. No.",
      "District", "GS Division",
      "Environment Issue", "Other Issue",
      "Description", "Recorded By"
    ];

    const rows = records.map(i => [
      formatDate(i.recordedDate),
      i.farmId?.farmerName || '-',
      i.farmId?.farmRegNumber || '-',
      i.farmId?.district || '-',
      i.farmId?.gsDivision || '-',
      i.environmentIssue,
      i.otherIssue,
      i.description || '-',
      i.userId?.username || '-',
    ]);

    if (format === 'excel') return await generateExcel(res, title, headers, rows);
    return generatePDF(res, title, headers, rows);

    } catch (err) {

        console.error(err);
        return res.status(500).json({
            success: false,
            message: "Error generating monthly issue report."
        });

    }
};

const issueYearlyReport = async (req,res) => {
    try {

        const { format = "pdf", year, environmentIssue, otherIssue } = req.query;

        if (!validateYear(year, res)) return;

        const { start, end } = getYearRange(Number(year));

        const filter = { recordedDate: { $gte: start, $lte: end } };
        
        if (environmentIssue) filter.environmentIssue = environmentIssue;
        if (otherIssue) filter.otherIssue = otherIssue;

        const records = await Issue.find(filter)
            .populate("farmId", "farmerName farmRegNumber gsDivision district")
            .populate("userId", "username")
            .sort({ recordedDate: 1 });

    const title = `Issue Report - Year ${year}`;

    const headers = [
      "Recorded Date", "Farmer", "Farm Reg. No.",
      "District", "GS Division",
      "Environment Issue", "Other Issue",
      "Description", "Recorded By"
    ];

    const rows = records.map(i => [
      formatDate(i.recordedDate),
      i.farmId?.farmerName || '-',
      i.farmId?.farmRegNumber || '-',
      i.farmId?.district || '-',
      i.farmId?.gsDivision || '-',
      i.environmentIssue,
      i.otherIssue,
      i.description || '-',
      i.userId?.username || '-',
    ]);

    if (format === 'excel') return await generateExcel(res, title, headers, rows);
    return generatePDF(res, title, headers, rows);

    } catch (err) {

        console.error(err);
        return res.status(500).json({
            success: false,
            message: "Error generating yearly issue report."
        });

    }
};

module.exports = {
    farmerMonthlyReport,
    farmerYearlyReport,
    animalMonthlyReport,
    animalYearlyReport,
    aiMonthlyReport,
    aiYearlyReport,
    pregnancyMonthlyReport,
    pregnancyYearlyReport,
    birthMonthlyReport,
    birthYearlyReport,
    issueMonthlyReport,
    issueYearlyReport,
};