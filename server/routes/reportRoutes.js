const express = require('express');
const auth    = require('../middleware/auth');
const role    = require('../middleware/role');
const {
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
} = require('../controllers/reportController');

const router  = express.Router();

const access = [auth, role('Admin', 'Technician')];

// Farmer reports
router.get('/farmers/monthly', ...access, farmerMonthlyReport);
router.get('/farmers/yearly', ...access, farmerYearlyReport);

// Animal reports
router.get('/animals/monthly', ...access, animalMonthlyReport);
router.get('/animals/yearly', ...access, animalYearlyReport);

// AI reports
router.get('/ai/monthly', ...access, aiMonthlyReport);
router.get('/ai/yearly', ...access, aiYearlyReport);

// Pregnancy reports
router.get('/pregnancy/monthly', ...access, pregnancyMonthlyReport);
router.get('/pregnancy/yearly', ...access, pregnancyYearlyReport);

// Birth reports
router.get('/births/monthly', ...access, birthMonthlyReport);
router.get('/births/yearly', ...access, birthYearlyReport);

// Issue reports
router.get('/issues/monthly', ...access, issueMonthlyReport);
router.get('/issues/yearly', ...access, issueYearlyReport);

module.exports = router;