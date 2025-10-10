// src/pages/BehaviorAnnual.jsx
import React, { useEffect, useMemo, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { FiSearch, FiSave, FiLogOut } from "react-icons/fi";
import api from "../services/api";
import "./TeacherDashboard.css";
import SidebarTeacher from "../components/SidebarTeacher";

const thisYear = new Date().getFullYear();
const guessTerm = (m) => (m >= 5 && m <= 10 ? 1 : 2);

export default function BehaviorAnnual() {
  const { className } = useParams();
  const navigate = useNavigate();

  // ปี (ค.ศ.) + เทอม + โหมด "รวมทั้งปี"
  const [acadYear, setAcadYear] = useState(thisYear);
  const [term, setTerm] = useState(guessTerm(new Date().getMonth() + 1));
  const [wholeYearMode, setWholeYearMode] = useState(false);
  const displayAcadYearTH = acadYear + 543; // แสดง พ.ศ. ที่ UI

  const [students, setStudents] = useState([]);
  const [records, setRecords] = useState([]); // รายการที่บันทึกแล้วของช่วงที่เลือก
  const [q, setQ] = useState("");
  const [form, setForm] = useState({
    student_id: "",
    behavior: "",
    intervention: ""
  });
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  const styles = `
    .bh-form { display:grid; grid-template-columns: 260px 1fr 1fr 140px; gap:10px; align-items:start; }
    @media (max-width: 980px){ .bh-form { grid-template-columns: 1fr; } }
    .form-input, .form-select, .form-textarea {
      width:100%; padding:8px 10px; border:1px solid #d1d5db; border-radius:8px; background:#fff;
      transition:border-color .2s, box-shadow .2s; font-size:14px;
    }
    .form-input:focus, .form-select:focus, .form-textarea:focus {
      outline:none; border-color:#3b82f6; box-shadow:0 0 0 2px rgba(59,130,246,.2);
    }
    .form-textarea { min-height:38px; resize:vertical; }
    .hint-dup { margin-top:6px; font-size:12px; color:#ef4444; }
    .note-help { font-size:12px; color:#64748b; margin-top:6px; }
    .badge-soft { background:#eef2ff; color:#4338ca; border-radius:999px; padding:2px 8px; font-size:12px; }
    .optgroup-label { font-weight:600; color:#475569; }
  `;

  // id ที่ “ถูกบันทึกแล้ว” ในช่วงที่เลือก (เทอมเดียว/ทั้งปี)
  const lockedIdSet = useMemo(() => {
    const s = new Set();
    (records || []).forEach(r => s.add(Number(r.student_id)));
    return s;
  }, [records]);

  const isDupForForm = useMemo(() => {
    if (!form.student_id) return false;
    return lockedIdSet.has(Number(form.student_id));
  }, [lockedIdSet, form.student_id]);

  // ค้นหา + เรียงเลขที่
  const filtered = useMemo(() => {
    const list = records.slice();
    const k = q.trim().toLowerCase();
    const f = k
      ? list.filter(r =>
        String(r.fullname ?? "").toLowerCase().includes(k) ||
        String(r.number ?? "").toLowerCase().includes(k) ||
        String(r.behavior ?? "").toLowerCase().includes(k)
      )
      : list;
    f.sort((a, b) => (Number(a.number ?? 0) - Number(b.number ?? 0)));
    return f;
  }, [q, records]);

  const pickNextAvailable = (list, lockedSet) => {
    const candidate = list.find(s => !lockedSet.has(Number(s.id)));
    return candidate ? String(candidate.id) : "";
  };

  // โหลดรายชื่อ + รายการที่บันทึกแล้วของ "ช่วงที่เลือก"
  const loadAll = async () => {
    setLoading(true);
    try {
      // รายชื่อนักเรียน
      const sres = await api.get("/students", { params: { class: className } });
      const stu = Array.isArray(sres.data) ? sres.data : [];
      stu.sort((a, b) => (a.number ?? 0) - (b.number ?? 0));
      setStudents(stu);

      // พฤติกรรม: เทอมเดียว หรือ รวมทั้งปี
      let rows = [];
      if (wholeYearMode) {
        const [r1, r2] = await Promise.all([
          api.get("/behavior/term", { params: { class: className, year: acadYear, term: 1 } }),
          api.get("/behavior/term", { params: { class: className, year: acadYear, term: 2 } }),
        ]);
        const a = Array.isArray(r1.data?.records) ? r1.data.records : [];
        const b = Array.isArray(r2.data?.records) ? r2.data.records : [];
        rows = [...a, ...b].map(r => ({ ...r, _term: r.term }));
      } else {
        const bres = await api.get("/behavior/term", { params: { class: className, year: acadYear, term } });
        rows = Array.isArray(bres.data?.records) ? bres.data.records : [];
      }

      // ผูกชื่อ-เลขที่
      const idTo = new Map(stu.map(s => [Number(s.id), { fullname: s.fullname, number: s.number }]));
      rows.forEach(r => {
        const m = idTo.get(Number(r.student_id));
        r.fullname = m?.fullname || "-";
        r.number = m?.number ?? "-";
      });
      rows.sort((a, b) => (Number(a.number ?? 0) - Number(b.number ?? 0)));
      setRecords(rows);

      // ตั้ง default เลือกคนแรกที่ยังไม่ถูกล็อก
      setForm(p => {
        let sid = p.student_id || (stu[0] ? String(stu[0].id) : "");
        const lockedSet = new Set(rows.map(r => Number(r.student_id)));
        if (sid && lockedSet.has(Number(sid))) {
          const cand = stu.find(s => !lockedSet.has(Number(s.id)));
          sid = cand ? String(cand.id) : sid;
        }
        return { ...p, student_id: sid || "" };
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadAll(); }, [className]);
  useEffect(() => { loadAll(); }, [acadYear, term, wholeYearMode]);

  const onChange = (e) => setForm(p => ({ ...p, [e.target.name]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    if (wholeYearMode) {
      alert("กำลังดูแบบ ‘รวมทั้งปี’ – หากต้องการบันทึกใหม่ ให้ปิดโหมดรวมทั้งปีแล้วเลือกเทอมก่อนครับ");
      return;
    }
    if (isDupForForm) { alert("มีบันทึกของนักเรียนคนนี้ในปี/เทอมนี้แล้ว"); return; }

    try {
      setSaving(true);
      await api.post("/behavior/term", {
        year: acadYear,
        term,
        student_id: Number(form.student_id),
        behavior: form.behavior,
        intervention: form.intervention || null
      });
      await loadAll();
      // next student
      const nextId = pickNextAvailable(students, lockedIdSet);
      setForm(p => ({ ...p, student_id: nextId || p.student_id, behavior: "", intervention: "" }));
      alert("บันทึกสำเร็จ");
    } catch (err) {
      alert(err?.response?.data?.message || "บันทึกไม่สำเร็จ");
    } finally {
      setSaving(false);
    }
  };

  const logout = () => { localStorage.clear(); navigate("/"); };

  const availableStudents = useMemo(
    () => students.filter(s => !lockedIdSet.has(Number(s.id))),
    [students, lockedIdSet]
  );
  const lockedStudents = useMemo(
    () => students.filter(s => lockedIdSet.has(Number(s.id))),
    [students, lockedIdSet]
  );

  // Export CSV รายปี (ใช้ได้เฉพาะโหมดรวมทั้งปี)
  const exportYearCSV = () => {
    const header = ["เลขที่", "ชื่อ-สกุล", "เทอม", "พฤติกรรม", "แนวทาง"];
    const rows = records.map(r => [
      r.number ?? "",
      r.fullname ?? "",
      r.term ?? r._term ?? "",
      (r.behavior ?? "").replace(/\s+/g, " ").trim(),
      (r.intervention ?? "").replace(/\s+/g, " ").trim(),
    ]);
    const csv = [header, ...rows].map(r =>
      r.map(x => {
        const s = String(x ?? "");
        return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
      }).join(",")
    ).join("\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `พฤติกรรม_ทั้งปี_${className}_${acadYear}.csv`; a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="td-layout">
      <style>{styles}</style>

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

          <div className="tools" style={{ gap: 8 }}>

            <div className="date-wrap">
              <label>เทอม</label>
              <select
                className="form-select"
                value={term}
                onChange={(e) => setTerm(Number(e.target.value) === 2 ? 2 : 1)}
                style={{ width: 120 }}
                disabled={wholeYearMode}
                title={wholeYearMode ? "กำลังแสดงผลรวมทั้งปี" : ""}
              >
                <option value={1}>เทอม 1</option>
                <option value={2}>เทอม 2</option>
              </select>
            </div>

            <div className="date-wrap">
              <label style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <input
                  type="checkbox"
                  checked={wholeYearMode}
                  onChange={(e) => setWholeYearMode(e.target.checked)}
                />
                รวมทั้งปี (เทอม 1 + 2)
              </label>
            </div>
            <button
              className="btn small"
              onClick={() => {
                // สร้าง URL ของหน้า React report
                const url = `/report/behavior-annual/${encodeURIComponent(className)}`
                  + `?year=${acadYear}`
                  + `&term=${term}`
                  + `&wholeYear=${wholeYearMode ? 1 : 0}`
                  + `&limit=200`
                  + `&sheet=1`; // ⬅️ เพิ่ม sheet=1 ถ้าต้องการให้ BehaviorReport แสดงฟอร์มแบบ sheet

                // ใช้ navigate() เพื่อเปลี่ยนหน้าใน React
                navigate(url);
              }}
              title="เปิดหน้าแบบฟอร์มรายงานเพื่อพิมพ์/Export"
            >
              พิมพ์แบบบันทึก (PDF)
            </button>





            {wholeYearMode && (
              <button className="btn small" onClick={exportYearCSV}>Export ปีนี้ (CSV)</button>
            )}
          </div>
        </div>

        {/* ฟอร์มเพิ่มรายการ (ปิดแค่เชิงนโยบายตอนรวมทั้งปี) */}
        <div className="card" style={{ marginBottom: 16 }}>
          <form onSubmit={submit} className="bh-form">
            <select
              name="student_id"
              value={form.student_id}
              onChange={onChange}
              required
              className="form-select"
              title="รายชื่อที่บันทึกแล้วในช่วงที่เลือกจะถูกปิดไม่ให้เลือกซ้ำ"
              disabled={wholeYearMode}
            >
              <optgroup label="ยังไม่บันทึก" className="optgroup-label">
                {availableStudents.map(s => (
                  <option key={s.id} value={s.id}>{s.number}. {s.fullname}</option>
                ))}
              </optgroup>
              <optgroup label="บันทึกแล้ว (ล็อก)" className="optgroup-label">
                {lockedStudents.map(s => (
                  <option key={s.id} value={s.id} disabled>
                    {s.number}. {s.fullname}  ✓ บันทึกแล้ว
                  </option>
                ))}
              </optgroup>
            </select>

            <textarea
              name="behavior"
              value={form.behavior}
              onChange={onChange}
              placeholder="พฤติกรรมที่แสดงออก"
              required
              className="form-textarea"
              disabled={wholeYearMode}
            />

            <textarea
              name="intervention"
              value={form.intervention}
              onChange={onChange}
              placeholder="แนวทางอบรมแก้ไข"
              className="form-textarea"
              disabled={wholeYearMode}
            />

            <div>
              <button
                className="btn primary"
                type="submit"
                disabled={saving || isDupForForm || wholeYearMode}
                title={
                  wholeYearMode
                    ? "กำลังดูแบบรวมทั้งปี — หากต้องการบันทึกใหม่ ให้ปิดโหมดรวมทั้งปีแล้วเลือกเทอม"
                    : isDupForForm
                      ? "มีบันทึกของนักเรียนคนนี้ในปี/เทอมนี้แล้ว"
                      : ""
                }
              >
                <FiSave /> {saving ? "กำลังบันทึก..." : "บันทึก"}
              </button>
              {isDupForForm && <div className="hint-dup">มีบันทึกของนักเรียนคนนี้ในปี/เทอมนี้แล้ว</div>}
              <div className="note-help">
                * รายชื่อที่มีเครื่องหมาย ✓ จะถูกปิดไม่ให้เลือกในช่วงที่กำลังแสดงผล
              </div>
            </div>
          </form>
        </div>

        {/* ตารางรายการ */}
        <div className="table-wrap">
          {loading ? (
            <div className="loading">กำลังโหลด…</div>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th style={{ width: 80 }}>เลขที่</th>
                  <th>ชื่อ-สกุล</th>
                  {wholeYearMode && <th style={{ width: 90 }}>เทอม</th>}
                  <th>พฤติกรรมที่แสดงออก</th>
                  <th>แนวทางอบรมแก้ไข</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length ? (
                  filtered.map((r) => (
                    <tr key={r.id ?? `${r.student_id}-${acadYear}-${r.term ?? term}`}>
                      <td>{r.number ?? "-"}</td>
                      <td>{r.fullname ?? "-"}</td>
                      {wholeYearMode && <td>{r.term ?? r._term ?? "-"}</td>}
                      <td>{r.behavior}</td>
                      <td>{r.intervention ?? "-"}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={wholeYearMode ? 5 : 4} style={{ textAlign: "center", color: "#94a3b8" }}>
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
