const express = require("express");
const router = express.Router();
const auth    = require('../middleware/auth');
const role    = require('../middleware/role');
const { globalSearch } = require('../controllers/searchController');

router.get('/', auth, role('Admin', 'Technician'), globalSearch);

module.exports = router;