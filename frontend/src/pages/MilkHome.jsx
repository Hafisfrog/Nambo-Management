// src/pages/MilkHome.jsx
import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FiSmile, FiCalendar, FiUsers, FiLogOut } from "react-icons/fi";
import api from "../services/api";
import "./TeacherDashboard.css";
import SidebarTeacher from "../components/SidebarTeacher";

/* ---------- Helpers ---------- */
const CLASS_LEVELS = ["บริบาล 1", "บริบาล 2", "บริบาล 3"];
function normalizeClass(raw) {
  const c = String(raw || "").toLowerCase().replace(/\s+/g, " ").trim();
  if (!c) return "";
  if (c === "1" || /บริบาล\s*1/.test(c)) return "บริบาล 1";
  if (c === "2" || /บริบาล\s*2/.test(c)) return "บริบาล 2";
  if (c === "3" || /บริบาล\s*3/.test(c)) return "บริบาล 3";
  return "";
}
/* ----------------------------- */

export default function MilkHome() {
  const navigate = useNavigate();

  // ชั้นของครู (ถูกกำหนดโดยแอดมินตอนตั้งบทบาท)
  const myClass = normalizeClass(localStorage.getItem("class_level")) || "บริบาล 1";

  const [monthVal, setMonthVal] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  });

  // สรุปเฉพาะชั้นของฉัน
  const [studentsCount, setStudentsCount] = useState(0);
  const [avgRate, setAvgRate] = useState(0);         // ถ้าต้องการแสดง %
  const [totalDays, setTotalDays] = useState(0);
  const [loading, setLoading] = useState(false);

  const logout = () => { localStorage.clear(); navigate("/"); };

  const fetchCounts = async () => {
    setLoading(true);
    try {
      // 1) จำนวนนักเรียนเฉพาะชั้นของฉัน
      const sres = await api.get("/students", { params: { status: "active", class: myClass } });
      const all = Array.isArray(sres.data) ? sres.data : [];
      setStudentsCount(all.length);

      // 2) สรุปนมเฉพาะชั้นของฉันในเดือนนั้น
      const [y, m] = monthVal.split("-").map(Number);
      const sumRes = await api.get("/milk/summary", { params: { year: y, month: m, class: myClass } });
      const total_days = sumRes.data?.total_days || 0;
      const summary = Array.isArray(sumRes.data?.summary) ? sumRes.data.summary : [];

      // เฉลี่ยทั้งชั้น = sum(drank_days) / (นักเรียนใน summary * total_days) * 100
      const studentsInSummary = summary.length || 0;
      const sumDrank = summary.reduce((acc, row) => acc + (Number(row.drank_days) || 0), 0);
      const denom = (studentsInSummary * total_days) || 0;
      const avg = denom ? Number(((sumDrank / denom) * 100).toFixed(2)) : 0;

      setTotalDays(total_days);
      setAvgRate(avg);
    } catch {
      setStudentsCount(0);
      setAvgRate(0);
      setTotalDays(0);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchCounts(); /* eslint-disable-next-line */ }, [monthVal, myClass]);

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
            <h2>บันทึกการดื่มนม — ชั้นของฉัน</h2>
            <p className="muted">
              ชั้น: <b>{myClass}</b> · เดือนที่เลือก: {monthVal}
            </p>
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

        {loading ? (
          <div className="loading">กำลังโหลด...</div>
        ) : (
          <div
            className="cards"
            style={{ display: "grid", gridTemplateColumns: "repeat(1,1fr)", gap: 16 }}
          >
            <div className="card">
              <div className="card-title">{myClass}</div>

              <div className="muted" style={{ marginTop: 6 }}>
                นักเรียน {studentsCount} คน · วันเรียน {totalDays} วัน
              </div>

              {/* ถ้าต้องการโชว์ค่าเฉลี่ยทั้งชั้น เปิดบรรทัดนี้ได้ */}
              {/* <div style={{ marginTop: 6 }}>
                อัตราเฉลี่ยทั้งชั้น: <b>{avgRate}%</b>
              </div> */}

              <div style={{ marginTop: 12, display: "flex", gap: 8 }}>
                <Link
                  className="btn small primary"
                  to={`/milk/${encodeURIComponent(myClass)}?date=${monthVal}-01`}
                >
                  บันทึกประจำวัน
                </Link>
                <Link
                  className="btn small primary"
                  to={`/milk/${encodeURIComponent(myClass)}/monthly?month=${monthVal}`}
                >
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
