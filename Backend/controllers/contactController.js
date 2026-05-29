const ContactMessage = require("../models/ContactMessage");
const { logActivity } = require("../utils/activityLogger");

exports.createContactMessage = async (req, res) => {
  try {
    const {
      name,
      email,
      from_name,
      from_email,
      phone,
      subject,
      message,
      category,
    } = req.body;
    const normalizedName = name || from_name;
    const normalizedEmail = email || from_email;

    if (!normalizedName || !normalizedEmail || !subject || !message) {
      return res.status(400).json({ message: "name, email, subject, message are required" });
    }

    const contact = await ContactMessage.create({
      name: normalizedName,
      email: normalizedEmail,
      phone,
      subject,
      message,
      category: category || "General",
      senderUser: req.user?._id || null,
      senderRole: req.user?.role || "guest",
    });

    await logActivity({
      user: req.user || null,
      email: normalizedEmail,
      name: normalizedName,
      role: req.user?.role || "guest",
      action: "contact_message_sent",
      entityType: "contact",
      entityId: contact._id,
      metadata: { subject, category: category || "General" },
    });

    res.status(201).json({
      message: "Message received",
      ticket: {
        id: contact._id,
        status: contact.status,
        createdAt: contact.createdAt,
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getContactMessages = async (_req, res) => {
  try {
    const messages = await ContactMessage.find().sort({ createdAt: -1 });
    res.json({ messages });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.updateContactStatus = async (req, res) => {
  try {
    const { status } = req.body;
    if (!status) return res.status(400).json({ message: "status is required" });

    const contact = await ContactMessage.findById(req.params.id);
    if (!contact) return res.status(404).json({ message: "Contact message not found" });

    contact.status = status;
    await contact.save();

    res.json({ message: "Status updated", contact });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
