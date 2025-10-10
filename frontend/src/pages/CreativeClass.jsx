// src/pages/CreativeClass.jsx
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { FiAperture, FiCalendar, FiLogOut, FiSave, FiSearch } from "react-icons/fi";
import api from "../services/api";
import "./TeacherDashboard.css";
import SidebarTeacher from "../components/SidebarTeacher";

/** ใช้ a/b/c แทน 3/2/1 และรองรับข้อมูลเก่าจาก DB ที่อาจเป็น 1/2/3 */
const OPTIONS = [
  { v: "a", label: "ดีมาก" },
  { v: "b", label: "ดี" },
  { v: "c", label: "พอใช้" },
];

// ===== Utilities =====
const pad2 = (n) => String(n).padStart(2, "0");
const getToday = () => {
  const d = new Date();
  return { y: d.getFullYear(), m: d.getMonth() + 1, day: d.getDate() };
};
const defaultAcadYear = () => {
  const { y } = getToday();
  return y;
};
const termFromMonth = (m) => (m >= 5 && m <= 10 ? 1 : 2); // พ.ค.–ต.ค. = เทอม 1, พ.ย.–เม.ย. = เทอม 2

// แปลงค่าจาก DB เดิม (1/2/3) -> ค่าใหม่ (a/b/c)
const mapLegacy = (val) => {
  if (val === 3 || val === "3") return "a";
  if (val === 2 || val === "2") return "b";
  if (val === 1 || val === "1") return "c";
  // ถ้าเดิมก็เป็น a/b/c อยู่แล้วให้คงไว้, ถ้า null/undefined ให้ ""
  return val ?? "";
};

// ให้ค่า value ของ select เป็น string เสมอ
const asSelectValue = (v) => (v ? String(v) : "");

export default function CreativeClass() {
  const { className } = useParams();
  const navigate = useNavigate();
  const qs = new URLSearchParams(useLocation().search);

  // ====== Term Controls (ไม่มี date แล้ว) ======
  const initYear = Number(qs.get("year")) || defaultAcadYear();
  const initTerm = Number(qs.get("term")) || termFromMonth(getToday().m); // 1 | 2

  const [acadYear, setAcadYear] = useState(initYear);
  const [term, setTerm] = useState(initTerm); // 1 หรือ 2

  // ใช้ key เดียวเป็นตัวแทนของ "เทอม"
  const termKey = `${acadYear}-T${term}`;

  // ====== Roster & form ======
  const [students, setStudents] = useState([]); // roster
  const [form, setForm] = useState({}); // { [id]: { coordination, originality, expression, notes } }
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);
  const reqId = useRef(0);

  const [savingId, setSavingId] = useState(null); // id ของคนที่กำลังบันทึก
  const [savedMap, setSavedMap] = useState({}); // { [sid]: timestamp ล่าสุด }

  const filtered = useMemo(() => {
    const k = q.trim().toLowerCase();
    if (!k) return students;
    return students.filter(
      (s) =>
        String(s.fullname ?? "").toLowerCase().includes(k) ||
        String(s.number ?? "").toLowerCase().includes(k)
    );
  }, [q, students]);

  // ====== Cache (ตาม class + term) ======
  const cacheKey = (tk = termKey) => `cre-term:${encodeURIComponent(className)}:${tk}`;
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
      init[s.id] = { coordination: "", originality: "", expression: "", notes: "" };
    });
    return init;
  };

  // ====== Fetch roster ======
  const fetchRoster = async () => {
    setLoading(true);
    try {
      const res = await api.get("/students", { params: { class: className } });
      const list = (res.data || [])
        .slice()
        .sort((a, b) => (a.number ?? 0) - (b.number ?? 0));
      setStudents(list);

      // preload จาก cache ของเทอมปัจจุบัน
      const cached = getCached() || {};
      const init = makeBlankForm(list);
      const merged = { ...init };
      list.forEach((s) => {
        const c = cached[s.id] || {};
        merged[s.id] = {
          coordination: mapLegacy(c.coordination),
          originality: mapLegacy(c.originality),
          expression: mapLegacy(c.expression),
          notes: c.notes ?? "",
        };
      });
      setForm(merged);
      setSavedMap({});
    } finally {
      setLoading(false);
    }
  };

  // ====== Fetch per-term ======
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
          coordination: mapLegacy(c.coordination),
          originality: mapLegacy(c.originality),
          expression: mapLegacy(c.expression),
          notes: c.notes ?? "",
        };
      });
      setForm(merged);
    }

    try {
      // backend: GET /creative/term?class=...&year=...&term=...
      const res = await api.get("/creative/term", {
        params: { class: className, year, term: t },
      });
      if (token !== reqId.current) return;

      const recs = Array.isArray(res.data?.records) ? res.data.records : [];
      const map = {};
      recs.forEach((r) => {
        const sid = Number(r.student_id);
        map[sid] = {
          coordination: mapLegacy(r.coordination),
          originality: mapLegacy(r.originality),
          expression: mapLegacy(r.expression),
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

  // ====== Handlers ======
  const onChangeYear = (val) => {
    const y = Number(val || defaultAcadYear());
    setAcadYear(y);
    setSavedMap({});
    // โชว์ cache ของเทอมนี้ก่อน
    const cached = getCached(`${y}-T${term}`);
    if (cached) {
      const init = makeBlankForm(students);
      const merged = { ...init };
      students.forEach((s) => {
        const c = cached[s.id] || {};
        merged[s.id] = {
          coordination: mapLegacy(c.coordination),
          originality: mapLegacy(c.originality),
          expression: mapLegacy(c.expression),
          notes: c.notes ?? "",
        };
      });
      setForm(merged);
    }
    // แล้วโหลดจาก backend
    fetchTerm(y, term, ++reqId.current);
  };

  const onChangeTerm = (t) => {
    const tt = Number(t) === 2 ? 2 : 1;
    setTerm(tt);
    setSavedMap({});
    // โชว์ cache ของเทอมใหม่ก่อน
    const cached = getCached(`${acadYear}-T${tt}`);
    if (cached) {
      const init = makeBlankForm(students);
      const merged = { ...init };
      students.forEach((s) => {
        const c = cached[s.id] || {};
        merged[s.id] = {
          coordination: mapLegacy(c.coordination),
          originality: mapLegacy(c.originality),
          expression: mapLegacy(c.expression),
          notes: c.notes ?? "",
        };
      });
      setForm(merged);
    }
    // แล้วค่อยโหลดของจริง
    fetchTerm(acadYear, tt, ++reqId.current);
  };

  // set ใน state + cache ให้เป็น string เสมอ (กัน NaN/undefined)
  const setVal = (sid, key, value) => {
    const v = value ? String(value) : "";
    setForm((prev) => {
      const next = {
        ...prev,
        [sid]: { ...(prev[sid] || {}), [key]: v },
      };
      setCached(next); // cache ตาม termKey ปัจจุบัน
      return next;
    });
  };

  // payload รายคน (แบบ "เทอม") — ส่ง class ไปด้วยเพื่อกัน 422
  const buildPayload = (sid) => {
    const r = form[sid] || {};
    return {
      year: acadYear,
      term, // 1/2
      class: className,
      student_id: sid,
      coordination: r.coordination || null, // "a"|"b"|"c"|null
      originality: r.originality || null,
      expression: r.expression || null,
      notes: r.notes || null,
    };
  };

  const saveOne = async (sid) => {
    try {
      setSavingId(sid);
      const payload = buildPayload(sid);

      await api.post("/creative/term", payload);

      // อัปเดต cache/ฟอร์ม
      setForm((prev) => {
        const next = {
          ...prev,
          [sid]: {
            ...(prev[sid] || {}),
            coordination: asSelectValue(payload.coordination),
            originality: asSelectValue(payload.originality),
            expression: asSelectValue(payload.expression),
            notes: payload.notes ?? "",
          },
        };
        setCached(next);
        return next;
      });

      setSavedMap((p) => ({ ...p, [sid]: Date.now() }));
    } catch (e) {
      alert(e?.response?.data?.message || "บันทึกไม่สำเร็จ");
    } finally {
      setSavingId(null);
    }
  };

  const saveAll = async () => {
    const items = students.map((s) => ({
      student_id: s.id,
      coordination: form[s.id]?.coordination || null,
      originality: form[s.id]?.originality || null,
      expression: form[s.id]?.expression || null,
      notes: form[s.id]?.notes || null,
    }));

    try {
      await api.post("/creative/term/bulk", { year: acadYear, term, class: className, items });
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
      <style>{`
        .cr-select, .cr-notes {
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

      {/* Sidebar */}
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
            <h2>กิจกรรมสร้างสรรค์ — {className}</h2>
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
                className="cr-select"
                value={term}
                onChange={(e) => onChangeTerm(e.target.value)}
                style={{ width: 120 }}
              >
                <option value={1}>เทอม 1</option>
                <option value={2}>เทอม 2</option>
              </select>
            </div>

            <button
              className="btn primary small"
              onClick={saveAll}
              disabled={loading || savingId !== null}
              title={loading ? "กำลังโหลดข้อมูล" : savingId !== null ? "กำลังบันทึกบางรายการ" : ""}
            >
              <FiSave /> บันทึกทั้งหมด
            </button>

            <Link
              className="btn small"
              to={`/creative/${encodeURIComponent(className)}/monthly?month=${acadYear}-${pad2(term === 1 ? 6 : 12)}`}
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
                  <th style={{ width: 220 }}>มีกิจตามีความประสานสัมพันธ์</th>
                  <th style={{ width: 180 }}>ผลงานแปลกใหม่</th>
                  <th style={{ width: 200 }}>การใช้ภาษาอธิบายผลงาน</th>
                  <th style={{ width: 240 }}>หมายเหตุ</th>
                  <th style={{ width: 150, textAlign: "right" }}>บันทึก</th>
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

                        <td>
                          <select
                            className="cr-select"
                            value={asSelectValue(r.coordination)}
                            onChange={(e) => setVal(s.id, "coordination", e.target.value)}
                          >
                            <option value="">—</option>
                            {OPTIONS.map((o) => (
                              <option key={o.v} value={o.v}>{o.label}</option>
                            ))}
                          </select>
                        </td>

                        <td>
                          <select
                            className="cr-select"
                            value={asSelectValue(r.originality)}
                            onChange={(e) => setVal(s.id, "originality", e.target.value)}
                          >
                            <option value="">—</option>
                            {OPTIONS.map((o) => (
                              <option key={o.v} value={o.v}>{o.label}</option>
                            ))}
                          </select>
                        </td>

                        <td>
                          <select
                            className="cr-select"
                            value={asSelectValue(r.expression)}
                            onChange={(e) => setVal(s.id, "expression", e.target.value)}
                          >
                            <option value="">—</option>
                            {OPTIONS.map((o) => (
                              <option key={o.v} value={o.v}>{o.label}</option>
                            ))}
                          </select>
                        </td>

                        <td>
                          <input
                            className="cr-notes"
                            value={r.notes || ""}
                            onChange={(e) => setVal(s.id, "notes", e.target.value)}
                            placeholder="บันทึกเพิ่มเติม (ถ้ามี)"
                          />
                        </td>

                        <td style={{ width: 150, textAlign: "right" }}>
                          <button
                            className="btn small primary"
                            onClick={() => saveOne(s.id)}
                            disabled={savingId === s.id}
                            title="บันทึกรายคน"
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
