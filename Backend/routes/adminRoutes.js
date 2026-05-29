const router = require("express").Router();
const {
  getAdminDashboard,
  getAllUsers,
  getAllJobs,
  getAllCompanies,
  getAllApplications,
  getAllActivities,
} = require("../controllers/adminController");
const { protect, adminOnly } = require("../middleware/authMiddleware");

router.get("/dashboard", protect, adminOnly, getAdminDashboard);
router.get("/users", protect, adminOnly, getAllUsers);
router.get("/jobs", protect, adminOnly, getAllJobs);
router.get("/companies", protect, adminOnly, getAllCompanies);
router.get("/applications", protect, adminOnly, getAllApplications);
router.get("/activities", protect, adminOnly, getAllActivities);

module.exports = router;
