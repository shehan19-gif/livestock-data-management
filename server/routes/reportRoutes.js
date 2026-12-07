const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const role = require('../middleware/role');
const {
  farmerReport,
  animalReport,
  aiReport,
  userReport,
  issueReport,
} = require('../controllers/reportController');

const access = [auth, role('Admin', 'Technician')];
const adminAccess = [auth, role('Admin')];

router.get('/farmers', ...access, farmerReport);
router.get('/animals', ...access, animalReport);
router.get('/ai', ...access, aiReport);
router.get('/users', ...adminAccess, userReport);
router.get('/issues', ...access, issueReport);

module.exports = router;