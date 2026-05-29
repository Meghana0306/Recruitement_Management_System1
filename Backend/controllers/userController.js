const User = require("../models/User");
const Job = require("../models/Job");
const { logActivity } = require("../utils/activityLogger");

exports.getMyProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select("-password").populate("company");
    res.json({ user });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.updateCandidateProfile = async (req, res) => {
  try {
    if (req.user.role !== "candidate" && req.user.role !== "admin") {
      return res.status(403).json({ message: "Candidate only" });
    }

    const { phone, skills, education, experience } = req.body;
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: "User not found" });

    user.candidateProfile = {
      ...user.candidateProfile,
      phone: phone ?? user.candidateProfile?.phone ?? "",
      skills: Array.isArray(skills)
        ? skills
        : typeof skills === "string"
        ? skills.split(",").map((s) => s.trim()).filter(Boolean)
        : user.candidateProfile?.skills || [],
      education: education ?? user.candidateProfile?.education ?? "",
      experience: experience ?? user.candidateProfile?.experience ?? "",
      profilePhoto: req.files?.profilePhoto?.[0]
        ? `/uploads/profiles/${req.files.profilePhoto[0].filename}`
        : user.candidateProfile?.profilePhoto ?? "",
      resumeFile: req.files?.resumeFile?.[0]
        ? `/uploads/resumes/${req.files.resumeFile[0].filename}`
        : user.candidateProfile?.resumeFile ?? "",
    };

    await user.save();

    const action = req.files?.resumeFile?.[0]
      ? "resume_uploaded"
      : req.files?.profilePhoto?.[0]
      ? "photo_uploaded"
      : "profile_updated";

    await logActivity({
      user: req.user,
      action,
      entityType: "user",
      entityId: user._id,
      metadata: { phone, education, experience },
    });

    res.json({ message: "Profile updated", user: await User.findById(user._id).select("-password") });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getSavedJobs = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).populate({
      path: "savedJobs",
      match: { status: "open" },
    });
    res.json({ jobs: user?.savedJobs || [] });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.toggleSavedJob = async (req, res) => {
  try {
    const { jobId } = req.params;
    const job = await Job.findById(jobId);
    if (!job) return res.status(404).json({ message: "Job not found" });

    const user = await User.findById(req.user._id);
    const saved = user.savedJobs.map(String);
    const isSaved = saved.includes(String(jobId));

    if (isSaved) {
      user.savedJobs = user.savedJobs.filter((id) => String(id) !== String(jobId));
    } else {
      user.savedJobs.push(job._id);
    }

    await user.save();
    await user.populate("savedJobs");

    await logActivity({
      user: req.user,
      action: isSaved ? "job_unsaved" : "job_saved",
      entityType: "job",
      entityId: job._id,
      metadata: { jobTitle: job.title, companyName: job.companyName },
    });

    res.json({
      saved: !isSaved,
      jobs: user.savedJobs,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getCandidateProfileById = async (req, res) => {
  try {
    const user = await User.findById(req.params.id)
      .select("-password")
      .populate("company", "name website logo");

    if (!user) return res.status(404).json({ message: "Candidate not found" });
    if (user.role !== "candidate") return res.status(400).json({ message: "User is not a candidate" });

    res.json({ user });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
