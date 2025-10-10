// src/pages/OutdoorHome.jsx
import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FiUsers, FiLogOut } from "react-icons/fi";
import api from "../services/api";
import "./TeacherDashboard.css";
import SidebarTeacher from "../components/SidebarTeacher";

/* helper: normalize class from localStorage ให้เป็น “บริบาล 1/2/3” */
const normalizeClass = (raw) => {
  const s = String(raw || "").toLowerCase().replace(/\s+/g, " ").trim();
  if (!s) return "";
  if (s === "1" || /บริบาล\s*1/.test(s)) return "บริบาล 1";
  if (s === "2" || /บริบาล\s*2/.test(s)) return "บริบาล 2";
  if (s === "3" || /บริบาล\s*3/.test(s)) return "บริบาล 3";
  return "";
};

// ปีการศึกษาเริ่มกลางปี (ปรับตามโรงเรียนได้)
const defaultAcadYear = () => {
  const d = new Date();
  return d.getFullYear();
};
const termFromMonth = (m) => (m >= 5 && m <= 10 ? 1 : 2); // พ.ค.–ต.ค. = เทอม 1, อื่น ๆ = เทอม 2

export default function OutdoorHome() {
  const navigate = useNavigate();

  // ✔ ชั้นของครู (กำหนดโดยแอดมิน แล้ว FE เก็บไว้ใน localStorage)
  const myClass = normalizeClass(localStorage.getItem("class_level"));

  // ====== เปลี่ยนเป็นโหมด “เทอม”
  const now = new Date();
  const [acadYear, setAcadYear] = useState(defaultAcadYear());
  const [term, setTerm] = useState(termFromMonth(now.getMonth() + 1)); // 1|2
  const termKey = `${acadYear}-T${term}`;

  const [studentCount, setStudentCount] = useState(0);
  const [recordedInTerm, setRecordedInTerm] = useState(0); // จำนวนที่บันทึกแล้วในเทอมนี้
  const [loading, setLoading] = useState(false);

  const logout = () => {
    localStorage.clear();
    navigate("/");
  };

  // โหลดจำนวนนักเรียนเฉพาะ “ชั้นของฉัน”
  const fetchStudentCount = async () => {
    if (!myClass) return;
    try {
      const res = await api.get("/students", {
        params: { status: "active", class: myClass },
      });
      const list = Array.isArray(res.data) ? res.data : [];
      setStudentCount(list.length);
    } catch (e) {
      console.warn("outdoor: fetch students failed", e);
      setStudentCount(0);
    }
  };

  // โหลดจำนวน “บันทึกแล้วในเทอมนี้”
  // NOTE: คาดหวังให้ backend มี GET /outdoor/term?class=...&year=...&term=...
  // และคืน { records: [...] } (อย่างน้อยหนึ่งฟิลด์บอกว่ามีข้อมูลในเทอมนั้น)
  const fetchTermRecorded = async () => {
    if (!myClass) return;
    try {
      const r = await api.get("/outdoor/term", {
        params: { class: myClass, year: acadYear, term },
      });
      const recs = Array.isArray(r.data?.records) ? r.data.records : [];
      // นับแบบกว้าง ๆ: มี record แปลว่าบันทึกแล้ว
      setRecordedInTerm(recs.length);
    } catch (e) {
      // ถ้า backend ยังไม่พร้อม/404/422 ไม่ต้องพังหน้า
      console.warn("outdoor: fetch term records failed", e);
      setRecordedInTerm(0);
    }
  };

  const refresh = async () => {
    if (!myClass) return;
    setLoading(true);
    try {
      await Promise.all([fetchStudentCount(), fetchTermRecorded()]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [myClass, termKey]);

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
            <h2>กิจกรรมกลางแจ้ง — ชั้นของฉัน</h2>
            <p className="muted">
              ปีการศึกษา: {acadYear} · เทอม: {term}
            </p>
          </div>
          <div className="tools" style={{ gap: 8 }}>
            <div className="date-wrap">
              <label>ปีการศึกษา</label>
              <input
                type="number"
                min="2000"
                max="2100"
                value={acadYear}
                onChange={(e) => setAcadYear(Number(e.target.value || defaultAcadYear()))}
                style={{ width: 120 }}
              />
            </div>
            <div className="date-wrap">
              <label>เทอม</label>
              <select
                value={term}
                onChange={(e) => setTerm(Number(e.target.value) === 2 ? 2 : 1)}
                className="btn"
                style={{ width: 120, height: 34 }}
              >
                <option value={1}>เทอม 1</option>
                <option value={2}>เทอม 2</option>
              </select>
            </div>
            <button className="btn small" onClick={refresh} disabled={loading}>
              รีเฟรช
            </button>
          </div>
        </div>

        {!myClass ? (
          <div className="card">
            <div className="card-title">ยังไม่ได้กำหนดชั้นให้ครู</div>
            <div className="muted" style={{ marginTop: 6 }}>
              ให้ผู้ดูแลระบบกำหนด <b>class_level</b> ให้บัญชีครู (เช่น “บริบาล 1”) จากหน้า
              Admin แล้วรีเฟรชหน้านี้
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
              <div className="card-title">{myClass}</div>
              <div className="muted" style={{ marginTop: 6 }}>
                นักเรียน {studentCount} คน · บันทึกแล้วในเทอมนี้ {recordedInTerm} รายการ
              </div>
              <div style={{ marginTop: 12, display: "flex", gap: 8, flexWrap: "wrap" }}>
                {/* ไปหน้าบันทึก “ตามเทอม” */}
                <Link
                  className="btn small primary"
                  to={`/outdoor/${encodeURIComponent(myClass)}/term?year=${acadYear}&term=${term}`}
                >
                  เข้าหน้าบันทึกเทอมนี้
                </Link>

                {/* ไปหน้าสรุป “ตามเทอม” */}
                <Link
                  className="btn small"
                  to={`/outdoor/${encodeURIComponent(myClass)}/term-summary?year=${acadYear}&term=${term}`}
                >
                  สรุปเทอมนี้
                </Link>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
