import axios from "axios";

const normalizedOrigin = import.meta.env.VITE_API_ORIGIN || "";
const apiBaseUrl = normalizedOrigin ? `${normalizedOrigin}/api` : "/api";

export const getAssetUrl = (path = "") => {
  if (!path) return "";
  if (path.startsWith("http")) return path;
  return normalizedOrigin ? `${normalizedOrigin}${path}` : path;
};

const API = axios.create({
  baseURL: apiBaseUrl,
});

// attach token automatically
API.interceptors.request.use((req) => {
  const token = localStorage.getItem("token");
  if (token) {
    req.headers.Authorization = `Bearer ${token}`;
  }
  return req;
});

export default API;
