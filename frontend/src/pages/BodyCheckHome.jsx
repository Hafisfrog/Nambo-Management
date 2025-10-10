// src/pages/BodyCheckHome.jsx
import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FiUsers, FiCalendar, FiLogOut } from "react-icons/fi";
import api from "../services/api";
import "./TeacherDashboard.css";
import SidebarTeacher from "../components/SidebarTeacher";

/** แปลงค่า class_level ให้เป็นรูปแบบมาตรฐานเดียวกัน */
const normalizeClass = (raw) => {
  const s = String(raw || "").toLowerCase().replace(/\s+/g, " ").trim();
  if (!s) return "";
  if (s === "1" || /บริบาล\s*1/.test(s)) return "บริบาล 1";
  if (s === "2" || /บริบาล\s*2/.test(s)) return "บริบาล 2";
  if (s === "3" || /บริบาล\s*3/.test(s)) return "บริบาล 3";
  return "";
};

export default function BodyCheckHome() {
  const navigate = useNavigate();

  // ✅ ชั้นของครูจาก localStorage (แอดมินกำหนดตอนจัดบทบาท)
  const teacherClass = normalizeClass(localStorage.getItem("class_level"));

  // วันที่สำหรับหน้า “บันทึกรายวัน”
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10)); // YYYY-MM-DD
  // เดือนสำหรับหน้า “สรุปรายเดือน”
  const [monthVal, setMonthVal] = useState(() => new Date().toISOString().slice(0, 7)); // YYYY-MM

  // จำนวนนักเรียนในชั้นของครู
  const [studentCount, setStudentCount] = useState(0);
  const [loading, setLoading] = useState(false);

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("role");
    navigate("/");
  };

  // ดึงจำนวนนักเรียนเฉพาะชั้นของครู
  const fetchStudentCount = async () => {
    if (!teacherClass) return;
    setLoading(true);
    try {
      const res = await api.get("/students", {
        params: { class: teacherClass, status: "active" },
      });
      const list = Array.isArray(res.data) ? res.data : [];
      setStudentCount(list.length);
    } catch (e) {
      console.warn("load students failed", e);
      setStudentCount(0);
      if ([401, 403].includes(e?.response?.status)) navigate("/");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStudentCount();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [teacherClass]);

  return (
    <div className="td-layout">
      {/* ===== Sidebar ===== */}
      <SidebarTeacher />

      {/* ===== Main ===== */}
      <main className="td-main">
        {/* Topbar */}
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
            <h2>ตรวจความสะอาดร่างกาย — ชั้นของฉัน</h2>
            <p className="muted">วันที่เลือก: {date} · เดือนที่เลือก: {monthVal}</p>
          </div>

          <div className="tools" style={{ gap: 12, flexWrap: "wrap" }}>
            <div className="date-wrap">
              <label><FiCalendar /> เลือกวันที่ (บันทึกรายวัน)</label>
              <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
            <div className="date-wrap">
              <label><FiCalendar /> เลือกเดือน (สรุปรายเดือน)</label>
              <input type="month" value={monthVal} onChange={(e) => setMonthVal(e.target.value)} />
            </div>
          </div>
        </div>

        {/* ===== การ์ดเฉพาะ “ชั้นของครู” ===== */}
        {!teacherClass ? (
          <div className="card">
            <div className="card-title">ยังไม่กำหนดชั้นให้ครู</div>
            <div className="muted" style={{ marginTop: 6 }}>
              ให้ผู้ดูแลระบบกำหนด <b>class_level</b> ให้บัญชีครู (เช่น “บริบาล 1”) แล้วรีเฟรชหน้าอีกครั้ง
            </div>
          </div>
        ) : loading ? (
          <div className="loading">กำลังโหลด...</div>
        ) : (
          <div
            className="cards"
            style={{ display: "grid", gridTemplateColumns: "repeat(1,1fr)", gap: 16 }}
          >
            <div className="card">
              <div className="card-title">{teacherClass}</div>
              <div className="muted" style={{ marginTop: 6 }}>
                นักเรียนทั้งหมด {studentCount} คน
              </div>

              <div style={{ marginTop: 12, display: "flex", gap: 8, flexWrap: "wrap" }}>
                {/* ไปหน้าบันทึก “รายวัน” */}
                <Link
                  className="btn small primary"
                  to={`/body-check/${encodeURIComponent(teacherClass)}?date=${date}`}
                >
                  บันทึกรายวัน
                </Link>

                {/* ไปหน้า “สรุปรายเดือน” */}
                <Link
                  className="btn small"
                  to={`/body-check/${encodeURIComponent(teacherClass)}/monthly?month=${monthVal}`}
                >
                  ดูสรุปรายเดือน
                </Link>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
