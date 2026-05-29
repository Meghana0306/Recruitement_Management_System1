import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import API, { getAssetUrl } from "../services/api";

const CandidateDashboard = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    appliedJobs: 0,
    underReview: 0,
    shortlisted: 0,
    interviews: 0,
  });
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [profileLoading, setProfileLoading] = useState(false);
  const [resumeUploading, setResumeUploading] = useState(false);
  const [photoUploading, setPhotoUploading] = useState(false);
  const [profile, setProfile] = useState({
    phone: "",
    skills: "",
    education: "",
    experience: "",
    profilePhoto: "",
    resumeFile: "",
  });
  const [savedJobs, setSavedJobs] = useState([]);

  const hasInterviewDetails = (app) =>
    Boolean(
      app.interview?.date ||
        app.interview?.time ||
        app.interview?.mode ||
        app.interview?.meetingLink ||
        app.interview?.notes
    );

  const formatMode = (mode) => {
    if (!mode) return "-";
    return mode.charAt(0).toUpperCase() + mode.slice(1);
  };

  const meetingHref = (link) => {
    if (!link) return "";
    return link.startsWith("http") ? link : `https://${link}`;
  };

  const scheduledInterviews = applications
    .filter((app) => app.status === "Interview Scheduled" || hasInterviewDetails(app))
    .sort((a, b) => {
      const aKey = `${a.interview?.date || ""}T${a.interview?.time || ""}`;
      const bKey = `${b.interview?.date || ""}T${b.interview?.time || ""}`;
      return aKey.localeCompare(bKey);
    });

  const loadData = async () => {
    try {
      const [statsRes, appsRes, profileRes, savedRes] = await Promise.all([
        API.get("/applications/candidate/stats"),
        API.get("/applications/me"),
        API.get("/users/me"),
        API.get("/users/me/saved-jobs"),
      ]);

      setStats(statsRes.data?.stats || {});
      setApplications(appsRes.data?.applications || []);
      setSavedJobs(savedRes.data?.jobs || []);

      const cp = profileRes.data?.user?.candidateProfile || {};
      setProfile((prev) => ({
        ...prev,
        phone: cp.phone || "",
        skills: Array.isArray(cp.skills) ? cp.skills.join(", ") : "",
        education: cp.education || "",
        experience: cp.experience || "",
        profilePhoto: cp.profilePhoto || "",
        resumeFile: cp.resumeFile || "",
      }));
    } catch (_err) {
      // keep simple fallback
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleProfileChange = (e) => {
    setProfile((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const saveProfile = async (e) => {
    e.preventDefault();
    setProfileLoading(true);
    try {
      const payload = {
        phone: profile.phone,
        skills: profile.skills,
        education: profile.education,
        experience: profile.experience,
      };
      await API.put("/users/me/candidate-profile", payload);
      alert("Profile updated");
      await loadData();
    } catch (err) {
      alert(err.response?.data?.message || "Profile update failed");
    } finally {
      setProfileLoading(false);
    }
  };

  const uploadResume = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const form = new FormData();
    form.append("resume", file);

    setResumeUploading(true);
    try {
      await API.post("/users/me/candidate-profile/resume", form, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      alert("Resume uploaded");
      await loadData();
    } catch (err) {
      alert(err.response?.data?.message || "Resume upload failed");
    } finally {
      setResumeUploading(false);
    }
  };

  const uploadPhoto = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const form = new FormData();
    form.append("photo", file);

    setPhotoUploading(true);
    try {
      await API.post("/users/me/candidate-profile/photo", form, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      alert("Profile photo uploaded");
      await loadData();
    } catch (err) {
      alert(err.response?.data?.message || "Photo upload failed");
    } finally {
      setPhotoUploading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 p-10 space-y-8">
      <h1 className="text-3xl font-bold">Candidate Dashboard</h1>

      <div className="grid md:grid-cols-4 gap-6">
        <div className="bg-white p-6 shadow rounded">Applied: {loading ? "..." : stats.appliedJobs || 0}</div>
        <div className="bg-white p-6 shadow rounded">Under Review: {loading ? "..." : stats.underReview || 0}</div>
        <div className="bg-white p-6 shadow rounded">Shortlisted: {loading ? "..." : stats.shortlisted || 0}</div>
        <div className="bg-white p-6 shadow rounded">Interviews: {loading ? "..." : stats.interviews || 0}</div>
      </div>

      <div>
        <h2 className="text-2xl font-bold mb-4">Scheduled Interviews</h2>
        {loading && <div className="bg-white p-6 rounded shadow">Loading interviews...</div>}
        {!loading && scheduledInterviews.length === 0 && (
          <div className="bg-white p-6 rounded shadow text-gray-600">
            No interviews scheduled yet. When a recruiter schedules one, it will appear here.
          </div>
        )}
        <div className="grid md:grid-cols-2 gap-4">
          {scheduledInterviews.map((app) => (
            <div key={app._id} className="bg-white p-6 rounded-xl shadow border-l-4 border-blue-600">
              <div className="font-semibold text-lg">{app.job?.title || "Job"}</div>
              <div className="text-sm text-gray-600 mb-3">
                {app.job?.companyName} · {app.job?.location}
              </div>
              <span className="inline-block text-xs font-medium bg-blue-100 text-blue-800 px-2 py-1 rounded mb-3">
                {app.status}
              </span>
              {hasInterviewDetails(app) ? (
                <div className="text-sm space-y-1 bg-blue-50 p-4 rounded">
                  <div><span className="font-medium">Date:</span> {app.interview?.date || "-"}</div>
                  <div><span className="font-medium">Time:</span> {app.interview?.time || "-"}</div>
                  <div><span className="font-medium">Mode:</span> {formatMode(app.interview?.mode)}</div>
                  {app.interview?.meetingLink && (
                    <div>
                      <span className="font-medium">Meeting link:</span>{" "}
                      <a
                        href={meetingHref(app.interview.meetingLink)}
                        target="_blank"
                        rel="noreferrer"
                        className="text-blue-600 underline"
                      >
                        Join interview
                      </a>
                    </div>
                  )}
                  {app.interview?.notes && (
                    <div><span className="font-medium">Notes:</span> {app.interview.notes}</div>
                  )}
                </div>
              ) : (
                <p className="text-sm text-gray-600">
                  Interview is scheduled. The recruiter will share date and time soon.
                </p>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="bg-white p-6 rounded shadow">
        <h2 className="text-2xl font-bold mb-4">Profile Management</h2>

        <form onSubmit={saveProfile} className="grid md:grid-cols-2 gap-4">
          <input
            name="phone"
            value={profile.phone}
            onChange={handleProfileChange}
            placeholder="Phone"
            className="border p-2 rounded"
          />
          <input
            name="skills"
            value={profile.skills}
            onChange={handleProfileChange}
            placeholder="Skills (comma separated)"
            className="border p-2 rounded"
          />
          <input
            name="education"
            value={profile.education}
            onChange={handleProfileChange}
            placeholder="Education"
            className="border p-2 rounded"
          />
          <input
            name="experience"
            value={profile.experience}
            onChange={handleProfileChange}
            placeholder="Experience"
            className="border p-2 rounded"
          />

          <div className="md:col-span-2 flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={profileLoading}
              className="bg-blue-600 text-white px-4 py-2 rounded disabled:opacity-60"
            >
              {profileLoading ? "Saving..." : "Save Profile"}
            </button>

            <label className="border px-4 py-2 rounded cursor-pointer">
              {resumeUploading ? "Uploading..." : "Upload Resume (PDF)"}
              <input
                type="file"
                accept="application/pdf"
                className="hidden"
                onChange={uploadResume}
              />
            </label>

            <label className="border px-4 py-2 rounded cursor-pointer">
              {photoUploading ? "Uploading..." : "Upload Photo"}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={uploadPhoto}
              />
            </label>

            {profile.resumeFile && (
              <a
                href={getAssetUrl(profile.resumeFile)}
                target="_blank"
                rel="noreferrer"
                className="text-blue-600"
              >
                View Resume
              </a>
            )}

            {profile.profilePhoto && (
              <img
                src={getAssetUrl(profile.profilePhoto)}
                alt="Profile"
                className="w-12 h-12 rounded-full object-cover border"
              />
            )}
          </div>
        </form>
      </div>

      <div>
        <h2 className="text-2xl font-bold mb-4">Applied Jobs (Status + Interview Schedule)</h2>

        <div className="space-y-3">
          {!loading && applications.length === 0 && (
            <div className="bg-white p-6 rounded shadow">No applications yet. Go apply from Jobs page.</div>
          )}

          {applications.map((app) => (
            <div key={app._id} className="bg-white p-6 rounded shadow">
              <div className="font-semibold">{app.job?.title || "Job"}</div>
              <div className="text-sm text-gray-600">
                {app.job?.companyName} ({app.job?.location})
              </div>
              <div className="text-sm mt-2">
                Status:{" "}
                <span
                  className={
                    app.status === "Interview Scheduled"
                      ? "font-medium text-blue-700"
                      : ""
                  }
                >
                  {app.status}
                </span>
              </div>

              {(app.status === "Interview Scheduled" || hasInterviewDetails(app)) && (
                <div className="mt-3 text-sm bg-blue-50 p-4 rounded space-y-1 border border-blue-100">
                  <div className="font-semibold text-blue-900">Interview details</div>
                  {hasInterviewDetails(app) ? (
                    <>
                      <div>Date: {app.interview?.date || "-"}</div>
                      <div>Time: {app.interview?.time || "-"}</div>
                      <div>Mode: {formatMode(app.interview?.mode)}</div>
                      {app.interview?.meetingLink && (
                        <div>
                          Link:{" "}
                          <a
                            className="text-blue-600 underline"
                            href={meetingHref(app.interview.meetingLink)}
                            target="_blank"
                            rel="noreferrer"
                          >
                            Join interview
                          </a>
                        </div>
                      )}
                      {app.interview?.notes && <div>Notes: {app.interview.notes}</div>}
                    </>
                  ) : (
                    <div className="text-gray-600">
                      Scheduled — waiting for recruiter to add date, time, and mode.
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      <div>
        <h2 className="text-2xl font-bold mb-4">Saved Jobs</h2>
        {savedJobs.length === 0 && (
          <div className="bg-white p-6 rounded shadow">No saved jobs yet. Save jobs from the Jobs page.</div>
        )}
        <div className="grid md:grid-cols-3 gap-4">
          {savedJobs.map((job) => (
            <div key={job._id} className="bg-white p-4 rounded shadow">
              <div className="font-semibold">{job.title}</div>
              <div className="text-sm text-gray-600">{job.companyName}</div>
              <div className="text-xs text-gray-500">{job.location}</div>
              <div className="mt-2 flex gap-2">
                <button
                  onClick={() => navigate(`/jobs?search=${encodeURIComponent(job.title || "")}`)}
                  className="text-blue-600 text-sm"
                >
                  View Job
                </button>
                <button
                  onClick={async () => {
                    try {
                      await API.post(`/users/me/saved-jobs/${job._id}`);
                      await loadData();
                    } catch (err) {
                      alert(err.response?.data?.message || "Failed to remove saved job");
                    }
                  }}
                  className="text-red-600 text-sm"
                >
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default CandidateDashboard;
