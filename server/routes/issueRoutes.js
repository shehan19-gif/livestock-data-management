const express = require("express");
const auth = require("../middleware/auth");
const role = require("../middleware/role");

const {
    createIssue,
    getAllIssues,
    getIssuesByFarmer,
    getIssueById,
    searchIssues,
    updateIssue,
    deleteIssue
} = require("../controllers/issueController");

const router = express.Router();

router.post("/create", auth, role("Admin", "Technician"), createIssue);
router.get("/", auth, role("Admin", "Technician"), getAllIssues);
router.get("/search", auth, role("Admin", "Technician"), searchIssues);
router.get("/farmer/:farmId", auth, role("Admin", "Technician"), getIssuesByFarmer);
router.get("/:id", auth, role("Admin", "Technician"), getIssueById);
router.put("/:id", auth, role("Admin", "Technician"), updateIssue);
router.delete("/:id", auth, role("Admin", "Technician"), deleteIssue);

module.exports = router;