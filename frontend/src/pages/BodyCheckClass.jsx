import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { FiCalendar, FiLogOut, FiSave, FiSearch, FiUsers, FiCheckSquare } from "react-icons/fi";
import api from "../services/api";
import "./TeacherDashboard.css";
import SidebarTeacher from "../components/SidebarTeacher";
import "./BodyCheck.css";

const PART_KEYS = [
  "hair_face", "eyes", "ears", "mouth", "teeth",
  "nose", "throat", "hands", "nails", "skin", "clothes"
];
const LABEL = {
  hair_face: "ผม/ศีรษะ", eyes: "ตา", ears: "หู", mouth: "ปาก", teeth: "ฟัน",
  nose: "จมูก", throat: "คอ/คอหอย", hands: "มือ/เท้า", nails: "เล็บ", skin: "ผิวหนัง", clothes: "เสื้อผ้า"
};

// ปุ่มวิทยุ A/B/C/– (ล้างค่า)
const StatusRadio = ({ name, value, onChange }) => (
  <div className="abc-radio vertical">
    {["A", "B", "C"].map((g) => (
      <label key={g} className={`pill r-${g} ${value === g ? "active" : ""}`}>
        <input
          type="radio"
          name={name}
          value={g}
          checked={value === g}
          onChange={() => onChange(g)}
        />
        {g}
      </label>
    ))}
    <label className={`pill r-none ${!value ? "active" : ""}`} title="ล้างค่า">
      <input
        type="radio"
        name={name}
        value=""
        checked={!value}
        onChange={() => onChange("")}
      />
      –
    </label>
  </div>
);


const DEFAULT_PART = { status: "", note: "" };
const ensurePart = (v) => ({
  status: v?.status ?? "",        // เริ่มต้นเป็นว่าง = “—”
  note: (v?.note ?? "").trim(),   // ไม่บังคับข้อความ
});


export default function BodyCheckDailyClass() {
  const { className } = useParams();
  const nav = useNavigate();
  const qs = new URLSearchParams(useLocation().search);

  const initDate = qs.get("date") || new Date().toISOString().slice(0, 10);
  const [dateVal, setDateVal] = useState(initDate);

  const [students, setStudents] = useState([]);
  const [form, setForm] = useState({});
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState(null);
  const reqId = useRef(0);

  const filtered = useMemo(() => {
    const k = q.trim().toLowerCase();
    if (!k) return students;
    return students.filter(s =>
      String(s.fullname ?? "").toLowerCase().includes(k) ||
      String(s.number ?? "").toLowerCase().includes(k)
    );
  }, [q, students]);

  // roster
  const fetchRoster = async () => {
    setLoading(true);
    try {
      const res = await api.get("/students", { params: { class: className } });
      const list = (res.data || []).slice().sort((a, b) => (a.number ?? 0) - (b.number ?? 0));
      setStudents(list);

      // init default form
      const init = {};
      list.forEach(s => {
        init[s.id] = {};
        PART_KEYS.forEach(p => { init[s.id][p] = { ...DEFAULT_PART }; });
      });
      setForm(init);
    } finally {
      setLoading(false);
    }
  };

  // records of the date
  const fetchDaily = async (theDate = dateVal, token = ++reqId.current) => {
    if (!students.length) return;
    try {
      const res = await api.get("/bodycheck/daily", { params: { date: theDate, class: className } });
      if (token !== reqId.current) return;
      const rows = Array.isArray(res.data?.records) ? res.data.records : [];

      const map = {};
      rows.forEach(r => {
        const obj = {};
        PART_KEYS.forEach(p => obj[p] = ensurePart(r.parts?.[p]));
        map[r.student_id] = obj;
      });

      setForm(prev => {
        const next = { ...prev };
        students.forEach(s => {
          next[s.id] = { ...(next[s.id] || {}), ...(map[s.id] || {}) };
          // ensure default
          PART_KEYS.forEach(p => next[s.id][p] = ensurePart(next[s.id][p]));
        });
        return next;
      });
    } catch (e) {
      // เงียบไว้ แสดงเฉพาะค่า default
    }
  };

  useEffect(() => { fetchRoster(); }, [className]);
  useEffect(() => { if (students.length) fetchDaily(dateVal); }, [students.length]); // eslint-disable-line

  const onChangeDate = async (val) => {
    setDateVal(val);
    await fetchDaily(val, ++reqId.current);
  };

  const setVal = (sid, part, field, value) => {
    setForm(prev => {
      const next = { ...prev, [sid]: { ...(prev[sid] || {}) } };
      next[sid][part] = ensurePart({ ...(next[sid][part] || {}), [field]: value });
      return next;
    });
  };

  const markRowA = (studentId) => {
    setForm(prev => {
      const next = { ...prev };
      const cur = { ...(next[studentId] || {}) };
      PART_KEYS.forEach((p) => {
        cur[p] = ensurePart({ ...(cur[p] || {}), status: "A" });
      });
      next[studentId] = cur;
      return next;
    });
  };

  const saveStudent = async (studentId) => {
    try {
      setSavingId(studentId);
      const raw = form[studentId] || {};
      const parts = {};
      PART_KEYS.forEach(p => parts[p] = ensurePart(raw[p]));

      await api.post("/bodycheck/daily", {
        date: dateVal,
        items: [{ student_id: studentId, parts }],
      });

      alert(`บันทึกของ ${students.find(s => s.id === studentId)?.fullname || ""} สำเร็จ`);
    } catch (e) {
      alert(e?.response?.data?.message || "บันทึกไม่สำเร็จ");
    } finally {
      setSavingId(null);
    }
  };

  const logout = () => { localStorage.clear(); nav("/"); };

  return (
    <div className="td-layout">
      <style>{`
        .bc-toolbar { display:flex; gap:10px; align-items:center; flex-wrap:wrap; margin-bottom:10px; }
        .bc-toolbar .search-wrap { flex:1; min-width:200px; display:flex; align-items:center; gap:6px; }
        .bc-toolbar input { flex:1; height:34px; }
        .bc-toolbar .date-wrap { display:flex; align-items:center; gap:8px; }
        .table-wrap { overflow-x:auto; }
        .bc-table { border-collapse:collapse; min-width:900px; width:100%; }
        .bc-table th, .bc-table td { padding:6px; border-bottom:1px solid #e5e7eb; text-align:center; }
        .bc-table th { background:#f8fafc; font-size:13px; position:sticky; top:0; z-index:1; }
        .bc-table select { width:100%; min-width:80px; }
        .btn.small { padding:4px 10px; font-size:13px; }
      `}</style>

      {/* Sidebar */}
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
            <h2>ตรวจความสะอาดร่างกาย (รายวัน) — {className}</h2>
            <p className="muted">วันที่: {dateVal} · ทั้งหมด {students.length} คน</p>
            <p className="muted">A = ดีมาก · B = ดี · C = พอใช้</p>
          </div>
          <div className="bc-toolbar">
            <div className="date-wrap">
              <label><FiCalendar /> เลือกวันที่</label>
              <input type="date" value={dateVal} onChange={e => onChangeDate(e.target.value)} />
            </div>
          </div>
        </div>

        {loading ? (
          <div className="loading">กำลังโหลด...</div>
        ) : (
          <div className="table-wrap">
            <table className="bc-table">
              <thead>
                <tr>
                  <th>เลขที่</th>
                  <th>ชื่อ - สกุล</th>
                  {PART_KEYS.map(k => <th key={k}>{LABEL[k]}</th>)}
                  <th>บันทึก</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(s => {
                  const r = form[s.id] || {};
                  return (
                    <tr key={s.id}>
                      <td>{s.number}</td>
                      <td style={{ textAlign: "left" }}>{s.fullname}</td>
                      {PART_KEYS.map(k => {
                        const v = r[k] || {};
                        return (
                          <td key={k}>
                            <StatusRadio
                              name={`r-${s.id}-${k}`}
                              value={v.status || ""}
                              onChange={(val) => setVal(s.id, k, "status", val || null)}
                            />

                          </td>
                        );
                      })}
                      <td>
                        <button
                          className="btn small"
                          onClick={() => markRowA(s.id)}
                          style={{ marginRight: 6 }}
                          title="ตั้งค่าทุกช่องของคนนี้เป็น A"
                        >
                          A(ทั้งหมด)
                        </button>
                        <button className="btn small" onClick={() => saveStudent(s.id)} disabled={savingId === s.id}>
                          <FiSave /> {savingId === s.id ? "..." : "บันทึก"}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </div>
  );
}
