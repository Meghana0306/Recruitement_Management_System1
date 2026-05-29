const ActivityLog = require("../models/ActivityLog");

exports.logActivity = async ({
  user = null,
  email = "",
  name = "",
  role = "",
  action,
  entityType = "",
  entityId = null,
  metadata = {},
}) => {
  if (!action) return;

  try {
    await ActivityLog.create({
      user: user?._id || user || null,
      email: email || user?.email || "",
      name: name || user?.name || "",
      role: role || user?.role || "",
      action,
      entityType,
      entityId,
      metadata,
    });
  } catch (err) {
    console.error("Activity log failed:", err.message);
  }
};
