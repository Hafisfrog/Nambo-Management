// src/pages/HealthHome.jsx
import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FiUsers, FiCalendar, FiLogOut, FiRefreshCw } from "react-icons/fi";
import api from "../services/api";
import "./TeacherDashboard.css";
import SidebarTeacher from "../components/SidebarTeacher";


// ให้ชื่อชั้นเป็นมาตรฐาน
const normalizeClass = (raw) => {
  const s = String(raw || "").toLowerCase().replace(/\s+/g, " ").trim();
  if (!s) return "";
  if (s === "1" || /บริบาล\s*1/.test(s)) return "บริบาล 1";
  if (s === "2" || /บริบาล\s*2/.test(s)) return "บริบาล 2";
  if (s === "3" || /บริบาล\s*3/.test(s)) return "บริบาล 3";
  return "";
};

export default function HealthHome() {
  const navigate = useNavigate();
  const myClass = normalizeClass(localStorage.getItem("class_level"));

  // เดือนที่เลือก (YYYY-MM)
  const [monthVal, setMonthVal] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  });

  // สรุปการ์ด
  const [studentCount, setStudentCount] = useState(0);
  const [stats, setStats] = useState({ total_days: 0, recorded_days: 0 });
  const [loading, setLoading] = useState(false);

  const logout = () => { localStorage.clear(); navigate("/"); };

  const fetchCards = async () => {
    if (!myClass) return;
    setLoading(true);
    try {
      // 1) จำนวนนักเรียนในชั้นนี้
      const sres = await api.get("/students", {
        params: { class: myClass, status: "active" },
      });
      setStudentCount(Array.isArray(sres.data) ? sres.data.length : 0);

      // 2) สถิติสุขภาพรายเดือนของชั้นนี้
      const hres = await api.get("/health/stats", {
        params: { month: monthVal, class: myClass },
      });
      setStats({
        total_days: Number(hres.data?.total_days || 0),
        recorded_days: Number(hres.data?.recorded_days || 0),
      });
    } catch (e) {
      console.warn("fetchCards failed", e);
      setStats({ total_days: 0, recorded_days: 0 });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchCards(); }, [myClass, monthVal]);

  const monthTH = (() => {
    const [y, m] = monthVal.split("-").map(Number);
    const th = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];
    return `${th[(m || 1) - 1]} ${y}`;
  })();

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

        {/* หัวข้อ + เลือกเดือน */}
        <div className="section-head">
          <div>
            <h2>สุขภาพอนามัย — ชั้นของฉัน</h2>
            <p className="muted">
              ชั้น: <b>{myClass || "-"}</b> · เดือน: {monthVal}
            </p>
          </div>
          <div className="tools" style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <div className="date-wrap">
              <label><FiCalendar /> เลือกเดือน</label>
              <input
                type="month"
                value={monthVal}
                onChange={(e) => setMonthVal(e.target.value)}
              />
            </div>
            <button className="btn" onClick={fetchCards}><FiRefreshCw /> รีเฟรช</button>
          </div>
        </div>

        
        {!myClass ? (
          <div className="card">
            <div className="card-title">ยังไม่กำหนดชั้นให้ครู</div>
            <div className="muted" style={{ marginTop: 6 }}>
              ให้ผู้ดูแลระบบกำหนด <b>class_level</b> ให้บัญชีครู แล้วรีเฟรชหน้าอีกครั้ง
            </div>
          </div>
        ) : loading ? (
          <div className="loading">กำลังโหลด...</div>
        ) : (
          <div className="cards" style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 16 }}>
            <div className="card">
              <div className="card-title">ชั้นของฉัน</div>
              <div className="card-value" style={{ fontSize: 28, fontWeight: 700 }}>{myClass}</div>
              <div className="muted" style={{ marginTop: 6 }}>แสดงเฉพาะข้อมูลของครูประจำชั้นนี้เท่านั้น</div>
            </div>

            <div className="card">
              <div className="card-title">จำนวนนักเรียน</div>
              <div className="card-value" style={{ fontSize: 28, fontWeight: 700 }}>
                {studentCount} คน
              </div>
              <div className="muted" style={{ marginTop: 6 }}>
                นักเรียนในชั้น {myClass}
              </div>
            </div>

          </div>
        )}

        {/* ปุ่มไปหน้าบันทึก + หน้าสรุป */}
        {myClass && !loading && (
          <div style={{ marginTop: 16, display: "flex", gap: 12, flexWrap: "wrap" }}>
            <Link
              className="btn primary"
              to={`/health-record/${encodeURIComponent(myClass)}`}
            >
              เปิดหน้าบันทึกสุขภาพ • {myClass}
            </Link>

            <Link
              className="btn"
              to={`/health-summary/${encodeURIComponent(myClass)}?month=${monthVal}`}
            >
              ดูสรุปสุขภาพรายเดือน • {myClass}
            </Link>
          </div>
        )}

      </main>
    </div>
  );
}
