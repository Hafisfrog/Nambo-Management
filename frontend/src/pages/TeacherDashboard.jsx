// src/pages/TeacherDashboard.jsx
import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FiLogOut, FiSearch } from "react-icons/fi";
import "./TeacherDashboard.css";
import api from "../services/api";
import SidebarTeacher from "../components/SidebarTeacher"; // ✅ เพิ่มบรรทัดนี้

const CLASS_LEVELS = ["บริบาล 1", "บริบาล 2", "บริบาล 3"];

export default function TeacherDashboard() {
  const navigate = useNavigate();
  const [me, setMe] = useState(null);

  const classLevelFromStorage = localStorage.getItem("class_level");
  const [selectedClass, setSelectedClass] = useState(classLevelFromStorage || CLASS_LEVELS[0]);

  const [students, setStudents] = useState([]);
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);

  // ⛔️ เอาบรรทัดนี้ออก: const cls = selectedClass ? encodeURIComponent(selectedClass) : "";

  // โหลดผู้ใช้
  useEffect(() => {
    (async () => {
      try {
        const token = localStorage.getItem("token");
        if (!token) return navigate("/");
        const { data } = await api.get("/me"); // ใช้ /me
        setMe(data);
        if (data?.class_level) {
          localStorage.setItem("class_level", data.class_level);
          setSelectedClass(data.class_level);
        }
        if (data?.role) localStorage.setItem("role", data.role);
      } catch {
        navigate("/");
      }
    })();
  }, [navigate]);

  // โหลดนักเรียน
  useEffect(() => {
    (async () => {
      try {
        const token = localStorage.getItem("token");
        if (!token) return;
        setLoading(true);
        const res = await api.get("/students", { params: { class: selectedClass } });
        setStudents(Array.isArray(res.data) ? res.data : []);
      } catch (e) {
        console.error("โหลดข้อมูลนักเรียนไม่สำเร็จ", e);
        setStudents([]);
      } finally {
        setLoading(false);
      }
    })();
  }, [selectedClass]);

  const filtered = useMemo(() => {
    if (!q.trim()) return students;
    const k = q.toLowerCase();
    return students.filter(
      (s) =>
        String(s.fullname ?? "").toLowerCase().includes(k) ||
        String(s.student_id ?? "").toLowerCase().includes(k) ||
        String(s.citizen_id ?? "").toLowerCase().includes(k) ||
        String(s.number ?? "").toLowerCase().includes(k)
    );
  }, [q, students]);

  const logout = () => {
    localStorage.clear();
    navigate("/");
  };

  return (
    <div className="td-layout">
      {/* ✅ ใช้ SidebarTeacher แทน aside */}
      <SidebarTeacher me={me} />

      <main className="td-main">
        <div className="topbar">
          <span className="badge">Teacher</span>
          <div className="top-actions">
            <button className="btn logout" onClick={logout}>
              <FiLogOut /> ออกจากระบบ
            </button>
          </div>
        </div>

        <div className="section-head" style={{ marginTop: 8 }}>
          <div>
            <h2>รายชื่อนักเรียน</h2>
            <p className="muted">
              ชั้นที่เลือก: <b>{selectedClass}</b> · ทั้งหมด {filtered.length} คน
            </p>
          </div>
        </div>

        <div className="tools" style={{ display: "flex", gap: 12, alignItems: "center", marginBottom: 12 }}>
          <div className="search-wrap">
            <FiSearch />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={`ค้นหาใน ${selectedClass}: ชื่อ / เลขที่ / รหัส / บัตร`}
            />
          </div>
        </div>

        <div className="cards">
          <div className="card">
            <div className="card-title">นักเรียนในชั้นนี้</div>
            <div className="card-value">{students.length}</div>
          </div>
        </div>

        <div className="table-wrap">
          {loading ? (
            <div className="loading">กำลังโหลด...</div>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th style={{ width: 80 }}>เลขที่</th>
                  <th>รหัสนักเรียน</th>
                  <th>ชื่อ - สกุล</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length ? (
                  filtered
                    .slice()
                    .sort((a, b) => (a.number ?? 0) - (b.number ?? 0))
                    .map((s) => (
                      <tr key={s.id}>
                        <td>{s.number}</td>
                        <td>{s.student_id || "-"}</td>
                        <td>{s.fullname}</td>
                      </tr>
                    ))
                ) : (
                  <tr>
                    <td colSpan={3} style={{ textAlign: "center", color: "#94a3b8" }}>
                      ไม่พบข้อมูล
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </div>
      </main>
    </div>
  );
}
