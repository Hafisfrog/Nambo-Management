// src/pages/GameHome.jsx
import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FiCalendar, FiUsers, FiLogOut } from "react-icons/fi";
import api from "../services/api";
import "./TeacherDashboard.css";
import SidebarTeacher from "../components/SidebarTeacher";

/* แปลงค่า class_level จาก localStorage ให้เป็นรูปแบบมาตรฐาน */
const normalizeClass = (raw) => {
  const s = String(raw || "").toLowerCase().replace(/\s+/g, " ").trim();
  if (!s) return "";
  if (s === "1" || /บริบาล\s*1/.test(s)) return "บริบาล 1";
  if (s === "2" || /บริบาล\s*2/.test(s)) return "บริบาล 2";
  if (s === "3" || /บริบาล\s*3/.test(s)) return "บริบาล 3";
  return "";
};

export default function GameHome() {
  const navigate = useNavigate();

  // ✔ ชั้นของครูจาก localStorage (ให้แอดมินกำหนดตอนจัดบทบาท)
  const myClass = normalizeClass(localStorage.getItem("class_level"));

  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10)); // YYYY-MM-DD
  const [monthVal, setMonthVal] = useState(() => new Date().toISOString().slice(0, 7)); // YYYY-MM
  const [studentCount, setStudentCount] = useState(0);
  const [loading, setLoading] = useState(false);

  // โหลดจำนวน “นักเรียนในชั้นของฉัน”
  const fetchCount = async () => {
    if (!myClass) return;
    setLoading(true);
    try {
      const r = await api.get("/students", { params: { status: "active", class: myClass } });
      const list = Array.isArray(r.data) ? r.data : [];
      setStudentCount(list.length);
    } catch (e) {
      console.warn("freeplay count failed", e);
      setStudentCount(0);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCount();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [myClass]);

  const logout = () => {
    localStorage.clear();
    navigate("/");
  };

  return (
    <div className="td-layout">
      {/* Sidebar */}
      <SidebarTeacher />

      {/* Main */}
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
            <h2>กิจกรรมเสรี — ชั้นของฉัน</h2>
            <p className="muted">วันที่: {date} · เดือน: {monthVal}</p>
          </div>
          <div className="tools" style={{ gap: 8 }}>
            <div className="date-wrap">
              <label><FiCalendar /> วันที่</label>
              <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
            <div className="date-wrap">
              <label><FiCalendar /> เดือน</label>
              <input type="month" value={monthVal} onChange={(e) => setMonthVal(e.target.value)} />
            </div>
            <button className="btn small" onClick={fetchCount} disabled={loading}>รีเฟรช</button>
          </div>
        </div>

        {!myClass ? (
          <div className="card">
            <div className="card-title">ยังไม่ได้กำหนดชั้นให้ครู</div>
            <div className="muted" style={{ marginTop: 6 }}>
              ให้ผู้ดูแลระบบกำหนด <b>class_level</b> ให้บัญชีครู (เช่น “บริบาล 1”) จากหน้า Admin แล้วรีเฟรชหน้านี้
            </div>
          </div>
        ) : loading ? (
          <div className="loading">กำลังโหลด...</div>
        ) : (
          <div className="cards" style={{ display: "grid", gridTemplateColumns: "repeat(1,1fr)", gap: 16 }}>
            <div className="card">
              <div className="card-title">{myClass}</div>
              <div className="muted" style={{ marginTop: 6 }}>นักเรียน {studentCount} คน</div>
              <div style={{ marginTop: 12, display: "flex", gap: 8, flexWrap: "wrap" }}>
                <Link className="btn small primary" to={`/freeplay/${encodeURIComponent(myClass)}?date=${date}`}>
                  บันทึกรายวัน
                </Link>
                <Link className="btn small" to={`/freeplay/${encodeURIComponent(myClass)}/monthly?month=${monthVal}`}>
                  สรุปรายเดือน
                </Link>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
