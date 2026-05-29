import { useEffect, useState } from "react";
import API from "../services/api";
import { useAuth } from "../context/AuthContext";

const questionBank = {
  Frontend: [
    "Explain the box model in CSS.",
    "What are React hooks and when do you use useEffect?",
    "How do you optimize rendering performance in React?",
    "Explain event delegation in JavaScript.",
  ],
  Backend: [
    "What is REST and how do you design clean APIs?",
    "Explain indexes in databases and when to use them.",
    "How do you secure a Node.js API?",
    "Describe the difference between SQL and NoSQL databases.",
  ],
  "Data / ML": [
    "Explain bias-variance tradeoff.",
    "What is feature scaling and why is it important?",
    "How do you evaluate a classification model?",
    "Explain cross-validation.",
  ],
  HR: [
    "Tell me about yourself.",
    "Describe a difficult team situation and how you handled it.",
    "Why are you interested in this role?",
    "Where do you see yourself in 3 years?",
  ],
};

const Services = () => {
  const { user } = useAuth();
  const [resume, setResume] = useState({
    name: "",
    email: "",
    phone: "",
    skills: "",
    education: "",
    experience: "",
  });
  const [resumePreview, setResumePreview] = useState("");
  const [alerts, setAlerts] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("jobAlerts") || "[]");
    } catch {
      return [];
    }
  });
  const [alertForm, setAlertForm] = useState({
    search: "",
    location: "",
    type: "",
  });
  const [alertResults, setAlertResults] = useState([]);
  const [alertLoading, setAlertLoading] = useState(false);
  const [activeRole, setActiveRole] = useState("Frontend");
  const [prepProgress, setPrepProgress] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("prepProgress") || "{}");
    } catch {
      return {};
    }
  });
  const [salaryQuery, setSalaryQuery] = useState({ search: "", location: "" });
  const [salaryStats, setSalaryStats] = useState(null);
  const [salaryLoading, setSalaryLoading] = useState(false);

  useEffect(() => {
    if (!user) return;
    API.get("/users/me")
      .then((res) => {
        const cp = res.data?.user?.candidateProfile || {};
        setResume((prev) => ({
          ...prev,
          name: user.name || prev.name,
          email: user.email || prev.email,
          phone: cp.phone || "",
          skills: Array.isArray(cp.skills) ? cp.skills.join(", ") : "",
          education: cp.education || "",
          experience: cp.experience || "",
        }));
      })
      .catch(() => {});
  }, [user]);

  useEffect(() => {
    localStorage.setItem("jobAlerts", JSON.stringify(alerts));
  }, [alerts]);

  useEffect(() => {
    localStorage.setItem("prepProgress", JSON.stringify(prepProgress));
  }, [prepProgress]);

  const handleResumeChange = (e) => {
    setResume((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const generateResume = () => {
    const text = [
      `Name: ${resume.name || "-"}`,
      `Email: ${resume.email || "-"}`,
      `Phone: ${resume.phone || "-"}`,
      "",
      "Skills:",
      resume.skills || "-",
      "",
      "Education:",
      resume.education || "-",
      "",
      "Experience:",
      resume.experience || "-",
    ].join("\n");
    setResumePreview(text);
  };

  const downloadResume = () => {
    const blob = new Blob([resumePreview || "Resume preview is empty"], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "resume.txt";
    a.click();
    URL.revokeObjectURL(url);
  };

  const addAlert = () => {
    if (!alertForm.search && !alertForm.location && !alertForm.type) return;
    const next = [
      { id: Date.now().toString(), ...alertForm },
      ...alerts,
    ];
    setAlerts(next);
    setAlertForm({ search: "", location: "", type: "" });
  };

  const runAlert = async (alert) => {
    setAlertLoading(true);
    try {
      const params = new URLSearchParams();
      if (alert.search) params.append("search", alert.search);
      if (alert.location) params.append("location", alert.location);
      if (alert.type) params.append("type", alert.type);
      const res = await API.get(`/jobs?${params.toString()}`);
      setAlertResults(res.data?.jobs || []);
    } catch (_err) {
      setAlertResults([]);
    } finally {
      setAlertLoading(false);
    }
  };

  const toggleQuestion = (role, question) => {
    setPrepProgress((prev) => {
      const roleSet = new Set(prev[role] || []);
      if (roleSet.has(question)) roleSet.delete(question);
      else roleSet.add(question);
      return { ...prev, [role]: Array.from(roleSet) };
    });
  };

  const parseSalaryValues = (salary) => {
    if (!salary) return [];
    const cleaned = salary.replace(/,/g, "");
    const matches = cleaned.match(/\d+(\.\d+)?/g);
    if (!matches) return [];
    let multiplier = 1;
    if (/k/i.test(cleaned) && Math.max(...matches.map(Number)) < 1000) multiplier = 1000;
    if (/lpa|lakh/i.test(cleaned)) multiplier = 100000;
    return matches.map((n) => Number(n) * multiplier).filter((n) => Number.isFinite(n));
  };

  const getSalaryInsights = async () => {
    setSalaryLoading(true);
    setSalaryStats(null);
    try {
      const params = new URLSearchParams();
      if (salaryQuery.search) params.append("search", salaryQuery.search);
      if (salaryQuery.location) params.append("location", salaryQuery.location);
      const res = await API.get(`/jobs?${params.toString()}`);
      const jobs = res.data?.jobs || [];
      const values = jobs.flatMap((job) => parseSalaryValues(job.salary));

      if (values.length === 0) {
        setSalaryStats({ count: 0 });
      } else {
        const min = Math.min(...values);
        const max = Math.max(...values);
        const avg = Math.round(values.reduce((a, b) => a + b, 0) / values.length);
        setSalaryStats({ count: values.length, min, max, avg });
      }
    } catch (_err) {
      setSalaryStats({ count: 0 });
    } finally {
      setSalaryLoading(false);
    }
  };

  const activeQuestions = questionBank[activeRole] || [];
  const completedQuestions = new Set(prepProgress[activeRole] || []);

  return (
    <div className="min-h-screen bg-gray-100 p-10 space-y-10">
      <h1 className="text-4xl font-bold text-center">Services</h1>

      <div className="bg-white p-6 rounded-xl shadow space-y-4">
        <h2 className="text-2xl font-bold">Resume Builder</h2>
        <div className="grid md:grid-cols-2 gap-4">
          <input
            name="name"
            value={resume.name}
            onChange={handleResumeChange}
            placeholder="Full Name"
            className="border p-2 rounded"
          />
          <input
            name="email"
            value={resume.email}
            onChange={handleResumeChange}
            placeholder="Email"
            className="border p-2 rounded"
          />
          <input
            name="phone"
            value={resume.phone}
            onChange={handleResumeChange}
            placeholder="Phone"
            className="border p-2 rounded"
          />
          <input
            name="skills"
            value={resume.skills}
            onChange={handleResumeChange}
            placeholder="Skills (comma separated)"
            className="border p-2 rounded"
          />
          <input
            name="education"
            value={resume.education}
            onChange={handleResumeChange}
            placeholder="Education"
            className="border p-2 rounded"
          />
          <input
            name="experience"
            value={resume.experience}
            onChange={handleResumeChange}
            placeholder="Experience"
            className="border p-2 rounded"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={generateResume} className="bg-blue-600 text-white px-4 py-2 rounded">
            Generate Preview
          </button>
          <button onClick={downloadResume} className="border px-4 py-2 rounded">
            Download TXT
          </button>
        </div>
        {resumePreview && (
          <pre className="bg-gray-50 p-4 rounded whitespace-pre-wrap text-sm">{resumePreview}</pre>
        )}
      </div>

      <div className="bg-white p-6 rounded-xl shadow space-y-4">
        <h2 className="text-2xl font-bold">Job Alerts</h2>
        <div className="grid md:grid-cols-3 gap-3">
          <input
            value={alertForm.search}
            onChange={(e) => setAlertForm((p) => ({ ...p, search: e.target.value }))}
            placeholder="Job title"
            className="border p-2 rounded"
          />
          <input
            value={alertForm.location}
            onChange={(e) => setAlertForm((p) => ({ ...p, location: e.target.value }))}
            placeholder="Location"
            className="border p-2 rounded"
          />
          <select
            value={alertForm.type}
            onChange={(e) => setAlertForm((p) => ({ ...p, type: e.target.value }))}
            className="border p-2 rounded"
          >
            <option value="">Type</option>
            <option value="Full Time">Full Time</option>
            <option value="Part Time">Part Time</option>
            <option value="Internship">Internship</option>
            <option value="Remote">Remote</option>
            <option value="Contract">Contract</option>
          </select>
        </div>
        <button onClick={addAlert} className="border px-4 py-2 rounded w-fit">
          Save Alert
        </button>

        {alerts.length > 0 && (
          <div className="space-y-2">
            {alerts.map((alert) => (
              <div key={alert.id} className="flex flex-wrap items-center justify-between gap-2 border p-3 rounded">
                <div className="text-sm">
                  {alert.search || "Any role"} | {alert.location || "Any location"} | {alert.type || "Any type"}
                </div>
                <div className="flex gap-2">
                  <button onClick={() => runAlert(alert)} className="text-blue-600 text-sm">
                    Run Alert
                  </button>
                  <button
                    onClick={() => setAlerts((prev) => prev.filter((a) => a.id !== alert.id))}
                    className="text-red-600 text-sm"
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {alertLoading && <div className="text-sm text-gray-600">Checking jobs...</div>}
        {!alertLoading && alertResults.length > 0 && (
          <div className="grid md:grid-cols-3 gap-4">
            {alertResults.slice(0, 6).map((job) => (
              <div key={job._id} className="border rounded p-3 text-sm">
                <div className="font-semibold">{job.title}</div>
                <div>{job.companyName}</div>
                <div className="text-gray-500">{job.location}</div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="bg-white p-6 rounded-xl shadow space-y-4">
        <h2 className="text-2xl font-bold">Interview Prep</h2>
        <div className="flex flex-wrap gap-2">
          {Object.keys(questionBank).map((role) => (
            <button
              key={role}
              onClick={() => setActiveRole(role)}
              className={`px-4 py-2 rounded ${
                activeRole === role ? "bg-blue-600 text-white" : "border"
              }`}
            >
              {role}
            </button>
          ))}
        </div>
        <div className="space-y-2">
          {activeQuestions.map((q) => (
            <label key={q} className="flex items-start gap-2 text-sm">
              <input
                type="checkbox"
                checked={completedQuestions.has(q)}
                onChange={() => toggleQuestion(activeRole, q)}
              />
              <span>{q}</span>
            </label>
          ))}
        </div>
        <div className="text-sm text-gray-600">
          Completed {completedQuestions.size} of {activeQuestions.length} questions
        </div>
      </div>

      <div className="bg-white p-6 rounded-xl shadow space-y-4">
        <h2 className="text-2xl font-bold">Salary Insights</h2>
        <div className="grid md:grid-cols-2 gap-3">
          <input
            value={salaryQuery.search}
            onChange={(e) => setSalaryQuery((p) => ({ ...p, search: e.target.value }))}
            placeholder="Role (e.g. React Developer)"
            className="border p-2 rounded"
          />
          <input
            value={salaryQuery.location}
            onChange={(e) => setSalaryQuery((p) => ({ ...p, location: e.target.value }))}
            placeholder="Location"
            className="border p-2 rounded"
          />
        </div>
        <button
          onClick={getSalaryInsights}
          className="bg-blue-600 text-white px-4 py-2 rounded"
        >
          {salaryLoading ? "Loading..." : "Get Insights"}
        </button>

        {salaryStats && salaryStats.count === 0 && (
          <div className="text-sm text-gray-600">No salary data available for this query.</div>
        )}

        {salaryStats && salaryStats.count > 0 && (
          <div className="grid md:grid-cols-3 gap-4 text-center">
            <div className="bg-gray-50 p-4 rounded">
              <div className="text-sm text-gray-500">Min</div>
              <div className="font-semibold">{salaryStats.min}</div>
            </div>
            <div className="bg-gray-50 p-4 rounded">
              <div className="text-sm text-gray-500">Avg</div>
              <div className="font-semibold">{salaryStats.avg}</div>
            </div>
            <div className="bg-gray-50 p-4 rounded">
              <div className="text-sm text-gray-500">Max</div>
              <div className="font-semibold">{salaryStats.max}</div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Services;
