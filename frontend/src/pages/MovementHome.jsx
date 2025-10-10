// src/pages/MovementHome.jsx
import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FiUsers, FiLogOut } from "react-icons/fi";
import api from "../services/api";
import "./TeacherDashboard.css";
import SidebarTeacher from "../components/SidebarTeacher";

/* ---------- helpers ---------- */
// normalize class_level ใน localStorage ให้เป็นรูปแบบเดียวกัน
const normalizeClass = (raw) => {
  const s = String(raw || "").toLowerCase().replace(/\s+/g, " ").trim();
  if (!s) return "";
  if (s === "1" || /บริบาล\s*1/.test(s)) return "บริบาล 1";
  if (s === "2" || /บริบาล\s*2/.test(s)) return "บริบาล 2";
  if (s === "3" || /บริบาล\s*3/.test(s)) return "บริบาล 3";
  return "";
};

// ปี/เทอมปัจจุบันแบบไทย (เทอม1: พ.ค.–ต.ค., เทอม2: พ.ย.–มี.ค., เม.ย.=เทอม2ปีก่อน)
function getDefaultAcademic() {
  const d = new Date();
  const m = d.getMonth() + 1;
  const y = d.getFullYear();
  if (m >= 5 && m <= 10) return { year: y, term: 1 };
  if (m === 4) return { year: y - 1, term: 2 };
  return { year: m >= 11 ? y : y - 1, term: 2 };
}

export default function MovementHome() {
  const navigate = useNavigate();

  // ✔ ชั้นของครูจาก localStorage (ตั้งโดยแอดมินตอนกำหนดบทบาท)
  const myClass = normalizeClass(localStorage.getItem("class_level"));

  const def = getDefaultAcademic();
  const [year, setYear] = useState(def.year);
  const [term, setTerm] = useState(def.term); // 1 | 2

  // ตัวเลขเฉพาะ “ชั้นของฉัน”
  const [studentCount, setStudentCount] = useState(0);
  const [recordedCount, setRecordedCount] = useState(0);
  const [loading, setLoading] = useState(false);

  const logout = () => {
    localStorage.clear();
    navigate("/");
  };

  // ดึงตัวเลขสรุปเฉพาะชั้นของฉัน
  const fetchMyClassCounts = async (ay = year, t = term) => {
    if (!myClass) return;
    setLoading(true);
    try {
      // 1) นับนักเรียนในห้องของฉัน (active)
      const sres = await api.get("/students", { params: { status: "active", class: myClass } });
      const list = Array.isArray(sres.data) ? sres.data : [];
      setStudentCount(list.length);

      // 2) นับ "มีการบันทึกแล้ว" ในเทอมนั้น (อย่างน้อย 1 ช่องมีค่า)
      const r = await api.get("/movement", { params: { year: ay, term: t, class: myClass } });
      const rows = Array.isArray(r.data?.records) ? r.data.records : [];
      const filled = rows.filter(
        (x) => x.body_movement || x.gesture_follow || x.fun_expression || x.summary
      ).length;
      setRecordedCount(filled);
    } catch (e) {
      console.warn("load movement summary failed", e);
      setStudentCount(0);
      setRecordedCount(0);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMyClassCounts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // เปลี่ยนปี/เทอมแล้วรีเฟรช
  const onChangeYear = (val) => {
    const y = Number(val || def.year);
    setYear(y);
    fetchMyClassCounts(y, term);
  };
  const onChangeTerm = (val) => {
    const t = Number(val || 1);
    setTerm(t);
    fetchMyClassCounts(year, t);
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
            <h2>กิจกรรมเคลื่อนไหวและจังหวะ — ชั้นของฉัน</h2>
            <p className="muted">
              ปีการศึกษา: {year} · เทอม: {term}
            </p>
          </div>
          <div className="tools">
            <div className="date-wrap">
              <label>ปีการศึกษา</label>
              <input
                type="number"
                min="2000"
                max="2100"
                value={year}
                onChange={(e) => onChangeYear(e.target.value)}
                style={{ width: 110 }}
              />
            </div>
            <div className="date-wrap">
              <label>เทอม</label>
              <select value={term} onChange={(e) => onChangeTerm(e.target.value)}>
                <option value={1}>เทอม 1</option>
                <option value={2}>เทอม 2</option>
              </select>
            </div>
            <button className="btn small" onClick={() => fetchMyClassCounts(year, term)} disabled={loading}>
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
                นักเรียน {studentCount} คน · บันทึกแล้ว {recordedCount} คน
              </div>
              <div style={{ marginTop: 12 }}>
                {/* ลิงก์ไปหน้าบันทึกรายเทอม (ส่งปี/เทอมเป็น query) */}
                <Link
                  className="btn small primary"
                  to={`/movement/${encodeURIComponent(myClass)}?year=${year}&term=${term}`}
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
