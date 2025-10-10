// src/services/api.js
import axios from "axios";

const api = axios.create({
  baseURL: "http://localhost:8000/api",
  withCredentials: false,
});

// แนบ Bearer token ก่อนยิงทุกครั้ง
api.interceptors.request.use((config) => {
  const t = localStorage.getItem("token");
  if (t) config.headers.Authorization = `Bearer ${t}`;
  return config;
});

// จัดการ 401: เคลียร์ session แล้วพากลับหน้าล็อกอิน
api.interceptors.response.use(
  (res) => res,
  (err) => {
    const status = err?.response?.status;
    if (status === 401) {
      localStorage.removeItem("token");
      localStorage.removeItem("role");
      localStorage.removeItem("class_level");
      // ส่งกลับหน้า login
      if (window.location.pathname !== "/") {
        window.location.replace("/");
      }
    }
    return Promise.reject(err);
  }
);

export default api;
