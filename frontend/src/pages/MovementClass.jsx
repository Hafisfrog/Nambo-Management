// src/pages/MovementClass.jsx
import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { FiSearch, FiSave, FiLogOut } from "react-icons/fi";
import api from "../services/api";
import "./TeacherDashboard.css";
import SidebarTeacher from "../components/SidebarTeacher";

const GRADE = [
  { v: "A", label: "ดีมาก" },
  { v: "B", label: "ดี" },
  { v: "C", label: "พอใช้" },
];

// เทอมปฏิทินไทย: เทอม1 = พ.ค.–ต.ค. / เทอม2 = พ.ย.–มี.ค. (เม.ย.นับเทอม2ของปีก่อน)
function getDefaultAcademic() {
  const d = new Date();
  const m = d.getMonth() + 1;
  const y = d.getFullYear();
  if (m >= 5 && m <= 10) return { year: y, term: 1 };
  if (m === 4) return { year: y - 1, term: 2 };
  return { year: m >= 11 ? y : y - 1, term: 2 };
}

export default function MovementClass() {
  const { className } = useParams();
  const navigate = useNavigate();

  const def = getDefaultAcademic();
  const [academicYear, setAcademicYear] = useState(def.year);
  const [term, setTerm] = useState(def.term);

  const [rows, setRows] = useState([]);   // [{student_id, number, fullname, body_movement, gesture_follow, fun_expression, summary}]
  const [q, setQ] = useState("");
  const [savingId, setSavingId] = useState(null);
  const [savingAll, setSavingAll] = useState(false);
  const [loading, setLoading] = useState(false);

  const filtered = useMemo(() => {
    if (!q.trim()) return rows;
    const k = q.toLowerCase();
    return rows.filter(r =>
      String(r.number ?? "").includes(k) ||
      String(r.fullname ?? "").toLowerCase().includes(k)
    );
  }, [q, rows]);

  const fetchTerm = async (year = academicYear, t = term) => {
    try {
      setLoading(true);
      const res = await api.get("/movement", { params: { year, term: t, class: className } });
      const list = Array.isArray(res.data?.records) ? res.data.records : [];
      list.sort((a, b) => (a.number ?? 0) - (b.number ?? 0)); // เรียงเลขที่
      setRows(list);
    } catch (e) {
      console.warn(e);
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchTerm(); }, [className]); // eslint-disable-line

  const onChangeCell = (sid, key, value) => {
    setRows(prev => prev.map(r => r.student_id === sid ? { ...r, [key]: value || null } : r));
  };

  // บันทึก "รายคน"
  const saveRow = async (row) => {
    try {
      setSavingId(row.student_id);
      await api.post("/movement", {
        year: Number(academicYear),
        term: Number(term),
        student_id: row.student_id,
        body_movement: row.body_movement || null,
        gesture_follow: row.gesture_follow || null,
        fun_expression: row.fun_expression || null,
        summary: row.summary || null,
      });
      alert(`บันทึก: เลขที่ ${row.number} สำเร็จ`);
    } catch (e) {
      console.error(e);
      alert(e?.response?.data?.message || "บันทึกไม่สำเร็จ");
    } finally {
      setSavingId(null);
    }
  };

  // บันทึก "ทั้งชั้น"
  const saveAll = async () => {
    try {
      setSavingAll(true);
      const items = rows.map(r => ({
        student_id: r.student_id,
        body_movement: r.body_movement || null,
        gesture_follow: r.gesture_follow || null,
        fun_expression: r.fun_expression || null,
        summary: r.summary || null,
      }));
      await api.post("/movement/bulk", {
        year: Number(academicYear),
        term: Number(term),
        items,
      });
      alert("บันทึกทั้งชั้นสำเร็จ");
    } catch (e) {
      console.error(e);
      alert(e?.response?.data?.message || "บันทึกไม่สำเร็จ");
    } finally {
      setSavingAll(false);
    }
  };

  const logout = () => { localStorage.clear(); navigate("/"); };

  return (
    <div className="td-layout">
      {/* Sidebar */}
      <SidebarTeacher />

      <main className="td-main">
        <div className="topbar">
          <span className="badge">Teacher</span>
          <div className="top-actions">
            <button className="btn logout" onClick={logout}><FiLogOut/> ออกจากระบบ</button>
          </div>
        </div>

        <div className="section-head">
          <div>
            <h2>เคลื่อนไหวและจังหวะ — {className}</h2>
            <p className="muted">ปีการศึกษา: {academicYear} · เทอม: {term} · นักเรียน {rows.length} คน</p>
          </div>
          <div className="tools tools-inline">
            

            <div className="date-wrap">
              <label>เทอม</label>
              <select
                value={term}
                onChange={(e)=>{ const t = Number(e.target.value || 1); setTerm(t); fetchTerm(academicYear, t); }}
              >
                <option value={1}>เทอม 1</option>
                <option value={2}>เทอม 2</option>
              </select>
            </div>

            <button className="btn small" onClick={()=>fetchTerm()}>รีเฟรช</button>
            <button className="btn primary small" onClick={saveAll} disabled={savingAll}>
              <FiSave/> {savingAll ? "กำลังบันทึก..." : "บันทึกทั้งชั้น"}
            </button>
          </div>
        </div>

        <div className="table-wrap">
          {loading ? (
            <div className="loading">กำลังโหลด...</div>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th style={{width:80}}>เลขที่</th>
                  <th>ชื่อ - สกุล</th>
                  <th>เคลื่อนไหวส่วนต่างๆ ของร่างกาย</th>
                  <th>ทำท่าทางตามคำสั่งข้อตกลง</th>
                  <th>กล้าแสดงออกอย่างสนุกสนาน</th>
                  <th style={{width:120}}>บันทึก</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length ? filtered.map(row => (
                  <tr key={row.student_id}>
                    <td>{row.number}</td>
                    <td>{row.fullname}</td>
                    <td>
                      <select
                        value={row.body_movement || ""}
                        onChange={e=>onChangeCell(row.student_id,'body_movement', e.target.value)}
                      >
                        <option value="">—</option>
                        {GRADE.map(g => <option key={g.v} value={g.v}>{g.label}</option>)}
                      </select>
                    </td>
                    <td>
                      <select
                        value={row.gesture_follow || ""}
                        onChange={e=>onChangeCell(row.student_id,'gesture_follow', e.target.value)}
                      >
                        <option value="">—</option>
                        {GRADE.map(g => <option key={g.v} value={g.v}>{g.label}</option>)}
                      </select>
                    </td>
                    <td>
                      <select
                        value={row.fun_expression || ""}
                        onChange={e=>onChangeCell(row.student_id,'fun_expression', e.target.value)}
                      >
                        <option value="">—</option>
                        {GRADE.map(g => <option key={g.v} value={g.v}>{g.label}</option>)}
                      </select>
                    </td>
                    <td>
                      <button
                        className="btn small primary"
                        onClick={()=>saveRow(row)}
                        disabled={savingId === row.student_id}
                      >
                        <FiSave/> {savingId === row.student_id ? "กำลังบันทึก..." : "บันทึก"}
                      </button>
                    </td>
                  </tr>
                )) : (
                  <tr><td colSpan={6} style={{textAlign:"center",color:"#94a3b8"}}>ไม่พบข้อมูล</td></tr>
                )}
              </tbody>
            </table>
          )}
        </div>
      </main>
    </div>
  );
}
