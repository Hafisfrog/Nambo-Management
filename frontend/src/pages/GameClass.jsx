// src/pages/GameClass.jsx
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { FiCalendar, FiLogOut, FiSave, FiSearch } from "react-icons/fi";
import api from "../services/api";
import "./TeacherDashboard.css";
import SidebarTeacher from "../components/SidebarTeacher";

// ตัวเลือกแบบ a/b/c
const OPTS = [
  { v: "a", label: "ดีมาก" },
  { v: "b", label: "ดี" },
  { v: "c", label: "พอใช้" },
];

// === Helpers: ปี/เทอมเริ่มต้น ===
const pad2 = (n) => String(n).padStart(2, "0");
const today = new Date();
const defaultAcadYear = () => today.getFullYear(); // ปรับได้ตามนโยบาย รร.
const termFromMonth = (m) => (m >= 5 && m <= 10 ? 1 : 2); // พ.ค.–ต.ค. = เทอม 1, อื่นๆ = เทอม 2

export default function GameClass() {
  const { className } = useParams();
  const navigate = useNavigate();
  const qs = new URLSearchParams(useLocation().search);

  // === ควบคุม “ปีการศึกษา/เทอม” ===
  const initYear = Number(qs.get("year")) || defaultAcadYear();
  const initTerm = Number(qs.get("term")) || termFromMonth(today.getMonth() + 1);

  const [acadYear, setAcadYear] = useState(initYear);
  const [term, setTerm] = useState(initTerm); // 1 | 2
  const termKey = `${acadYear}-T${term}`;

  // === ข้อมูลฟอร์ม ===
  const [students, setStudents] = useState([]);
  const [form, setForm] = useState({}); // { id: {understanding, correctness, waiting_tidy, notes} }
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState(null);
  const [savedMap, setSavedMap] = useState({});
  const reqId = useRef(0);

  const filtered = useMemo(() => {
    const k = q.trim().toLowerCase();
    if (!k) return students;
    return students.filter(
      (s) =>
        String(s.fullname ?? "").toLowerCase().includes(k) ||
        String(s.number ?? "").toLowerCase().includes(k)
    );
  }, [q, students]);

  // === Cache ต่อเทอม ===
  const cacheKey = (tk = termKey) => `game-term:${encodeURIComponent(className)}:${tk}`;
  const getCached = (tk = termKey) => {
    try {
      return JSON.parse(localStorage.getItem(cacheKey(tk)) || "null");
    } catch {
      return null;
    }
  };
  const setCached = (map, tk = termKey) => {
    try {
      localStorage.setItem(cacheKey(tk), JSON.stringify(map));
    } catch {}
  };

  // เริ่มฟอร์มว่างสำหรับ roster
  const makeBlankForm = (list = []) => {
    const m = {};
    list.forEach((s) => {
      m[s.id] = {
        understanding: "",
        correctness: "",
        waiting_tidy: "",
        notes: "",
      };
    });
    return m;
  };

  // === โหลดรายชื่อห้อง ===
  const fetchRoster = async () => {
    setLoading(true);
    try {
      const r = await api.get("/students", { params: { class: className } });
      const list = (r.data || [])
        .slice()
        .sort((a, b) => (a.number ?? 0) - (b.number ?? 0));
      setStudents(list);

      // preload จาก cache ของเทอมปัจจุบัน
      const cached = getCached() || {};
      const blank = makeBlankForm(list);
      const merged = { ...blank };
      list.forEach((s) => {
        const c = cached[s.id] || {};
        merged[s.id] = {
          understanding: c.understanding ?? "",
          correctness: c.correctness ?? "",
          waiting_tidy: c.waiting_tidy ?? "",
          notes: c.notes ?? "",
        };
      });
      setForm(merged);
      setSavedMap({});
    } finally {
      setLoading(false);
    }
  };

  // === โหลดข้อมูล “รายเทอม” จาก backend ===
  const fetchTerm = async (year, t, token = ++reqId.current) => {
    if (!students.length) return;

    // แสดง cache ก่อน
    const cached = getCached(`${year}-T${t}`);
    if (cached) {
      const blank = makeBlankForm(students);
      const merged = { ...blank };
      students.forEach((s) => {
        const c = cached[s.id] || {};
        merged[s.id] = {
          understanding: c.understanding ?? "",
          correctness: c.correctness ?? "",
          waiting_tidy: c.waiting_tidy ?? "",
          notes: c.notes ?? "",
        };
      });
      setForm(merged);
    }

    try {
      // ⛳️ ให้ backend รองรับ endpoint นี้
      const res = await api.get("/games/term", {
        params: { class: className, year, term: t },
      });
      if (token !== reqId.current) return;

      const recs = Array.isArray(res.data?.records) ? res.data.records : [];
      const map = {};
      recs.forEach((r) => {
        const sid = Number(r.student_id);
        map[sid] = {
          understanding: r.understanding ?? "",
          correctness: r.correctness ?? "",
          waiting_tidy: r.waiting_tidy ?? "",
          notes: r.notes ?? "",
        };
      });

      setForm((prev) => {
        const merged = { ...prev };
        students.forEach((s) => {
          merged[s.id] = { ...(merged[s.id] || {}), ...(map[s.id] || {}) };
        });
        setCached(merged, `${year}-T${t}`);
        return merged;
      });
    } catch {
      // ใช้ค่าใน cache ต่อไป
    }
  };

  useEffect(() => {
    fetchRoster();
  }, [className]);

  useEffect(() => {
    if (students.length) fetchTerm(acadYear, term);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [students.length, acadYear, term]);

  // === Handlers: ปี/เทอม ===
  const onChangeYear = (val) => {
    const y = Number(val || defaultAcadYear());
    setAcadYear(y);
    setSavedMap({});
    const cached = getCached(`${y}-T${term}`);
    if (cached) {
      const blank = makeBlankForm(students);
      const merged = { ...blank };
      students.forEach((s) => {
        const c = cached[s.id] || {};
        merged[s.id] = {
          understanding: c.understanding ?? "",
          correctness: c.correctness ?? "",
          waiting_tidy: c.waiting_tidy ?? "",
          notes: c.notes ?? "",
        };
      });
      setForm(merged);
    }
    fetchTerm(y, term, ++reqId.current);
  };

  const onChangeTerm = (v) => {
    const t = Number(v) === 2 ? 2 : 1;
    setTerm(t);
    setSavedMap({});
    const cached = getCached(`${acadYear}-T${t}`);
    if (cached) {
      const blank = makeBlankForm(students);
      const merged = { ...blank };
      students.forEach((s) => {
        const c = cached[s.id] || {};
        merged[s.id] = {
          understanding: c.understanding ?? "",
          correctness: c.correctness ?? "",
          waiting_tidy: c.waiting_tidy ?? "",
          notes: c.notes ?? "",
        };
      });
      setForm(merged);
    }
    fetchTerm(acadYear, t, ++reqId.current);
  };

  // === ปรับค่าในฟอร์ม ===
  const setVal = (sid, key, value) => {
    setForm((prev) => {
      const next = {
        ...prev,
        [sid]: { ...(prev[sid] || {}), [key]: value },
      };
      setCached(next); // cache ตาม termKey ปัจจุบัน
      return next;
    });
  };

  // === payload และการบันทึก ===
  const buildPayload = (sid) => {
    const r = form[sid] || {};
    return {
      year: acadYear,
      term, // 1/2
      class: className,
      student_id: sid,
      // ส่ง null เมื่อว่าง, ส่ง 'a'|'b'|'c' เมื่อเลือก
      understanding: r.understanding || null,
      correctness: r.correctness || null,
      waiting_tidy: r.waiting_tidy || null,
      notes: r.notes || null,
    };
  };

  const saveOne = async (sid) => {
    try {
      setSavingId(sid);
      await api.post("/games/term", buildPayload(sid));
      setSavedMap((p) => ({ ...p, [sid]: Date.now() }));
      setCached(form);
    } catch (e) {
      alert(e?.response?.data?.message || "บันทึกไม่สำเร็จ");
    } finally {
      setSavingId(null);
    }
  };

  const saveAll = async () => {
    const items = students.map((s) => ({
      student_id: s.id,
      understanding: form[s.id]?.understanding || null,
      correctness: form[s.id]?.correctness || null,
      waiting_tidy: form[s.id]?.waiting_tidy || null,
      notes: form[s.id]?.notes || null,
    }));
    try {
      await api.post("/games/term/bulk", {
        year: acadYear,
        term,
        class: className,
        items,
      });
      alert("บันทึกทั้งชั้นสำเร็จ");
      setCached(form);
    } catch (e) {
      alert(e?.response?.data?.message || "บันทึกทั้งหมดไม่สำเร็จ");
    }
  };

  const logout = () => {
    localStorage.clear();
    navigate("/");
  };

  return (
    <div className="td-layout">

    <SidebarTeacher />

      <style>{`
        .gm-select, .gm-notes {
          width: 100%;
          height: 34px;
          border: 1px solid #e5e7eb;
          border-radius: 8px;
          padding: 6px 10px;
          font-size: 14px;
          outline: none;
          background: #fff;
        }
        .table-wrap { overflow: auto; }
        @media (min-width: 1280px){
          .table thead th { position: sticky; top: 0; background:#f8fafc; z-index:1; }
        }
      `}</style>

      <main className="td-main">
        <div className="topbar">
          <span className="badge">Teacher</span>
          <div className="top-actions">
            <button className="btn logout" onClick={logout}><FiLogOut/> ออกจากระบบ</button>
          </div>
        </div>

        <div className="section-head">
          <div>
            <h2>กิจกรรมเกมการศึกษา — {className}</h2>
            <p className="muted">เทอม {term} · ปีการศึกษา {acadYear} · นักเรียน {students.length} คน</p>
          </div>
          <div className="tools">

            <div className="date-wrap">
              <label><FiCalendar/> ปีการศึกษา</label>
              <input
                type="number"
                min="2000"
                max="2100"
                value={acadYear}
                onChange={(e)=>onChangeYear(e.target.value)}
                style={{ width: 120 }}
              />
            </div>

            <div className="date-wrap">
              <label>เทอม</label>
              <select className="gm-select" value={term} onChange={(e)=>onChangeTerm(e.target.value)} style={{ width: 120 }}>
                <option value={1}>เทอม 1</option>
                <option value={2}>เทอม 2</option>
              </select>
            </div>

            <button className="btn primary small" onClick={saveAll} disabled={loading || savingId !== null}>
              <FiSave/> บันทึกทั้งหมด
            </button>

            {/* ลิงก์ไปสรุปรายเดือนแบบประมาณการ (เดือนกลางเทอม) ถ้าต้องการ */}
            <Link className="btn small" to={`/games/${encodeURIComponent(className)}/monthly?month=${acadYear}-${pad2(term === 1 ? 8 : 1)}`} title="ดูสรุปเดือน">
              ดูสรุปเดือน
            </Link>
          </div>
        </div>

        <div className="table-wrap">
          {loading ? <div className="loading">กำลังโหลด...</div> : (
            <table className="table">
              <thead>
                <tr>
                  <th style={{width:80}}>เลขที่</th>
                  <th>ชื่อ - สกุล</th>
                  <th style={{width:220}}>ความเข้าใจในการเล่นเกม</th>
                  <th style={{width:220}}>ความถูกต้องในการเล่นเกม</th>
                  <th style={{width:220}}>การรอคอยและเก็บของเข้าที่</th>
                  <th style={{width:240}}>หมายเหตุ</th>
                  <th style={{width:140, textAlign:"right"}}>บันทึก</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length ? filtered.map(s=>{
                  const r = form[s.id] || {};
                  const justSaved = savedMap[s.id] && (Date.now()-savedMap[s.id] < 5000);
                  return (
                    <tr key={s.id}>
                      <td>{s.number}</td>
                      <td>{s.fullname}</td>

                      {['understanding','correctness','waiting_tidy'].map(k=>(
                        <td key={k}>
                          <select
                            className="gm-select"
                            value={r[k] || ""}                // คุมไม่ให้เป็น NaN/undefined
                            onChange={e=>setVal(s.id, k, e.target.value)}
                          >
                            <option value="">—</option>
                            {OPTS.map(o=> <option key={o.v} value={o.v}>{o.label}</option>)}
                          </select>
                        </td>
                      ))}

                      <td>
                        <input
                          className="gm-notes"
                          value={r.notes || ""}
                          onChange={e=>setVal(s.id,'notes',e.target.value)}
                          placeholder="บันทึกเพิ่มเติม"
                        />
                      </td>

                      <td style={{textAlign:"right"}}>
                        <button className="btn small primary" onClick={()=>saveOne(s.id)} disabled={savingId===s.id}>
                          {savingId===s.id ? "กำลังบันทึก..." : "บันทึก"}
                        </button>
                        {justSaved && <span style={{marginLeft:8,color:"#16a34a",fontSize:12}}>✓ บันทึกแล้ว</span>}
                      </td>
                    </tr>
                  );
                }) : (
                  <tr><td colSpan={7} style={{ textAlign:"center", color:"#94a3b8" }}>ไม่พบข้อมูล</td></tr>
                )}
              </tbody>
            </table>
          )}
        </div>
      </main>
    </div>
  );
}
