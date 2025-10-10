// src/pages/OutdoorClass.jsx
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { FiCalendar, FiLogOut, FiSave, FiSearch } from "react-icons/fi";
import api from "../services/api";
import "./TeacherDashboard.css";
import SidebarTeacher from "../components/SidebarTeacher";

// ใช้ a/b/c แทนตัวเลข
const OPTS = [
  { v: "a", label: "ดีมาก" },
  { v: "b", label: "ดี" },
  { v: "c", label: "พอใช้" },
];

// ===== utilities (ปี/เทอม) =====
const pad2 = (n) => String(n).padStart(2, "0");
const getToday = () => {
  const d = new Date();
  return { y: d.getFullYear(), m: d.getMonth() + 1 };
};
// สมมุติเทอม: พ.ค.–ต.ค. = เทอม 1, พ.ย.–เม.ย. = เทอม 2 (ปรับได้)
const termFromMonth = (m) => (m >= 5 && m <= 10 ? 1 : 2);
const defaultAcadYear = () => {
  const { y } = getToday();
  return y; // ถ้าโรงเรียนใช้ปีการศึกษาเริ่มกลางปีและอยากชิฟท์ ปรับตรงนี้ได้
};

export default function OutdoorClass() {
  const { className } = useParams();
  const navigate = useNavigate();
  const qs = new URLSearchParams(useLocation().search);

  // ==== Term controls (แทน date) ====
  const initYear = Number(qs.get("year")) || defaultAcadYear();
  const initTerm = Number(qs.get("term")) || termFromMonth(getToday().m);
  const [acadYear, setAcadYear] = useState(initYear);
  const [term, setTerm] = useState(initTerm); // 1 | 2
  const termKey = `${acadYear}-T${term}`;

  // ==== roster/form ====
  const [students, setStudents] = useState([]);
  // form[id] = { rule_understanding, interest_play, motor_skill, notes }
  const [form, setForm] = useState({});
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

  // ===== cache ต่อเทอม =====
  const cacheKey = (tk = termKey) => `out-term:${encodeURIComponent(className)}:${tk}`;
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

  const makeBlankForm = (list = []) => {
    const init = {};
    list.forEach((s) => {
      init[s.id] = {
        rule_understanding: "",
        interest_play: "",
        motor_skill: "",
        notes: "",
      };
    });
    return init;
  };

  // ===== fetch roster =====
  const fetchRoster = async () => {
    setLoading(true);
    try {
      const res = await api.get("/students", { params: { class: className } });
      const list = (Array.isArray(res.data) ? res.data : [])
        .slice()
        .sort((a, b) => (a.number ?? 0) - (b.number ?? 0));
      setStudents(list);

      // preload cache term ปัจจุบัน
      const cached = getCached() || {};
      const init = makeBlankForm(list);
      const merged = { ...init };
      list.forEach((s) => {
        const c = cached[s.id] || {};
        merged[s.id] = {
          rule_understanding: c.rule_understanding ?? "",
          interest_play: c.interest_play ?? "",
          motor_skill: c.motor_skill ?? "",
          notes: c.notes ?? "",
        };
      });
      setForm(merged);
      setSavedMap({});
    } finally {
      setLoading(false);
    }
  };

  // ===== fetch ข้อมูลตามเทอม (GET /outdoor/term) =====
  const fetchTerm = async (year, t, token = ++reqId.current) => {
    if (!students.length) return;

    // โชว์ cache ก่อน
    const cached = getCached(`${year}-T${t}`);
    if (cached) {
      const init = makeBlankForm(students);
      const merged = { ...init };
      students.forEach((s) => {
        const c = cached[s.id] || {};
        merged[s.id] = {
          rule_understanding: c.rule_understanding ?? "",
          interest_play: c.interest_play ?? "",
          motor_skill: c.motor_skill ?? "",
          notes: c.notes ?? "",
        };
      });
      setForm(merged);
    }

    try {
      const res = await api.get("/outdoor/term", {
        params: { class: className, year, term: t },
      });
      if (token !== reqId.current) return;

      const recs = Array.isArray(res.data?.records) ? res.data.records : [];
      const map = {};
      recs.forEach((r) => {
        map[Number(r.student_id)] = {
          rule_understanding: r.rule_understanding ?? "",
          interest_play: r.interest_play ?? "",
          motor_skill: r.motor_skill ?? "",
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
      // ใช้ค่าจาก cache ต่อไป
    }
  };

  useEffect(() => {
    fetchRoster();
  }, [className]);

  useEffect(() => {
    if (students.length) fetchTerm(acadYear, term);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [students.length, acadYear, term]);

  // ===== handlers: year/term =====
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
          rule_understanding: c.rule_understanding ?? "",
          interest_play: c.interest_play ?? "",
          motor_skill: c.motor_skill ?? "",
          notes: c.notes ?? "",
        };
      });
      setForm(merged);
    }
    fetchTerm(y, term, ++reqId.current);
  };

  const onChangeTerm = (t) => {
    const tt = Number(t) === 2 ? 2 : 1;
    setTerm(tt);
    setSavedMap({});
    const cached = getCached(`${acadYear}-T${tt}`);
    if (cached) {
      const init = makeBlankForm(students);
      const merged = { ...init };
      students.forEach((s) => {
        const c = cached[s.id] || {};
        merged[s.id] = {
          rule_understanding: c.rule_understanding ?? "",
          interest_play: c.interest_play ?? "",
          motor_skill: c.motor_skill ?? "",
          notes: c.notes ?? "",
        };
      });
      setForm(merged);
    }
    fetchTerm(acadYear, tt, ++reqId.current);
  };

  // ===== set field =====
  const setVal = (sid, key, value) => {
    setForm((prev) => {
      const next = { ...prev, [sid]: { ...(prev[sid] || {}), [key]: value } };
      setCached(next);
      return next;
    });
  };

  // ===== save =====
  const buildPayload = (sid) => {
    const r = form[sid] || {};
    return {
      year: acadYear,
      term,
      class: className,
      student_id: sid,
      // ✅ a/b/c หรือ null
      rule_understanding: r.rule_understanding || null,
      interest_play: r.interest_play || null,
      motor_skill: r.motor_skill || null,
      notes: r.notes || null,
    };
  };

  const saveOne = async (sid) => {
    try {
      setSavingId(sid);
      await api.post("/outdoor/term", buildPayload(sid));
      setSavedMap((prev) => ({ ...prev, [sid]: Date.now() }));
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
      rule_understanding: form[s.id]?.rule_understanding || null,
      interest_play: form[s.id]?.interest_play || null,
      motor_skill: form[s.id]?.motor_skill || null,
      notes: form[s.id]?.notes || null,
    }));
    try {
      await api.post("/outdoor/term/bulk", {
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
            <h2>กิจกรรมกลางแจ้ง — {className}</h2>
            <p className="muted">
              เทอม: {term} · ปีการศึกษา: {acadYear} · นักเรียน {students.length} คน
            </p>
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
              <select
                value={term}
                onChange={(e) => onChangeTerm(e.target.value)}
                style={{ width: 120, height: 34, borderRadius: 8, border: "1px solid #e5e7eb" }}
              >
                <option value={1}>เทอม 1</option>
                <option value={2}>เทอม 2</option>
              </select>
            </div>

            <button className="btn primary small" onClick={saveAll} disabled={loading || savingId !== null}>
              <FiSave /> บันทึกทั้งหมด
            </button>

            {/* ถ้ามีหน้ารวมรายเดือน/รายเทอม แปะลิงก์เพิ่มได้ */}
            <Link
              className="btn small"
              to={`/outdoor/${encodeURIComponent(className)}/monthly?month=${acadYear}-${pad2(term === 1 ? 6 : 12)}`}
              title="ดูสรุปแบบรายเดือน (เลือกเดือนเริ่มเทอมประมาณการ)"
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
                  <th style={{ width: 220 }}>เข้าใจในกติกาและข้อตกลง</th>
                  <th style={{ width: 200 }}>ความสนใจในการเล่น</th>
                  <th style={{ width: 220 }}>กล้ามเนื้อเล็ก-ใหญ่ใช้งานคล่องแคล่ว</th>
                  <th style={{ width: 240 }}>หมายเหตุ</th>
                  <th style={{ width: 140, textAlign: "right" }}>บันทึก</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length ? (
                  filtered.map((s) => {
                    const r = form[s.id] || {};
                    const justSaved = savedMap[s.id] && Date.now() - savedMap[s.id] < 5000;
                    return (
                      <tr key={s.id}>
                        <td>{s.number}</td>
                        <td>{s.fullname}</td>

                        {["rule_understanding", "interest_play", "motor_skill"].map((k) => (
                          <td key={k}>
                            <select
                              value={r[k] || ""}
                              onChange={(e) => setVal(s.id, k, e.target.value)}
                              style={{ width: "100%", height: 34, borderRadius: 8, border: "1px solid #e5e7eb" }}
                            >
                              <option value="">—</option>
                              {OPTS.map((o) => (
                                <option key={o.v} value={o.v}>
                                  {o.label}
                                </option>
                              ))}
                            </select>
                          </td>
                        ))}

                        <td>
                          <input
                            value={r.notes || ""}
                            onChange={(e) => setVal(s.id, "notes", e.target.value)}
                            placeholder="บันทึกเพิ่มเติม"
                            style={{ width: "100%", height: 34, borderRadius: 8, border: "1px solid #e5e7eb", padding: "6px 10px" }}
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
                          {justSaved && (
                            <span style={{ marginLeft: 8, color: "#16a34a", fontSize: 12 }}>
                              ✓ บันทึกแล้ว
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={7} style={{ textAlign: "center", color: "#94a3b8" }}>
                      ไม่พบข้อมูล
                    </td>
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
