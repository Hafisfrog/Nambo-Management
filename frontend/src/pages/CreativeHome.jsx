// src/pages/CreativeHome.jsx
import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FiCalendar, FiUsers, FiLogOut, FiAperture } from "react-icons/fi";
import api from "../services/api";
import "./TeacherDashboard.css";
import SidebarTeacher from "../components/SidebarTeacher";

/* ---- helper: normalize class from localStorage ---- */
const normalizeClass = (raw) => {
  const s = String(raw || "").toLowerCase().replace(/\s+/g, " ").trim();
  if (!s) return "";
  if (s === "1" || /บริบาล\s*1/.test(s)) return "บริบาล 1";
  if (s === "2" || /บริบาล\s*2/.test(s)) return "บริบาล 2";
  if (s === "3" || /บริบาล\s*3/.test(s)) return "บริบาล 3";
  return "";
};

// เทอมจากเดือน (ปรับได้ตามโรงเรียน): พ.ค.–ต.ค. = เทอม 1, อื่น ๆ = เทอม 2
const termFromMonth = (m) => (m >= 5 && m <= 10 ? 1 : 2);

export default function CreativeHome() {
  const navigate = useNavigate();

  // ✔ ชั้นของครูจาก localStorage (ตั้งโดยแอดมิน)
  const myClass = normalizeClass(localStorage.getItem("class_level"));

  // วันที่ใช้ “คำนวณ” ปี/เทอม (ไม่ยิง API รายวันแล้ว)
  const [dateVal, setDateVal] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );

  // ตัวเลขเฉพาะห้องของฉัน
  const [students, setStudents] = useState(0);
  const [recordedInTerm, setRecordedInTerm] = useState(0); // มีบันทึกในเทอมนี้
  const [loading, setLoading] = useState(false);

  const logout = () => {
    localStorage.clear();
    navigate("/");
  };

  const fetchStats = async () => {
    if (!myClass) return;
    setLoading(true);
    try {
      // 1) นับนักเรียนห้องของฉัน (active)
      const sres = await api.get("/students", {
        params: { status: "active", class: myClass },
      });
      const list = Array.isArray(sres.data) ? sres.data : [];
      setStudents(list.length);

      // 2) ดึงสรุป "รายเทอม" จากวันเลือก
      const y = Number(dateVal.slice(0, 4));
      const m = Number(dateVal.slice(5, 7));
      const t = termFromMonth(m);

      const r = await api.get("/creative/term", {
        params: { class: myClass, year: y, term: t },
      });

      // records: [{ student_id, coordination, originality, expression, notes, ... }]
      const recs = Array.isArray(r.data?.records) ? r.data.records : [];
      const filled = recs.filter(
        (x) => x?.coordination || x?.originality || x?.expression || x?.notes
      ).length;
      setRecordedInTerm(filled);
    } catch (e) {
      // 404/422 ก็แสดง 0 ไว้ก่อน (ป้องกัน UX สะดุด)
      console.warn("creative term fetch failed", e);
      setStudents(0);
      setRecordedInTerm(0);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dateVal, myClass]);

  // ปี/เทอมจากวันที่ เพื่อทำลิงก์ไปหน้าบันทึก (รายเทอม)
  const yr = Number(dateVal.slice(0, 4));
  const mo = Number(dateVal.slice(5, 7));
  const tm = termFromMonth(mo);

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
            <h2>กิจกรรมสร้างสรรค์ — ชั้นของฉัน</h2>
            <p className="muted">
              วันที่อ้างอิง: {dateVal} · ปีการศึกษา: {yr} · เทอม: {tm}
            </p>
          </div>
          <div className="tools">
            <div className="date-wrap">
              <label>
                <FiCalendar /> เลือกวัน (ใช้คำนวณเทอม)
              </label>
              <input
                type="date"
                value={dateVal}
                onChange={(e) => setDateVal(e.target.value)}
              />
            </div>
            <button className="btn small" onClick={fetchStats} disabled={loading}>
              รีเฟรช
            </button>
          </div>
        </div>

        {!myClass ? (
          <div className="card">
            <div className="card-title">ยังไม่ได้กำหนดชั้นให้ครู</div>
            <div className="muted" style={{ marginTop: 6 }}>
              ให้ผู้ดูแลระบบกำหนด <b>class_level</b> (เช่น “บริบาล 1”) แล้วรีเฟรชหน้าอีกครั้ง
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
                นักเรียน {students} คน · <b>มีบันทึกในเทอมนี้</b> {recordedInTerm} คน
              </div>
              <div style={{ marginTop: 12 }}>
                <Link
                  className="btn small primary"
                  to={`/creative/${encodeURIComponent(myClass)}?year=${yr}&term=${tm}`}
                >
                  เข้าหน้าบันทึก (เทอม {tm}/{yr})
                </Link>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
