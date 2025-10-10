// src/pages/AttendanceHome.jsx
import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FiLogOut, FiCalendar } from "react-icons/fi";
import api from "../services/api";
import "./TeacherDashboard.css";
import SidebarTeacher from "../components/SidebarTeacher";

// รูปแบบชั้นมาตรฐานในระบบ (ใช้เทียบ/แสดงผล)
const CLASS_LEVELS = ["บริบาล 1", "บริบาล 2", "บริบาล 3"];

// ---- helper: normalize ชื่อชั้นให้เป็นรูปแบบเดียวกัน ----
function normalizeClass(raw) {
  const c = String(raw || "").toLowerCase().replace(/\s+/g, " ").trim();
  if (!c) return "";
  if (c === "1" || /บริบาล\s*1/.test(c)) return "บริบาล 1";
  if (c === "2" || /บริบาล\s*2/.test(c)) return "บริบาล 2";
  if (c === "3" || /บริบาล\s*3/.test(c)) return "บริบาล 3";
  return "";
}

export default function AttendanceHome() {
  const navigate = useNavigate();

  // เดือนที่เลือก
  const [monthVal, setMonthVal] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  });

  // summaryPerClass = { "บริบาล 1": { total_days, students, present_days, present_rate }, ... }
  const [summaryPerClass, setSummaryPerClass] = useState({});
  const [loading, setLoading] = useState(false);

  // role & ชั้นของผู้ใช้ปัจจุบัน
  const role = (localStorage.getItem("role") || "").toLowerCase();
  const myClass = normalizeClass(localStorage.getItem("class_level"));

  // ถ้า admin เห็นทุกชั้น / ถ้า teacher เห็นแค่ชั้นตัวเอง
  const classesToShow = role === "admin" ? CLASS_LEVELS : myClass ? [myClass] : [];

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("role");
    navigate("/");
  };

  // โหลดสรุป (เหมือนเดิม)
  const fetchAll = async () => {
    setLoading(true);
    try {
      const [y, m] = monthVal.split("-").map(Number);

      // 1) สรุปการมาเรียน (รายคนทั้งระบบ)
      const attRes = await api.get("/attendance/summary", {
        params: {
          year: y,
          month: m,
          // ถ้า backend รองรับกรองชั้น: ...(role === "teacher" && myClass ? { class: myClass } : {}),
        },
      });
      const { total_days = 0, summary = [] } = attRes.data || {};

      // 2) รายชื่อนักเรียน (ครู = ชั้นตัวเอง, แอดมิน = ทั้งหมด)
      const stuRes = await api.get("/students", {
        params: {
          status: "active",
          ...(role === "teacher" && myClass ? { class: myClass } : {}),
        },
      });
      const students = Array.isArray(stuRes.data) ? stuRes.data : [];

      // map: student_id -> class
      const idToClass = new Map(
        students.map((s) => [Number(s.id), normalizeClass(s.class_level)])
      );

      // นับนักเรียนต่อชั้น (เฉพาะชั้นที่ต้องแสดง)
      const classCounts = classesToShow.reduce((acc, cls) => {
        acc[cls] = students.filter(
          (s) => normalizeClass(s.class_level) === cls
        ).length;
        return acc;
      }, {});

      // bucket เริ่มต้น
      const bucket = {};
      for (const cls of classesToShow) {
        bucket[cls] = {
          total_days,
          students: classCounts[cls] || 0,
          present_days: 0,
          present_rate: 0,
        };
      }

      // รวม present_days ต่อชั้นจาก summary รายคน
      for (const row of summary) {
        const cls = idToClass.get(Number(row.student_id)) || "";
        if (!classesToShow.includes(cls)) continue;
        bucket[cls].present_days += Number(row.present_days || 0);
      }

      // คิดเปอร์เซ็นต์เฉลี่ยต่อชั้น
      for (const cls of classesToShow) {
        const b = bucket[cls];
        const denom = (b.students || 0) * (b.total_days || 0);
        b.present_rate = denom ? Number(((b.present_days / denom) * 100).toFixed(2)) : 0;
      }

      setSummaryPerClass(bucket);
    } catch (e) {
      console.warn("fetchAll failed:", e);
      setSummaryPerClass({});
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [monthVal, myClass, role]);

  // -------- local styles (การ์ดแบบที่แนบ) --------
  const styles = `
    .dash-row { display:grid; grid-template-columns: repeat(auto-fit,minmax(260px,1fr)); gap:16px; margin-bottom:16px; }
    .dash-card {
      background:#fff; border:1px solid #e2e8f0; border-radius:16px;
      padding:20px; box-shadow: 0 2px 6px rgba(15,23,42,.04);
    }
    .dash-caption { color:#64748b; font-weight:700; margin-bottom:6px; }
    .dash-primary { font-size:40px; line-height:1; font-weight:800; color:#0f172a; }
    .dash-sub { color:#64748b; margin-top:10px; }
  `;

  return (
    <div className="td-layout">
      <style>{styles}</style>

      {/* ✅ 1) เปลี่ยนจาก <aside> เดิม มาใช้ Sidebar กลาง */}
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
            <h2>เช็คมาเรียน — สรุปรายชั้น</h2>
            <p className="muted">เดือนที่เลือก: {monthVal}</p>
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
            <button className="btn small" onClick={fetchAll}>
              รีเฟรช
            </button>
          </div>
        </div>

        {loading ? (
          <div className="loading">กำลังโหลด...</div>
        ) : classesToShow.length === 0 ? (
          // กรณีครูยังไม่ถูกกำหนดชั้น
          <div className="card" style={{ maxWidth: 560 }}>
            <div className="card-title">ยังไม่ได้กำหนดชั้นให้ครู</div>
            <div className="muted" style={{ marginTop: 6 }}>
              ให้ผู้ดูแลระบบกำหนด <b>class_level</b> ให้บัญชีครู (เช่น “บริบาล 1”) แล้วรีเฟรชหน้า
            </div>
          </div>
        ) : (
          <>
            {/* การ์ดสรุปด้านบน (เฉพาะครู) */}
            {role === "teacher" && myClass && (
              <div className="dash-row">
                <div className="dash-card">
                  <div className="dash-caption">ชั้นของฉัน</div>
                  <div className="dash-primary">{myClass}</div>
                  <div className="dash-sub">แสดงเฉพาะข้อมูลของครูประจำชั้นนี้เท่านั้น</div>
                </div>

                <div className="dash-card">
                  <div className="dash-caption">จำนวนนักเรียน</div>
                  <div className="dash-primary">
                    {summaryPerClass[myClass]?.students ?? 0} คน
                  </div>
                  <div className="dash-sub">นักเรียนในชั้น {myClass}</div>
                </div>
              </div>
            )}

            {/* ปุ่มอยู่นอกการ์ด (ตามแบบที่ต้องการ) */}
            <div
              className="card-actions"
              style={{ marginTop: 16, display: "flex", gap: 8, flexWrap: "wrap" }}
            >
              <Link
                className="btn small primary"
                to={`/attendance/${encodeURIComponent(classesToShow[0])}`}
              >
                เช็คชื่อ
              </Link>
              <Link
                className="btn small"
                to={`/attendance/${encodeURIComponent(classesToShow[0])}/monthly`}
              >
                ดูสรุปรายเดือน
              </Link>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
