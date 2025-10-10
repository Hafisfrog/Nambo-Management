// src/pages/ToothBrushingHome.jsx
import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FiUsers, FiSmile, FiCalendar, FiLogOut } from "react-icons/fi";
import api from "../services/api";
import "./TeacherDashboard.css";
import SidebarTeacher from "../components/SidebarTeacher";

/* ---------------- Helpers ---------------- */
const CLASS_LEVELS = ["บริบาล 1", "บริบาล 2", "บริบาล 3"];

// ทำให้ค่าชั้นจาก localStorage/DB อยู่ในรูปแบบมาตรฐาน
function normalizeClass(raw) {
  const c = String(raw || "").toLowerCase().replace(/\s+/g, " ").trim();
  if (!c) return "";
  if (c === "1" || /บริบาล\s*1/.test(c)) return "บริบาล 1";
  if (c === "2" || /บริบาล\s*2/.test(c)) return "บริบาล 2";
  if (c === "3" || /บริบาล\s*3/.test(c)) return "บริบาล 3";
  return "";
}
/* ----------------------------------------- */

export default function ToothBrushingHome() {
  const navigate = useNavigate();

  // ชั้นของครู (กำหนดตอน admin อัปเดต role/class_level)
  const myClass = normalizeClass(localStorage.getItem("class_level")) || CLASS_LEVELS[0];

  const [monthVal, setMonthVal] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  });

  // ข้อมูลของ "ชั้นของฉัน" เท่านั้น
  const [count, setCount] = useState(0); // จำนวนนักเรียนในชั้นนี้
  const [avg, setAvg] = useState(0);     // อัตราแปรงเฉลี่ยทั้งชั้นในเดือนนั้น (%)
  const [loading, setLoading] = useState(false);

  const logout = () => {
    localStorage.clear();
    navigate("/");
  };

  const fetchData = async () => {
    setLoading(true);
    try {
      // 1) จำนวนนักเรียนเฉพาะชั้นของฉัน
      const sres = await api.get("/students", { params: { status: "active", class: myClass } });
      const studentsInClass = Array.isArray(sres.data) ? sres.data.length : 0;
      setCount(studentsInClass);

      // 2) อัตราแปรงเฉลี่ยเฉพาะชั้นของฉันในเดือนนั้น
      const [y, m] = monthVal.split("-").map(Number);
      try {
        // backend ควรรองรับ /brushing/summary?year=YYYY&month=M&class=บริบาล 1
        const r = await api.get("/brushing/summary", { params: { year: y, month: m, class: myClass } });
        const total_days = r.data?.total_days || 0;
        const summary = Array.isArray(r.data?.summary) ? r.data.summary : [];

        // sum brushed_days ของคนในชั้น / (จำนวนนักเรียนใน summary * total_days)
        const studentsInSummary = summary.length || 0;
        const sumBrushed = summary.reduce((acc, row) => acc + (row.brushed_days || 0), 0);
        const denom = (studentsInSummary * total_days) || 0;
        const avgPct = denom ? Number(((sumBrushed / denom) * 100).toFixed(2)) : 0;

        setAvg(avgPct);
      } catch {
        setAvg(0);
      }
    } catch {
      setCount(0);
      setAvg(0);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [monthVal, myClass]);

  return (
    <div className="td-layout">
      {/* Sidebar */}
      {/* import/ประกาศ หน้าอื่นมาใช้ได้เลย */}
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
            <h2>บันทึกแปรงฟัน — ชั้นของฉัน</h2>
            <p className="muted">ชั้น: <b>{myClass}</b> · เดือนที่เลือก: {monthVal}</p>
          </div>
          <div className="tools">
            <div className="date-wrap">
              <label><FiCalendar /> เลือกเดือน</label>
              <input type="month" value={monthVal} onChange={(e) => setMonthVal(e.target.value)} />
            </div>
            <button className="btn small" onClick={fetchData}>รีเฟรช</button>
          </div>
        </div>

        {loading ? (
          <div className="loading">กำลังโหลด...</div>
        ) : (
          <div className="cards" style={{ display: "grid", gridTemplateColumns: "repeat(1, 1fr)", gap: 16 }}>
            <div className="card">
              <div className="card-title">{myClass}</div>
              <div className="card-value">เฉลี่ย {avg}%</div>
              <div className="muted" style={{ marginTop: 6 }}>
                นักเรียน {count} คน
              </div>
              <div style={{ marginTop: 12, display: "flex", gap: 8 }}>
                {/* ไปหน้าบันทึกรายวันของ "ชั้นของฉัน" */}
                <Link
                  className="btn small primary"
                  to={`/tooth-brushing/${encodeURIComponent(myClass)}?date=${monthVal}-01`}
                >
                  ไปบันทึก (รายวัน)
                </Link>

                {/* ไปหน้าสรุปรายเดือนของ "ชั้นของฉัน" */}
                <Link
                  className="btn small"
                  to={`/tooth-brushing/${encodeURIComponent(myClass)}/monthly?month=${monthVal}`}
                >
                  ดูสรุปเดือน
                </Link>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
