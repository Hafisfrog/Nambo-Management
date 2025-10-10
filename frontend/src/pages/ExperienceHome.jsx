// src/pages/ExperienceHome.jsx
import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FiUsers, FiCalendar, FiLogOut, FiBookOpen } from "react-icons/fi";
import api from "../services/api";
import "./TeacherDashboard.css";
import SidebarTeacher from "../components/SidebarTeacher";

/* ===== helper: normalize class_level (หลีกเลี่ยงสะกดหลายแบบ) ===== */
const normalizeClass = (raw) => {
  const s = String(raw || "").toLowerCase().replace(/\s+/g, " ").trim();
  if (!s) return "";
  if (s === "1" || /บริบาล\s*1/.test(s)) return "บริบาล 1";
  if (s === "2" || /บริบาล\s*2/.test(s)) return "บริบาล 2";
  if (s === "3" || /บริบาล\s*3/.test(s)) return "บริบาล 3";
  return "";
};

/* ปีการศึกษา/เทอมเริ่มต้นตามปฏิทินไทย */
function getDefaultAcademic() {
  const d = new Date();
  const m = d.getMonth() + 1;
  const y = d.getFullYear();
  if (m >= 5 && m <= 10) return { year: y, term: 1 };    // พ.ค.–ต.ค. = เทอม 1
  if (m === 4)            return { year: y - 1, term: 2 }; // เม.ย. = เทอม 2 ปีก่อน
  return { year: (m >= 11 ? y : y - 1), term: 2 };        // พ.ย.–มี.ค. = เทอม 2
}

export default function ExperienceHome() {
  const navigate = useNavigate();

  // ✔ ชั้นของครูจาก localStorage (ตั้งโดยแอดมินตอนกำหนดบทบาท)
  const myClass = normalizeClass(localStorage.getItem("class_level"));

  const def = getDefaultAcademic();
  const [academicYear, setAcademicYear] = useState(def.year);
  const [term, setTerm] = useState(def.term);

  // ตัวเลขสรุปเฉพาะ “ชั้นของฉัน”
  const [studentCount, setStudentCount] = useState(0); // จำนวนนักเรียนในชั้น
  const [filledCount, setFilledCount] = useState(0);   // จำนวนที่บันทึกแล้ว (อย่างน้อย 1 ช่อง)
  const [loading, setLoading] = useState(false);

  const logout = () => {
    localStorage.clear();
    navigate("/");
  };

  // โหลดตัวเลขสรุปเฉพาะชั้นของฉัน
  const fetchMyClassSummary = async (y = academicYear, t = term) => {
    if (!myClass) return;
    setLoading(true);
    try {
      // 1) นับนักเรียนในห้องของฉัน
      const sres = await api.get("/students", { params: { status: "active", class: myClass } });
      const students = Array.isArray(sres.data) ? sres.data : [];
      setStudentCount(students.length);

      // 2) ดึงบันทึกของ “ชั้นของฉัน” ในปี/เทอมที่เลือก
      const eres = await api.get("/experience", { params: { year: y, term: t, class: myClass } });
      const rows = Array.isArray(eres.data?.records) ? eres.data.records : [];

      // นับเฉพาะคนที่มีค่าอย่างน้อยหนึ่งช่อง
      const filled = rows.filter(
        (r) => r.talk_opinion || r.answering || r.express
      ).length;
      setFilledCount(filled);
    } catch (e) {
      console.warn("load experience summary failed", e);
      setStudentCount(0);
      setFilledCount(0);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMyClassSummary();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    fetchMyClassSummary(academicYear, term);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [academicYear, term]);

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
            <h2>กิจกรรมเสริมประสบการณ์ — ชั้นของฉัน</h2>
            <p className="muted">ปีการศึกษา: {academicYear} · เทอม: {term}</p>
          </div>
          <div className="tools">
            <div className="date-wrap">
              <label><FiCalendar /> ปีการศึกษา</label>
              <input
                type="number"
                min="2000"
                max="2100"
                value={academicYear}
                onChange={(e) => setAcademicYear(Number(e.target.value || def.year))}
                style={{ width: 110 }}
              />
            </div>
            <div className="date-wrap">
              <label><FiCalendar /> เทอม</label>
              <select value={term} onChange={(e) => setTerm(Number(e.target.value))}>
                <option value={1}>เทอม 1</option>
                <option value={2}>เทอม 2</option>
              </select>
            </div>
            <button className="btn small" onClick={() => fetchMyClassSummary()}>
              รีเฟรช
            </button>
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
                นักเรียน {studentCount} คน · บันทึกแล้ว {filledCount} คน
              </div>
              <div style={{ marginTop: 12 }}>
                <Link
                  className="btn small primary"
                  to={`/experience/${encodeURIComponent(myClass)}?year=${academicYear}&term=${term}`}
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
