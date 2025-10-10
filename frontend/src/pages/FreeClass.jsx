// src/pages/FreeClass.jsx
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { FiCalendar, FiSearch, FiSave, FiLogOut } from "react-icons/fi";
import api from "../services/api";
import "./TeacherDashboard.css";
import SidebarTeacher from "../components/SidebarTeacher";

// ใช้สเกลแบบตัวอักษร
const OPTIONS = [
  { v: "a", label: "ดีมาก" },
  { v: "b", label: "ดี" },
  { v: "c", label: "พอใช้" },
];

// ===== Helpers: ปีการศึกษา/เทอม =====
const getToday = () => {
  const d = new Date();
  return { y: d.getFullYear(), m: d.getMonth() + 1 };
};
// ปรับตามนโยบาย รร. (เช่น ไทยเปิดเทอมช่วงกลางปี)
const defaultAcadYear = () => getToday().y;
const termFromMonth = (m) => (m >= 5 && m <= 10 ? 1 : 2); // พ.ค.-ต.ค. = 1, พ.ย.-เม.ย. = 2

export default function FreeClass() {
  const { className } = useParams();
  const navigate = useNavigate();
  const qs = new URLSearchParams(useLocation().search);

  // ใช้ year/term แทน date
  const initYear = Number(qs.get("year")) || defaultAcadYear();
  const initTerm = Number(qs.get("term")) || termFromMonth(getToday().m);

  const [acadYear, setAcadYear] = useState(initYear);
  const [term, setTerm] = useState(initTerm); // 1 | 2

  const termKey = `${acadYear}-T${term}`;

  const [students, setStudents] = useState([]);
  // form[id] = { adaptation, communication, attention_span, notes }
  const [form, setForm] = useState({});
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState(null);
  const [savedMap, setSavedMap] = useState({});
  const reqIdRef = useRef(0);

  const filtered = useMemo(() => {
    const k = q.trim().toLowerCase();
    if (!k) return students;
    return students.filter(
      (s) =>
        String(s.fullname ?? "").toLowerCase().includes(k) ||
        String(s.number ?? "").toLowerCase().includes(k)
    );
  }, [q, students]);

  // -------- cache per class + term --------
  const cacheKey = (tk = termKey) => `freeplay-term:${encodeURIComponent(className)}:${tk}`;
  const getCached = (tk = termKey) => {
    try { return JSON.parse(localStorage.getItem(cacheKey(tk)) || "null"); }
    catch { return null; }
  };
  const setCached = (map, tk = termKey) => {
    try { localStorage.setItem(cacheKey(tk), JSON.stringify(map)); } catch {}
  };

  const makeBlankForm = (list = []) => {
    const init = {};
    list.forEach((s) => {
      init[s.id] = { adaptation: "", communication: "", attention_span: "", notes: "" };
    });
    return init;
  };

  // โหลดรายชื่อชั้น
  const fetchRoster = async () => {
    setLoading(true);
    try {
      const res = await api.get("/students", { params: { class: className } });
      const list = (res.data || []).slice().sort((a, b) => (a.number ?? 0) - (b.number ?? 0));
      setStudents(list);

      // preload จาก cache ของเทอมปัจจุบัน
      const init = makeBlankForm(list);
      const cached = getCached() || {};
      const merged = { ...init };
      list.forEach((s) => {
        const c = cached[s.id] || {};
        merged[s.id] = {
          adaptation: c.adaptation ?? "",
          communication: c.communication ?? "",
          attention_span: c.attention_span ?? "",
          notes: c.notes ?? "",
        };
      });
      setForm(merged);
      setSavedMap({});
    } finally {
      setLoading(false);
    }
  };

  // โหลดข้อมูล “รายเทอม”
  const fetchTerm = async (year, t, token = ++reqIdRef.current) => {
    if (!students.length) return;

    // โชว์ cache ของ term ก่อน (ทันใจ)
    const cached = getCached(`${year}-T${t}`);
    if (cached) {
      const init = makeBlankForm(students);
      const merged = { ...init };
      students.forEach((s) => {
        const c = cached[s.id] || {};
        merged[s.id] = {
          adaptation: c.adaptation ?? "",
          communication: c.communication ?? "",
          attention_span: c.attention_span ?? "",
          notes: c.notes ?? "",
        };
      });
      setForm(merged);
    }

    try {
      // ⛳️ backend ฝั่งคุณต้องมี route: GET /freeplay/term?class=...&year=YYYY&term=1|2
      const res = await api.get("/freeplay/term", {
        params: { class: className, year, term: t },
      });
      if (token !== reqIdRef.current) return;

      const rows = Array.isArray(res.data?.records) ? res.data.records : [];
      const map = {};
      rows.forEach((r) => {
        map[r.student_id] = {
          adaptation: r.adaptation ?? "",
          communication: r.communication ?? "",
          attention_span: r.attention_span ?? "",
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
      // ใช้ cache ต่อไป
    }
  };

  useEffect(() => { fetchRoster(); }, [className]);
  useEffect(() => {
    if (students.length) fetchTerm(acadYear, term);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [students.length, acadYear, term]);

  // เปลี่ยนปี/เทอม
  const onChangeYear = (val) => {
    const y = Number(val || defaultAcadYear());
    setAcadYear(y);
    setSavedMap({});

    const cached = getCached(`${y}-T${term}`);
    if (cached) {
      const init = makeBlankForm(students);
      const merged = { ...init };
      students.forEach((s) => {
        const c = cached[s.id] || {};
        merged[s.id] = {
          adaptation: c.adaptation ?? "",
          communication: c.communication ?? "",
          attention_span: c.attention_span ?? "",
          notes: c.notes ?? "",
        };
      });
      setForm(merged);
    }
    fetchTerm(y, term, ++reqIdRef.current);
  };

  const onChangeTerm = (v) => {
    const t = Number(v) === 2 ? 2 : 1;
    setTerm(t);
    setSavedMap({});

    const cached = getCached(`${acadYear}-T${t}`);
    if (cached) {
      const init = makeBlankForm(students);
      const merged = { ...init };
      students.forEach((s) => {
        const c = cached[s.id] || {};
        merged[s.id] = {
          adaptation: c.adaptation ?? "",
          communication: c.communication ?? "",
          attention_span: c.attention_span ?? "",
          notes: c.notes ?? "",
        };
      });
      setForm(merged);
    }
    fetchTerm(acadYear, t, ++reqIdRef.current);
  };

  const setVal = (sid, key, value) => {
    setForm((prev) => {
      const next = { ...prev, [sid]: { ...(prev[sid] || {}), [key]: value } };
      setCached(next); // cache ตาม termKey ปัจจุบัน
      return next;
    });
  };

  // บันทึกราย “คน” (รายเทอม)
  const saveOne = async (sid) => {
    try {
      setSavingId(sid);
      const r = form[sid] || {};
      // ⛳️ backend ต้องรับ a/b/c: POST /freeplay/term
      await api.post("/freeplay/term", {
        year: acadYear,
        term,
        class: className,
        student_id: sid,
        adaptation: r.adaptation || null,
        communication: r.communication || null,
        attention_span: r.attention_span || null,
        notes: r.notes || null,
      });
      setCached(form);
      setSavedMap((m) => ({ ...m, [sid]: Date.now() }));
    } catch (e) {
      alert(e?.response?.data?.message || "บันทึกไม่สำเร็จ");
    } finally {
      setSavingId(null);
    }
  };

  // บันทึกทั้งชั้น (รายเทอม)
  const saveAll = async () => {
    try {
      const items = students.map((s) => ({
        student_id: s.id,
        adaptation: form[s.id]?.adaptation || null,
        communication: form[s.id]?.communication || null,
        attention_span: form[s.id]?.attention_span || null,
        notes: form[s.id]?.notes || null,
      }));
      // ⛳️ backend: POST /freeplay/term/bulk
      await api.post("/freeplay/term/bulk", { year: acadYear, term, class: className, items });
      alert("บันทึกทั้งชั้นสำเร็จ");
      setCached(form);
    } catch (e) {
      alert(e?.response?.data?.message || "บันทึกทั้งหมดไม่สำเร็จ");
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
            <h2>กิจกรรมเสรี </h2>
            <p className="muted">เทอม: {term} · ปีการศึกษา: {acadYear} · นักเรียน {students.length} คน</p>
          </div>

          <div className="tools">

            <div className="date-wrap">
              <label><FiCalendar /> ปีการศึกษา</label>
              <input
                type="number"
                min="2000"
                max="2100"
                value={acadYear}
                onChange={(e) => onChangeYear(e.target.value)}
                style={{ width: 120 }}
              />
            </div>

            <div className="date-wrap">
              <label>เทอม</label>
              <select className="cr-select" value={term} onChange={(e) => onChangeTerm(e.target.value)} style={{ width: 120 }}>
                <option value={1}>เทอม 1</option>
                <option value={2}>เทอม 2</option>
              </select>
            </div>

            <button className="btn primary small" onClick={saveAll}>
              <FiSave /> บันทึกทั้งหมด
            </button>

            <Link
              className="btn small"
              to={`/freeplay/${encodeURIComponent(className)}/monthly?month=${acadYear}-${(term === 1 ? "06" : "12")}`}
              title="ดูสรุปแบบรายเดือน (เลือกเดือนอ้างอิง)"
            >
              ดูสรุปเดือน
            </Link>
          </div>
        </div>

        <div className="table-wrap">
          {loading ? (
            <div className="loading">กำลังโหลด...</div>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th style={{ width: 80 }}>เลขที่</th>
                  <th>ชื่อ - สกุล</th>
                  <th style={{ width: 220 }}>ปรับตัวในการเล่น</th>
                  <th style={{ width: 220 }}>การสื่อสารกับเพื่อน</th>
                  <th style={{ width: 220 }}>ระยะเวลาสนใจการเล่น</th>
                  <th style={{ width: 240 }}>หมายเหตุ</th>
                  <th style={{ width: 150, textAlign: "right" }}>บันทึก</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length ? filtered.map((s) => {
                  const r = form[s.id] || {};
                  const justSaved = savedMap[s.id] && (Date.now() - savedMap[s.id] < 5000);
                  return (
                    <tr key={s.id}>
                      <td>{s.number}</td>
                      <td>{s.fullname}</td>

                      {["adaptation","communication","attention_span"].map((key) => (
                        <td key={key}>
                          <select value={r[key] || ""} onChange={(e) => setVal(s.id, key, e.target.value)}>
                            <option value="">—</option>
                            {OPTIONS.map(o => <option key={o.v} value={o.v}>{o.label}</option>)}
                          </select>
                        </td>
                      ))}

                      <td>
                        <input
                          value={r.notes || ""}
                          onChange={(e) => setVal(s.id, "notes", e.target.value)}
                          placeholder="บันทึกเพิ่มเติม (ถ้ามี)"
                        />
                      </td>

                      <td style={{ textAlign: "right" }}>
                        <button
                          className="btn small primary"
                          onClick={() => saveOne(s.id)}
                          disabled={savingId === s.id}
                        >
                          {savingId === s.id ? "กำลังบันทึก..." : "บันทึก"}
                        </button>
                        {justSaved && <span style={{ marginLeft: 8, color: "#16a34a", fontSize: 12 }}>✓ บันทึกแล้ว</span>}
                      </td>
                    </tr>
                  );
                }) : (
                  <tr>
                    <td colSpan={7} style={{ textAlign: "center", color: "#94a3b8" }}>ไม่พบข้อมูล</td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </div>
      </main>
    </div>
  );
}
