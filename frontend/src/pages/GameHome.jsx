// src/pages/GameHome.jsx
import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FiUsers, FiCalendar, FiLogOut } from "react-icons/fi";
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

// helpers: ปี/เทอม
const defaultAcadYear = () => new Date().getFullYear();
// ตัวอย่างแบ่งเทอม: พ.ค.–ต.ค. = เทอม 1, พ.ย.–เม.ย. = เทอม 2 (ปรับได้ตาม รร.)
const termFromMonth = (m) => (m >= 5 && m <= 10 ? 1 : 2);

export default function GameHome() {
  const navigate = useNavigate();

  // ✔ ชั้นของครูจาก localStorage (แอดมินกำหนดบทบาทไว้แล้ว)
  const myClass = normalizeClass(localStorage.getItem("class_level"));

  // โหมดเทอม (แทนวันที่/เดือน)
  const now = new Date();
  const [acadYear, setAcadYear] = useState(defaultAcadYear());
  const [term, setTerm] = useState(termFromMonth(now.getMonth() + 1));

  // ตัวเลขเฉพาะห้องของฉัน
  const [studentCount, setStudentCount] = useState(0);
  const [loading, setLoading] = useState(false);

  // โหลดจำนวนนักเรียนเฉพาะ “ชั้นของฉัน”
  const fetchCount = async () => {
    if (!myClass) return;
    setLoading(true);
    try {
      const r = await api.get("/students", {
        params: { status: "active", class: myClass },
      });
      const list = Array.isArray(r.data) ? r.data : [];
      setStudentCount(list.length);
    } catch (e) {
      console.warn("game count failed", e);
      setStudentCount(0);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCount();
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
            <h2>กิจกรรมเกมการศึกษา — ชั้นของฉัน</h2>
            <p className="muted">ปีการศึกษา: {acadYear} · เทอม: {term}</p>
          </div>

          <div className="tools" style={{ gap: 8 }}>
            <div className="date-wrap">
              <label>
                <FiCalendar /> ปีการศึกษา
              </label>
              <input
                type="number"
                min="2000"
                max="2100"
                value={acadYear}
                onChange={(e) =>
                  setAcadYear(
                    Number(e.target.value || defaultAcadYear())
                  )
                }
                style={{ width: 120 }}
              />
            </div>

            <div className="date-wrap">
              <label>เทอม</label>
              <select
                value={String(term)}
                onChange={(e) => setTerm(Number(e.target.value) === 2 ? 2 : 1)}
                style={{ width: 120 }}
              >
                <option value="1">เทอม 1</option>
                <option value="2">เทอม 2</option>
              </select>
            </div>

            <button className="btn small" onClick={fetchCount} disabled={loading}>
              รีเฟรช
            </button>
          </div>
        </div>

        {!myClass ? (
          <div className="card">
            <div className="card-title">ยังไม่ได้กำหนดชั้นให้ครู</div>
            <div className="muted" style={{ marginTop: 6 }}>
              ให้ผู้ดูแลระบบกำหนด <b>class_level</b> ให้บัญชีครู (เช่น “บริบาล 1”)
              จากหน้า Admin แล้วรีเฟรชหน้านี้
            </div>
          </div>
        ) : loading ? (
          <div className="loading">กำลังโหลด...</div>
        ) : (
          <div
            className="cards"
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(1,1fr)",
              gap: 16,
            }}
          >
            <div className="card">
              <div className="card-title">{myClass}</div>
              <div className="muted" style={{ marginTop: 6 }}>
                นักเรียน {studentCount} คน
              </div>
              <div
                style={{
                  marginTop: 12,
                  display: "flex",
                  gap: 8,
                  flexWrap: "wrap",
                }}
              >
                {/* ไปหน้า “บันทึกเทอมนี้” */}
                <Link
                  className="btn small primary"
                  to={`/games/${encodeURIComponent(
                    myClass
                  )}/term?year=${acadYear}&term=${term}`}
                >
                  เข้าหน้าบันทึกเทอมนี้
                </Link>

                {/* ถ้าต้องการสรุปเทอม */}
                <Link
                  className="btn small"
                  to={`/games/${encodeURIComponent(
                    myClass
                  )}/term/summary?year=${acadYear}&term=${term}`}
                >
                  ดูสรุปเทอม
                </Link>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
