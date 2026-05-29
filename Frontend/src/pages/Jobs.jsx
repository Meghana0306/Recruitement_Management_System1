import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import JobCard from "../components/JobCard";
import API from "../services/api";
import { useAuth } from "../context/AuthContext";

const Jobs = () => {
  const location = useLocation();
  const { user } = useAuth();
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filters, setFilters] = useState({
    search: "",
    location: "",
    company: "",
    type: "",
  });
  const [savedJobs, setSavedJobs] = useState([]);
  const [savedJobIds, setSavedJobIds] = useState(new Set());

  const fetchJobs = async (query = filters) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      Object.entries(query).forEach(([key, value]) => {
        if (value) params.append(key, value);
      });
      const res = await API.get(`/jobs?${params.toString()}`);
      setJobs(res.data?.jobs || []);
      setError("");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load jobs");
    } finally {
      setLoading(false);
    }
  };

  const loadSavedJobs = async () => {
    if (!user || user.role !== "candidate") {
      setSavedJobs([]);
      setSavedJobIds(new Set());
      return;
    }
    try {
      const res = await API.get("/users/me/saved-jobs");
      const list = res.data?.jobs || [];
      setSavedJobs(list);
      setSavedJobIds(new Set(list.map((j) => j._id)));
    } catch {
      setSavedJobs([]);
      setSavedJobIds(new Set());
    }
  };

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const nextFilters = {
      search: params.get("search") || "",
      location: params.get("location") || "",
      company: params.get("company") || "",
      type: params.get("type") || "",
    };
    setFilters(nextFilters);
    fetchJobs(nextFilters);
  }, [location.search]);

  useEffect(() => {
    loadSavedJobs();
  }, [user]);

  const handleFilterChange = (e) => {
    setFilters((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const toggleSave = async (job) => {
    if (!user) {
      alert("Please login as candidate to save jobs");
      return;
    }
    if (user.role !== "candidate") {
      alert("Only candidates can save jobs");
      return;
    }
    try {
      const res = await API.post(`/users/me/saved-jobs/${job._id}`);
      const list = res.data?.jobs || [];
      setSavedJobs(list);
      setSavedJobIds(new Set(list.map((j) => j._id)));
    } catch (err) {
      alert(err.response?.data?.message || "Failed to save job");
    }
  };

  const savedMap = savedJobIds;

  return (
    <div className="min-h-screen bg-gray-100 p-10">
      <h1 className="text-4xl font-bold mb-6">Find Jobs</h1>

      {savedJobs.length > 0 && (
        <div className="bg-white p-4 rounded shadow mb-6">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-lg font-semibold">Saved Jobs</h2>
            <span className="text-sm text-gray-500">{savedJobs.length} saved</span>
          </div>
          <div className="grid md:grid-cols-3 gap-4">
            {savedJobs.slice(0, 6).map((job) => (
              <div key={job._id} className="border rounded p-3">
                <div className="font-semibold">{job.title}</div>
                <div className="text-sm text-gray-600">{job.companyName}</div>
                <div className="text-xs text-gray-500">{job.location}</div>
                <button
                  onClick={() => toggleSave(job)}
                  className="mt-2 text-sm text-red-600"
                >
                  Remove from saved
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="bg-white p-4 rounded shadow mb-6 grid md:grid-cols-5 gap-3">
        <input
          name="search"
          value={filters.search}
          onChange={handleFilterChange}
          placeholder="Search by title"
          className="border p-2 rounded"
        />
        <input
          name="location"
          value={filters.location}
          onChange={handleFilterChange}
          placeholder="Location"
          className="border p-2 rounded"
        />
        <input
          name="company"
          value={filters.company}
          onChange={handleFilterChange}
          placeholder="Company"
          className="border p-2 rounded"
        />
        <select
          name="type"
          value={filters.type}
          onChange={handleFilterChange}
          className="border p-2 rounded"
        >
          <option value="">All Types</option>
          <option value="Full Time">Full Time</option>
          <option value="Part Time">Part Time</option>
          <option value="Internship">Internship</option>
          <option value="Remote">Remote</option>
          <option value="Contract">Contract</option>
        </select>
        <button
          onClick={() => fetchJobs(filters)}
          className="bg-blue-600 text-white rounded px-4 py-2"
        >
          Search
        </button>
      </div>

      {loading && <p>Loading jobs...</p>}
      {error && <p className="text-red-600 mb-4">{error}</p>}

      {!loading && !error && jobs.length === 0 && (
        <div className="bg-white p-6 rounded shadow">No jobs found.</div>
      )}

      <div className="grid md:grid-cols-3 gap-6">
        {jobs.map((job) => (
          <JobCard
            key={job._id}
            job={job}
            isSaved={savedMap.has(job._id)}
            canSave={user?.role === "candidate"}
            onToggleSave={toggleSave}
          />
        ))}
      </div>
    </div>
  );
};

export default Jobs;
