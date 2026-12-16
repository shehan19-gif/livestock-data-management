const Farm = require("../models/Farm");
const Animal = require("../models/Animal");
const AIRegister = require("../models/AIRegister");
const PregnancyTest = require("../models/PregnancyTest");
const Birth = require("../models/Birth");
const Issue = require("../models/Issue");
const User = require("../models/User");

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

const formatDate = (date) => {
    if (!date) return null;

    return new Date(date).toLocaleDateString("en-LK", {
        timeZone: "Asia/Colombo",
        year: "numeric",
        month: "short",
        day: "numeric"
    });
};

// Validate params

const validateParams = (period, month, year, res) => {
    if (!year) {
        res.status(400).json({
            success: false,
            message: "Year is required."
        });

        return false;
    }

    if (period === "monthly") {
        if (!month) {
            res.status(400).json({
                success: false,
                message: "Month is required for monthly reports."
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
    }

    return true;
};

// Get date range based on period

const getRange = (period, month, year) => {
    if (period === "monthly") return getMonthRange(Number(month), Number(year));

    return getYearRange(Number(year));
};

// Report label

const getLabel = (period, month, year) => {
    if (period === "monthly") return `${getMonthName(Number(month), Number(year))} ${year}`;

    return `Year ${year}`;
};

// ══════════════════════════════════════════════════════════════
//  Farm registration report
// ══════════════════════════════════════════════════════════════
const farmerReport = async (req, res) => {
  try {
    const { period = 'monthly', month, year } = req.query;

    if (!validateParams(period, month, year, res)) return;

    const { start, end } = getRange(period, month, year);

    const farmers = await Farm.find({
      createdAt: { $gte: start, $lte: end },
    })
      .populate('technicianId', 'username')
      .sort({ createdAt: 1 })
      .lean();

    const data = farmers.map((f, index) => ({
      no: index + 1,
      farmRegNumber: f.farmRegNumber,
      farmerName: f.farmerName,
      nicNumber: f.nicNumber,
      address: f.address,
      telephoneNumber: f.telephoneNumber,
      district: f.district,
      divisionalSecretariat: f.divisionalSecretariat,
      veterinaryDivision: f.veterinaryDivision,
      gsDivision: f.gsDivision,
      registeredBy: f.technicianId?.username || '-',
      registeredDate: formatDate(f.createdAt),
      // Animal summary counts
      milkingEuropean: f.animals?.cows?.milking?.european || 0,
      milkingIndian: f.animals?.cows?.milking?.indian || 0,
      milkingLocal: f.animals?.cows?.milking?.local || 0,
      heifersEuropean: f.animals?.cows?.heifers?.european || 0,
      heifersIndian: f.animals?.cows?.heifers?.indian || 0,
      heifersLocal: f.animals?.cows?.heifers?.local || 0,
      cubsEuropean: f.animals?.cows?.cubs?.european || 0,
      cubsIndian: f.animals?.cows?.cubs?.indian || 0,
      cubsLocal: f.animals?.cows?.cubs?.local || 0,
      bullsEuropean: f.animals?.cows?.bulls?.european || 0,
      bullsIndian: f.animals?.cows?.bulls?.indian || 0,
      bullsLocal: f.animals?.cows?.bulls?.local || 0,
    }));

    return res.status(200).json({
      reportTitle:  'Farm Registration Report',
      period:       getLabel(period, month, year),
      periodType:   period,
      totalRecords: data.length,
      generatedAt:  new Date().toLocaleString('en-LK', { timeZone: 'Asia/Colombo' }),
      columns: [
        { key: 'no', label: 'No.' },
        { key: 'farmRegNumber', label: 'Reg. Number' },
        { key: 'farmerName', label: 'Farmer Name' },
        { key: 'nicNumber', label: 'NIC' },
        { key: 'address', label: 'Address' },
        { key: 'telephoneNumber', label: 'Telephone' },
        { key: 'district', label: 'District' },
        { key: 'divisionalSecretariat', label: 'Divisional Secretariat' },
        { key: 'veterinaryDivision', label: 'Veterinary Division' },
        { key: 'gsDivision', label: 'GS Division' },
        { key: 'milkingEuropean', label: 'Milking (European)' },
        { key: 'milkingIndian', label: 'Milking (Indian)' },
        { key: 'milkingLocal', label: 'Milking (Local)' },
        { key: 'heifersEuropean', label: 'Heifers (European)'},
        { key: 'heifersIndian', label: 'Heifers (Indian)' },
        { key: 'heifersLocal', label: 'Heifers (Local)' },
        { key: 'cubsEuropean', label: 'Cubs (European)' },
        { key: 'cubsIndian', label: 'Cubs (Indian)' },
        { key: 'cubsLocal', label: 'Cubs (Local)' },
        { key: 'bullsEuropean', label: 'Bulls (European)' },
        { key: 'bullsIndian', label: 'Bulls (Indian)' },
        { key: 'bullsLocal', label: 'Bulls (Local)' },
        { key: 'registeredBy', label: 'Registered By' },
        { key: 'registeredDate', label: 'Date' },
      ],
      data,
    });

  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Error generating farm report data.' });
  }
};

// ══════════════════════════════════════════════════════════════
//  Animal registration report
// ══════════════════════════════════════════════════════════════
const animalReport = async (req, res) => {
  try {
    const { period = 'monthly', month, year, category, breed } = req.query;

    if (!validateParams(period, month, year, res)) return;

    const { start, end } = getRange(period, month, year);

    const filter = { createdAt: { $gte: start, $lte: end } };
    if (category) filter.category = category;
    if (breed)    filter.breed    = breed;

    const animals = await Animal.find(filter)
      .populate('farmerId', 'farmerName farmRegNumber gsDivision district')
      .populate('technicianId', 'username')
      .sort({ createdAt: 1 })
      .lean();

    const data = animals.map((a, index) => ({
      no:             index + 1,
      earMark:        a.earMark,
      name:           a.name           || '-',
      gender:         a.gender,
      category:       a.category,
      breed:          a.breed,
      breedDetail:    a.breedDetail    || '-',
      birthdate:      formatDate(a.birthDate),
      farmerName:     a.farmerId?.farmerName    || '-',
      farmRegNumber:  a.farmerId?.farmRegNumber || '-',
      district:       a.farmerId?.district      || '-',
      gsDivision:     a.farmerId?.gsDivision    || '-',
      registeredBy:   a.technicianId?.username      || '-',
      registeredDate: formatDate(a.createdAt),
    }));

    return res.status(200).json({
      reportTitle:  'Animal Registration Report',
      period:       getLabel(period, month, year),
      periodType:   period,
      totalRecords: data.length,
      generatedAt:  new Date().toLocaleString('en-LK', { timeZone: 'Asia/Colombo' }),
      columns: [
        { key: 'no',             label: 'No.'            },
        { key: 'earMark',        label: 'Ear Mark'       },
        { key: 'name',           label: 'Name'           },
        { key: 'gender',         label: 'Gender'         },
        { key: 'category',       label: 'Category'       },
        { key: 'breed',          label: 'Breed'          },
        { key: 'breedDetail',    label: 'Breed Detail'   },
        { key: 'birthdate',      label: 'Birthdate'      },
        { key: 'farmerName',     label: 'Farmer'         },
        { key: 'farmRegNumber',  label: 'Farm Reg. No.'  },
        { key: 'district',       label: 'District'       },
        { key: 'gsDivision',     label: 'GS Division'    },
        { key: 'registeredBy',   label: 'Registered By'  },
        { key: 'registeredDate', label: 'Date'           },
      ],
      data,
    });

  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Error generating animal report data.' });
  }
};

// ══════════════════════════════════════════════════════════════
//  AI activity report
// ══════════════════════════════════════════════════════════════
const aiReport = async (req, res) => {
  try {
    const { period = 'monthly', month, year } = req.query;

    if (!validateParams(period, month, year, res)) return;

    const { start, end } = getRange(period, month, year);

    const aiRecords = await AIRegister.find({
      aiDate: { $gte: start, $lte: end },
    })
      .populate('animalId', 'earMark name category breed')
      .populate('farmerId',   'farmerName farmRegNumber district gsDivision')
      .populate('technicianId',   'username')
      .sort({ aiDate: 1 })
      .lean();

    // For each AI record, get linked pregnancy test and birth
    const AIIds = aiRecords.map(ai => ai._id);

    const [pregnancyTests, births] = await Promise.all([
      PregnancyTest.find({ aiRegisteredId: { $in: AIIds } }).lean(),
      Birth.find({ aiRegisteredId: { $in: AIIds } }).lean(),
    ]);

    // Map for quick lookup
    const pregnancyMap = {};
    pregnancyTests.forEach(p => {
      pregnancyMap[p.aiRegisteredId.toString()] = p;
    });

    const birthMap = {};
    births.forEach(b => {
      birthMap[b.aiRegisteredId.toString()] = b;
    });

    const data = aiRecords.map((ai, index) => {
      const pregnancy = pregnancyMap[ai._id.toString()];
      const birth     = birthMap[ai._id.toString()];

      return {
        no:                  index + 1,
        aiDate:              formatDate(ai.aiDate),
        aiCertificateNumber: ai.aiCertificateNumber,
        technicianNumber:    ai.technicianId?.username || '-',
        numberPungawa:       ai.numberPungawa || '-',
        earMark:             ai.animalId?.earMark || '-',
        animalName:          ai.animalId?.name || '-',
        category:            ai.animalId?.category || '-',
        breed:               ai.animalId?.breed || '-',
        farmerName:          ai.farmerId?.farmerName || '-',
        farmRegNumber:       ai.farmerId?.farmRegNumber || '-',
        district:            ai.farmerId?.district || '-',
        gsDivision:          ai.farmerId?.gsDivision || '-',
        pastBirthDate:       formatDate(ai.pastBirthDate),
        pastBirthHeiferType: ai.pastBirthHeiferType || '-',
        // Pregnancy test outcome
        pregnancyTestDate:   pregnancy ? formatDate(pregnancy.testDate) : '-',
        pregnancyStatus:     pregnancy ? pregnancy.status               : 'Not recorded',
        // Birth outcome
        birthDate:           birth ? formatDate(birth.birthDate) : '-',
        birthHeiferType:     birth ? birth.heiferType             : 'Not recorded',
        recordedBy:          ai.technicianId?.username || '-',
      };
    });

    return res.status(200).json({
      reportTitle:  'AI Activity Report',
      period:       getLabel(period, month, year),
      periodType:   period,
      totalRecords: data.length,
      generatedAt:  new Date().toLocaleString('en-LK', { timeZone: 'Asia/Colombo' }),
      // Summary stats useful for frontend display
      summary: {
        totalAI:        data.length,
        pregnant:        pregnancyTests.filter(p => p.status === 'Pregnant').length,
        notPregnant:     pregnancyTests.filter(p => p.status === 'NotPregnant').length,
        notTested:       data.length - pregnancyTests.length,
        totalBirths:     births.length,
        maleBirths:      births.filter(b => b.heiferType === 'Male').length,
        femaleBirths:    births.filter(b => b.heiferType === 'Female').length,
      },
      columns: [
        { key: 'no',                  label: 'No.'                  },
        { key: 'aiDate',              label: 'AI Date'              },
        { key: 'aiCertificateNumber', label: 'Certificate No.'      },
        { key: 'technicianNumber',    label: 'Technician No.'       },
        { key: 'numberPungawa',       label: 'PUNGAWA No.'          },
        { key: 'earMark',             label: 'Ear Mark'             },
        { key: 'animalName',          label: 'Animal Name'          },
        { key: 'category',            label: 'Category'             },
        { key: 'breed',               label: 'Breed'                },
        { key: 'farmerName',          label: 'Farmer'               },
        { key: 'farmRegNumber',       label: 'Farm Reg. No.'        },
        { key: 'district',            label: 'District'             },
        { key: 'gsDivision',          label: 'GS Division'          },
        { key: 'pastBirthDate',       label: 'Past Birth Date'      },
        { key: 'pastBirthHeiferType', label: 'Past Heifer Type'     },
        { key: 'pregnancyTestDate',   label: 'Pregnancy Test Date'  },
        { key: 'pregnancyStatus',     label: 'Pregnancy Status'     },
        { key: 'birthDate',           label: 'Birth Date'           },
        { key: 'birthHeiferType',     label: 'Birth Heifer Type'    },
        { key: 'recordedBy',          label: 'Recorded By'          },
      ],
      data,
    });

  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Error generating AI report data.' });
  }
};

// ══════════════════════════════════════════════════════════════
//  User registration report
// ══════════════════════════════════════════════════════════════
const userReport = async (req, res) => {
  try {
    const { period = 'monthly', month, year } = req.query;

    if (!validateParams(period, month, year, res)) return;

    const { start, end } = getRange(period, month, year);

    const users = await User.find({
      createdAt: { $gte: start, $lte: end },
    })
      .select('-password -refreshToken -lastActive -passwordResetRequested -passwordResetRequestedAt')
      .sort({ createdAt: 1 })
      .lean();

    const data = users.map((u, index) => ({
      no: index + 1,
      username: u.username,
      email: u.email,
      role: u.role,
      registeredDate: formatDate(u.createdAt),
      fullname: u.fullname,
      nic: u.nic,
      contactNumber: u.contactNumber || '-',
    }));

    return res.status(200).json({
      reportTitle:  'User Registration Report',
      period:       getLabel(period, month, year),
      periodType:   period,
      totalRecords: data.length,
      generatedAt:  new Date().toLocaleString('en-LK', { timeZone: 'Asia/Colombo' }),
      columns: [
        { key: 'no', label: 'No.' },
        { key: 'username', label: 'Username' },
        { key: 'email', label: 'Email' },
        { key: 'role', label: 'Role' },
        { key: 'registeredDate', label: 'Date' },
        { key: 'fullname', label: 'Full Name' },
        { key: 'nic', label: 'NIC' },
        { key: 'contactNumber', label: 'Contact Number' },
      ],
      data,
    });

  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Error generating user report data.' });
  }
};

// ══════════════════════════════════════════════════════════════
//  Issue report
// ══════════════════════════════════════════════════════════════
const issueReport = async (req, res) => {
  try {
    const { period = 'monthly', month, year } = req.query;

    if (!validateParams(period, month, year, res)) return;

    const { start, end } = getRange(period, month, year);

    const records = await Issue.find({
      recordedDate: { $gte: start, $lte: end },
    })
      .populate('farmerId', 'farmerName farmRegNumber district gsDivision')
      .populate('technicianId', 'username')
      .sort({ recordedDate: 1 })
      .lean();

    const data = records.map((i, index) => ({
      no:               index + 1,
      recordedDate:     formatDate(i.recordedDate),
      farmerName:       i.farmerId?.farmerName    || '-',
      farmRegNumber:    i.farmerId?.farmRegNumber || '-',
      district:         i.farmerId?.district      || '-',
      gsDivision:       i.farmerId?.gsDivision    || '-',
      environmentIssue: i.environmentIssue,
      otherIssue:       i.otherIssue,
      description:      i.description           || '-',
      recordedBy:       i.technicianId?.username      || '-',
    }));

    return res.status(200).json({
      reportTitle:  'Issue Report',
      period:       getLabel(period, month, year),
      periodType:   period,
      totalRecords: data.length,
      generatedAt:  new Date().toLocaleString('en-LK', { timeZone: 'Asia/Colombo' }),
      columns: [
        { key: 'no',               label: 'No.'                },
        { key: 'recordedDate',     label: 'Date'               },
        { key: 'farmerName',       label: 'Farmer'             },
        { key: 'farmRegNumber',    label: 'Farm Reg. No.'      },
        { key: 'district',         label: 'District'           },
        { key: 'gsDivision',       label: 'GS Division'        },
        { key: 'environmentIssue', label: 'Environment Issue'  },
        { key: 'otherIssue',       label: 'Other Issue'        },
        { key: 'description',      label: 'Description'        },
        { key: 'recordedBy',       label: 'Recorded By'        },
      ],
      data,
    });

  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Error generating issue report data.' });
  }
};

module.exports = {
  farmerReport,
  animalReport,
  aiReport,
  userReport,
  issueReport,
};