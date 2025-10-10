// src/pages/PhysicalHome.jsx
import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FiUsers, FiActivity, FiCalendar, FiLogOut } from "react-icons/fi";
import api from "../services/api";
import "./TeacherDashboard.css";
import SidebarTeacher from "../components/SidebarTeacher";

/* ===== helper ภายในไฟล์ (แทน useMyClass + apiHelpers) ===== */
const normalizeClass = (raw) => {
  const s = String(raw || "").toLowerCase().replace(/\s+/g, " ").trim();
  if (!s) return "";
  if (s === "1" || /บริบาล\s*1/.test(s)) return "บริบาล 1";
  if (s === "2" || /บริบาล\s*2/.test(s)) return "บริบาล 2";
  if (s === "3" || /บริบาล\s*3/.test(s)) return "บริบาล 3";
  return "";
};

export default function PhysicalHome() {
  const navigate = useNavigate();

  // ชั้นของครูจาก localStorage (admin เป็นคนกำหนดตอนตั้งสิทธิ์)
  const myClass = normalizeClass(localStorage.getItem("class_level"));

  // เดือนอ้างอิง (YYYY-MM)
  const [monthVal, setMonthVal] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  });

  // จำนวนนักเรียนใน “ชั้นของฉัน”
  const [studentCount, setStudentCount] = useState(0);
  const [loading, setLoading] = useState(false);

  // นับนักเรียนเฉพาะชั้นของครู
  const fetchActiveStudentCountByClass = async (cls) => {
    try {
      const res = await api.get("/students", { params: { status: "active", class: cls } });
      return Array.isArray(res.data) ? res.data.length : 0;
    } catch {
      return 0;
    }
  };

  const loadCount = async () => {
    if (!myClass) return;
    setLoading(true);
    const n = await fetchActiveStudentCountByClass(myClass);
    setStudentCount(n);
    setLoading(false);
  };

  useEffect(() => {
    loadCount();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [myClass]);

  const logout = () => {
    localStorage.clear();
    navigate("/");
  };

  return (
    <div className="td-layout">
      {/* ===== Sidebar ===== */}
      <SidebarTeacher />

      {/* ===== Main ===== */}
      <main className="td-main">
        <div className="topbar">
          <span className="badge">Teacher</span>
          <div className="top-actions">
            <button className="btn logout" onClick={logout}>
              <FiLogOut /> ออกจากระบบ
            </button>
          </div>
        </div>

        <div className="section-head">
          <div>
            <h2>พัฒนาการร่างกาย — ชั้นของฉัน</h2>
            <p className="muted">เดือนอ้างอิง: {monthVal}</p>
          </div>
          <div className="tools">
            <div className="date-wrap">
              <label><FiCalendar /> เลือกเดือน</label>
              <input
                type="month"
                value={monthVal}
                onChange={(e) => setMonthVal(e.target.value)}
              />
            </div>
          </div>
        </div>

        {/* การ์ดเดียว: เฉพาะชั้นของครู */}
        {!myClass ? (
          <div className="card">
            <div className="card-title">ยังไม่ได้กำหนดชั้นให้ครู</div>
            <div className="muted" style={{ marginTop: 6 }}>
              ให้ผู้ดูแลระบบกำหนด <b>class_level</b> ให้บัญชีครู (เช่น “บริบาล 1”) แล้วลองใหม่อีกครั้ง
            </div>
          </div>
        ) : loading ? (
          <div className="loading">กำลังโหลด...</div>
        ) : (
          <div className="cards" style={{ display: "grid", gridTemplateColumns: "repeat(1,1fr)", gap: 16 }}>
            <div className="card">
              <div className="card-title">{myClass}</div>
              <div className="muted" style={{ marginTop: 6 }}>
                นักเรียน {studentCount} คน
              </div>
              <div style={{ marginTop: 12 }}>
                <Link
                  className="btn small primary"
                  to={`/physical/${encodeURIComponent(myClass)}?date=${monthVal}-01`}
                >
                  เข้าหน้าบันทึก
                </Link>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
