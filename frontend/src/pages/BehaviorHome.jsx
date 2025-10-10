// src/pages/BehaviorHome.jsx
import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FiBookOpen, FiCalendar, FiLogOut } from "react-icons/fi";
import api from "../services/api";
import "./TeacherDashboard.css";
import SidebarTeacher from "../components/SidebarTeacher";

/* ===== helper: แปลง class_level ให้เป็นรูปแบบมาตรฐาน (แทน useMyClass) ===== */
const normalizeClass = (raw) => {
  const s = String(raw || "").toLowerCase().replace(/\s+/g, " ").trim();
  if (!s) return "";
  if (s === "1" || /บริบาล\s*1/.test(s)) return "บริบาล 1";
  if (s === "2" || /บริบาล\s*2/.test(s)) return "บริบาล 2";
  if (s === "3" || /บริบาล\s*3/.test(s)) return "บริบาล 3";
  return "";
};

export default function BehaviorHome() {
  const navigate = useNavigate();

  // ✔ ดึงชั้นของครูจาก localStorage (admin เป็นคนกำหนดตอนตั้งสิทธิ์)
  const myClass = normalizeClass(localStorage.getItem("class_level"));

  // เดือนที่เลือก (YYYY-MM)
  const [monthVal, setMonthVal] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  });

  // ตัวเลขสรุปเฉพาะ "ชั้นของฉัน"
  const [studentCount, setStudentCount] = useState(0);
  const [logsCount, setLogsCount] = useState(0);
  const [loading, setLoading] = useState(false);

  const logout = () => {
    localStorage.clear();
    navigate("/");
  };

  // โหลดจำนวนนักเรียน + จำนวนบันทึกพฤติกรรมเฉพาะเดือนนั้นสำหรับห้องของครู
  const fetchSummary = async () => {
    if (!myClass) return;
    setLoading(true);
    try {
      // 1) นับนักเรียนเฉพาะชั้นของฉัน
      const sres = await api.get("/students", { params: { status: "active", class: myClass } });
      const students = Array.isArray(sres.data) ? sres.data : [];
      setStudentCount(students.length);

      // 2) โหลดบันทึกพฤติกรรมของปีนั้น แล้วกรองเฉพาะเดือน + เฉพาะนักเรียนในชั้นของฉัน
      const [y, m] = monthVal.split("-").map(Number);

      let bres;
      try {
        // ถ้า backend ของคุณรองรับ ?year=XXX (ตามที่วางโครงไว้ก่อนหน้า)
        bres = await api.get("/behavior", { params: { year: y } });
      } catch {
        // ถ้าไม่รองรับ ก็ fallback ดึงทั้งหมดแล้วค่อยกรองใน FE
        bres = await api.get("/behavior");
      }

      const records = Array.isArray(bres.data?.records) ? bres.data.records : [];
      const idsInMyClass = new Set(students.map((s) => Number(s.id)));

      const countInMonth = records.filter((r) => {
        const d = new Date(r.observed_at);
        const inYearMonth = d.getFullYear() === y && d.getMonth() + 1 === m;
        const inMyClass = idsInMyClass.has(Number(r.student_id));
        return inYearMonth && inMyClass;
      }).length;

      setLogsCount(countInMonth);
    } catch (e) {
      console.warn("load behavior summary failed", e);
      setStudentCount(0);
      setLogsCount(0);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSummary();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [monthVal, myClass]);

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
            <h2>บันทึกพฤติกรรม — ชั้นของฉัน</h2>
            <p className="muted">เดือน: {monthVal}</p>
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

        {/* การ์ดเดียว: เฉพาะห้องของครู */}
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
                นักเรียน {studentCount} คน · บันทึกเดือนนี้ {logsCount} รายการ
              </div>
              <div style={{ marginTop: 12 }}>
                {/* ไปหน้าบันทึกประจำปีของชั้น (ซึ่งภายในจะกรอง “ชั้นของฉัน”) */}
                <Link className="btn small primary" to={`/behavior-annual/${encodeURIComponent(myClass)}`}>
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
