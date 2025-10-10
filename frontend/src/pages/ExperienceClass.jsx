// src/pages/ExperienceClass.jsx
import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { FiLogOut, FiSearch, FiSave, FiBookOpen } from "react-icons/fi";
import api from "../services/api";
import "./TeacherDashboard.css";
import SidebarTeacher from "../components/SidebarTeacher";

export default function ExperienceClass() {
  const { className } = useParams();
  const navigate = useNavigate();

  // ปี/เทอมเริ่มต้นตามปฏิทินเรียน
  const getDefaultAcademic = () => {
    const d = new Date();
    const m = d.getMonth() + 1;
    const y = d.getFullYear();
    if (m >= 5 && m <= 10) return { year: y, term: 1 };
    if (m === 4) return { year: y - 1, term: 2 };
    return { year: m >= 11 ? y : y - 1, term: 2 };
  };
  const def = getDefaultAcademic();

  // --- States ---
  const [academicYear, setAcademicYear] = useState(def.year);
  const [term, setTerm] = useState(def.term);
  const [students, setStudents] = useState([]);
  const [rows, setRows] = useState([]);
  const [q, setQ] = useState("");
  const [savingId, setSavingId] = useState(null);
  const [savingAll, setSavingAll] = useState(false);
  const [loading, setLoading] = useState(false);

  // 👇 เพิ่มตัวนี้เพื่อแก้ error และใช้แสดงผล/สลับโหมด
  const [wholeYearMode, setWholeYearMode] = useState(false);
  const displayAcadYearTH = useMemo(() => academicYear + 543, [academicYear]);

  const gradeOptions = (
    <>
      <option value="">-</option>
      <option value="A">ดีมาก</option>
      <option value="B">ดี</option>
      <option value="C">พอใช้</option>
    </>
  );

  // โหลดรายชื่อนักเรียน + บันทึกเดิม
  const fetchAll = async (year = academicYear, t = term) => {
    setLoading(true);
    try {
      const [sres, rres] = await Promise.all([
        api.get("/students", { params: { class: className } }),
        // ถ้า wholeYearMode เป็น true และ backend รองรับ year-only:
        // api.get("/experience", { params: { year, class: className } }),
        api.get("/experience", { params: { year, term: t, class: className } }),
      ]);

      const roster = Array.isArray(sres.data) ? sres.data.slice() : [];
      roster.sort((a, b) => (a.number ?? 0) - (b.number ?? 0));
      setStudents(roster);

      const recs = Array.isArray(rres.data?.records) ? rres.data.records : [];
      const byId = new Map();
      recs.forEach((r) => byId.set(Number(r.student_id), r));

      const merged = roster.map((s) => {
        const got = byId.get(Number(s.id)) || {};
        return {
          student_id: Number(s.id),
          number: s.number,
          fullname: s.fullname,
          talk_opinion: got.talk_opinion || "",
          answering: got.answering || "",
          express: got.express || "",
          summary: got.summary || "",
        };
      });

      setRows(merged);
    } catch (e) {
      console.warn("โหลดข้อมูลกิจกรรมเสริมประสบการณ์ล้มเหลว", e);
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAll(); }, [className]);

  const filtered = useMemo(() => {
    if (!q.trim()) return rows;
    const k = q.toLowerCase();
    return rows.filter(
      (r) =>
        String(r.fullname ?? "").toLowerCase().includes(k) ||
        String(r.number ?? "").toLowerCase().includes(k)
    );
  }, [q, rows]);

  const onChangeYear = (val) => {
    const y = Number(val || def.year);
    setAcademicYear(y);
    fetchAll(y, term);
  };
  const onChangeTerm = (val) => {
    const t = Number(val || 1);
    setTerm(t);
    fetchAll(academicYear, t);
  };

  const onChangeCell = (sid, field, value) => {
    setRows((prev) =>
      prev.map((r) => (r.student_id === sid ? { ...r, [field]: value } : r))
    );
  };

  const saveRow = async (row) => {
    try {
      setSavingId(row.student_id);
      await api.post("/experience", {
        year: academicYear,
        term,
        student_id: row.student_id,
        talk_opinion: row.talk_opinion || null,
        answering: row.answering || null,
        express: row.express || null,
        summary: row.summary || null,
        class: className,
      });
      alert(`บันทึกของ ${row.fullname} สำเร็จ`);
    } catch (e) {
      console.error("POST /experience failed", e?.response?.data || e);
      alert(e?.response?.data?.message || "บันทึกไม่สำเร็จ");
    } finally {
      setSavingId(null);
    }
  };

  const saveAll = async () => {
    try {
      setSavingAll(true);
      for (const r of rows) {
        await api.post("/experience", {
          year: academicYear,
          term,
          student_id: r.student_id,
          talk_opinion: r.talk_opinion || null,
          answering: r.answering || null,
          express: r.express || null,
          summary: r.summary || null,
          class: className,
        });
      }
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
      <SidebarTeacher />

      <main className="td-main">
        <div className="topbar">
          <span className="badge">Teacher</span>
          <div className="top-actions">
            <button className="btn logout" onClick={logout}><FiLogOut /> ออกจากระบบ</button>
          </div>
        </div>

        <div className="section-head">
          <div>
            <h2>บันทึกพฤติกรรม {wholeYearMode ? "(ทั้งปี)" : "(รายภาคเรียน)"} — {className}</h2>
            <p className="muted">
              ปีการศึกษา: <span className="badge-soft">{displayAcadYearTH}</span>
              {wholeYearMode ? "" : <> · เทอม: <span className="badge-soft">{term}</span></>}
              · นักเรียน {students.length} คน
            </p>
          </div>

          <div className="tools" style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>

            <button
              className="btn"
              onClick={() =>
                navigate(
                  `/report/experience/${encodeURIComponent(className)}?year=${academicYear}&term=${term}`
                )
              }
              title="เปิดหน้าแบบฟอร์มรายงานเพื่อพิมพ์/Export"
            >
              <FiBookOpen /> พิมพ์แบบบันทึก (PDF)
            </button>

            {!wholeYearMode && (
              <div className="date-wrap">
                <label>เทอม</label>
                <select value={term} onChange={(e) => onChangeTerm(e.target.value)}>
                  <option value={1}>1</option>
                  <option value={2}>2</option>
                </select>
              </div>
            )}

            {/* <button className="btn" onClick={()=>setWholeYearMode(v => !v)}>
              {wholeYearMode ? "โหมดรายภาคเรียน" : "โหมดทั้งปี"}
            </button> */}

            <button className="btn primary" disabled={savingAll || loading} onClick={saveAll}>
              <FiSave /> {savingAll ? "กำลังบันทึก..." : "บันทึกทั้งชั้น"}
            </button>
          </div>
        </div>

        <div className="card">
          {loading ? (
            <div className="loading">กำลังโหลด...</div>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table className="table table-sm">
                <thead>
                  <tr>
                    <th style={{ whiteSpace: "nowrap" }}>เลขที่</th>
                    <th style={{ minWidth: 220 }}>ชื่อ - สกุล</th>
                    <th style={{ minWidth: 140 }}>การพูดแสดงความคิดเห็น</th>
                    <th style={{ minWidth: 140 }}>การตอบคำถาม</th>
                    <th style={{ minWidth: 140 }}>การแสดงออก</th>
                    <th style={{ minWidth: 200 }}>สรุป/หมายเหตุ</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.length ? filtered.map((r) => (
                    <tr key={r.student_id}>
                      <td>{r.number}</td>
                      <td>{r.fullname}</td>

                      <td>
                        <select
                          value={r.talk_opinion || ""}
                          onChange={(e) => onChangeCell(r.student_id, "talk_opinion", e.target.value)}
                        >
                          {gradeOptions}
                        </select>
                      </td>

                      <td>
                        <select
                          value={r.answering || ""}
                          onChange={(e) => onChangeCell(r.student_id, "answering", e.target.value)}
                        >
                          {gradeOptions}
                        </select>
                      </td>

                      <td>
                        <select
                          value={r.express || ""}
                          onChange={(e) => onChangeCell(r.student_id, "express", e.target.value)}
                        >
                          {gradeOptions}
                        </select>
                      </td>

                      <td>
                        <input
                          type="text"
                          value={r.summary || ""}
                          onChange={(e) => onChangeCell(r.student_id, "summary", e.target.value)}
                          placeholder="หมายเหตุ"
                          style={{ width: "100%" }}
                        />
                      </td>

                      <td>
                        <button
                          className="btn small"
                          disabled={savingId === r.student_id}
                          onClick={() => saveRow(r)}
                          title="บันทึกเฉพาะแถวนี้"
                        >
                          <FiSave /> {savingId === r.student_id ? "..." : "บันทึก"}
                        </button>
                      </td>
                    </tr>
                  )) : (
                    <tr>
                      <td colSpan={7} style={{ textAlign: "center", color: "#94a3b8" }}>
                        ไม่พบข้อมูล
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
