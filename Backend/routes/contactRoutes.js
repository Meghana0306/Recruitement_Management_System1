const router = require("express").Router();
const {
  createContactMessage,
  getContactMessages,
  updateContactStatus,
} = require("../controllers/contactController");
const { protect, adminOnly, optionalAuth } = require("../middleware/authMiddleware");

router.post("/", optionalAuth, createContactMessage);
router.get("/", protect, adminOnly, getContactMessages);
router.patch("/:id/status", protect, adminOnly, updateContactStatus);

module.exports = router;
