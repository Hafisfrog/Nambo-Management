// src/pages/HealthRecord.jsx
import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams, useLocation } from "react-router-dom";
import axios from "axios";
import { FiLogOut, FiCalendar, FiSave } from "react-icons/fi";
import "./TeacherDashboard.css";
import "./HealthRecord.css";
import SidebarTeacher from "../components/SidebarTeacher";

const api = axios.create({ baseURL: "http://127.0.0.1:8000/api" });
api.interceptors.request.use((cfg) => {
  const t = localStorage.getItem("token");
  if (t) cfg.headers.Authorization = `Bearer ${t}`;
  return cfg;
});

const GRADE = ["A", "B", "C"];
const FIELDS = [
  { key: "hair", label: "ผม" },
  { key: "ear", label: "หู" },
  { key: "hand", label: "มือ" },
  { key: "foot", label: "เท้า" },
  { key: "mouth", label: "ปาก" },
  { key: "nose", label: "จมูก" },
  { key: "eat", label: "อาหาร" },
  { key: "eye", label: "ตา" },
  { key: "skin", label: "ผิว" },
  { key: "clothes", label: "เสื้อ" },
];

/** ปุ่มวิทยุ A/B/C/– แบบวงกลม กดง่าย พอดีคอลัมน์ */
const StatusRadio = ({ name, value, onChange }) => (
  <div className="abc-radio color-mode">
    {["A", "B", "C"].map((g) => (
      <label key={g} className={`circle ${g} ${value === g ? "active" : ""}`} title={g}>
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
    <label className={`circle none ${!value ? "active" : ""}`} title="ล้างค่า">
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

export default function HealthRecord() {
  const navigate = useNavigate();
  const { className } = useParams();
  const location = useLocation();

  const qsMonth = new URLSearchParams(location.search).get("month");
  const [monthVal, setMonthVal] = useState(() => {
    if (qsMonth) return qsMonth;
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  });

  const [loading, setLoading] = useState(false);
  const [records, setRecords] = useState([]);
  const [q, setQ] = useState("");
  const [savingAll, setSavingAll] = useState(false);

  const filtered = useMemo(() => {
    if (!q.trim()) return records;
    const k = q.toLowerCase();
    return records.filter(
      (r) =>
        String(r.fullname ?? "").toLowerCase().includes(k) ||
        String(r.number ?? "").toLowerCase().includes(k)
    );
  }, [q, records]);

  const fetchMonthly = async (ym = monthVal) => {
    try {
      setLoading(true);
      const res = await api.get("/health", {
        params: { month: ym, class: className || undefined },
      });
      setRecords(res.data?.records || []);
    } catch (e) {
      console.warn("โหลดสุขภาพรายเดือนล้มเหลว", e);
      setRecords([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMonthly();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [className]);

  const onChangeCell = (student_id, field, value) => {
    setRecords((prev) =>
      prev.map((r) => (r.student_id === student_id ? { ...r, [field]: value } : r))
    );
  };

  const buildPayload = (row) => ({
    month: monthVal,
    student_id: row.student_id,
    weight_kg: row.weight_kg ?? null,
    height_cm: row.height_cm ?? null,
    hair: row.hair || null,
    ear: row.ear || null,
    hand: row.hand || null,
    foot: row.foot || null,
    mouth: row.mouth || null,
    nose: row.nose || null,
    eat: row.eat || null,
    eye: row.eye || null,
    skin: row.skin || null,
    clothes: row.clothes || null,
    notes: row.notes || null,
  });

  const saveRow = async (row) => {
    try {
      await api.post("/health", buildPayload(row));
      alert(`บันทึกของ ${row.fullname} สำเร็จ`);
    } catch (e) {
      console.error(e);
      alert(e?.response?.data?.message || "บันทึกไม่สำเร็จ");
    }
  };

  // บันทึกทั้งหมด (ตามรายการที่กำลังแสดงอยู่ในตาราง = filtered)
  const saveAll = async () => {
    if (!filtered.length) {
      alert("ไม่มีรายการให้บันทึก");
      return;
    }
    if (!window.confirm(`บันทึกข้อมูลของนักเรียน ${filtered.length} คน สำหรับเดือน ${monthVal} ?`)) {
      return;
    }
    setSavingAll(true);
    let ok = 0, fail = 0;
    for (const row of filtered) {
      try {
        await api.post("/health", buildPayload(row));
        ok++;
      } catch (e) {
        fail++;
        // เดินหน้าต่อไป แม้บางรายการจะผิดพลาด
      }
    }
    setSavingAll(false);
    alert(`สำเร็จ: ${ok} รายการ · ไม่สำเร็จ: ${fail} รายการ`);
    // โหลดใหม่เพื่อให้ค่าที่ backend เซฟแล้วสะท้อนกลับ (กันกรณี backend normalize)
    fetchMonthly(monthVal);
  };

  const onChangeMonth = (val) => {
    setMonthVal(val);
    fetchMonthly(val);
  };

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("role");
    navigate("/");
  };

  const titleClass = className ? ` · ชั้น: ${className}` : "";

  return (
    <div className="td-layout">
      {/* สไตล์เฉพาะหน้า: ตรึงซ้าย/ขวา + บีบความกว้าง + ปุ่มวิทยุ A/B/C */}
      <style>{`
  /* ==== Layout หลัก ==== */
  .table-wrap { overflow-x: hidden; }
  .table.compact { table-layout: fixed; width: 100%; border-collapse: collapse; font-size: 12.5px; }

  /* ==== Sticky ซ้าย-ขวา ==== */
  .sticky-left-1{ position:sticky; left:0; background:#fff; z-index:3; box-shadow:1px 0 0 #e5e7eb; }
  .sticky-left-2{ position:sticky; left:70px; background:#fff; z-index:2; box-shadow:1px 0 0 #e5e7eb; }
  .sticky-right-2{ position:sticky; right:80px; background:#fff; z-index:2; box-shadow:-1px 0 0 #e5e7eb; }
  .sticky-right-1{ position:sticky; right:0; background:#fff; z-index:3; box-shadow:-1px 0 0 #e5e7eb; }

  /* ==== ความกว้างคอลัมน์ ==== */
  .col-no    { width: 70px;  text-align:center; }
  .col-name  { width: 180px; }
  .col-num   { width: 65px;  text-align:center; }
  .col-abc   { width: 46px;  text-align:center; }
  .col-notes { width: 160px; }
  .col-save  { width: 90px;  text-align:center; }

  .table.compact th, .table.compact td {
    padding:4px 5px; border-bottom:1px solid #e5e7eb; vertical-align:middle;
    overflow:hidden; text-overflow:ellipsis; white-space:nowrap;
  }
  .table thead th { position:sticky; top:0; background:#f8fafc; z-index:5; }

  .table .num {
    width:100%; height:26px; padding:3px 4px;
    border:1px solid #e2e8f0; border-radius:6px;
    font-size:12px; background:#f9fafb;
    text-align:right; font-variant-numeric: tabular-nums;
  }

  .table .note {
    width:100%; height:26px; padding:3px 4px;
    border:1px solid #e2e8f0; border-radius:6px;
    font-size:12px; background:#f9fafb;
  }

  /* ปุ่ม */
  .btn.small.primary { padding:3px 8px; font-size:11.5px; }

  /* ==== ปุ่ม Radio A/B/C สีสด แนวตั้ง ==== */
  .abc-radio.color-mode {
    display:flex; flex-direction:column; align-items:center; justify-content:center; gap:3px;
  }
  .abc-radio.color-mode input {
    position:absolute; opacity:0; pointer-events:none;
  }
  .abc-radio.color-mode .circle {
    width:22px; height:22px; border-radius:50%;
    font-weight:700; font-size:11px; color:#fff;
    display:flex; align-items:center; justify-content:center;
    cursor:pointer; user-select:none; transition:transform .08s, opacity .08s;
    opacity:.55;
  }
  .abc-radio.color-mode .A{ background:#16a34a; }
  .abc-radio.color-mode .B{ background:#eab308; }
  .abc-radio.color-mode .C{ background:#dc2626; }
  .abc-radio.color-mode .none{ background:#9ca3af; }
  .abc-radio.color-mode .active{
    opacity:1; transform:scale(1.05);
    box-shadow:0 0 3px rgba(0,0,0,.12);
  }

  .td-main { overflow-x: hidden; min-width: 0; }

  @media (max-width: 1024px) {
    .table-wrap { overflow-x:auto; }
    .table.compact { font-size:12px; }
  }
`}</style>

      <SidebarTeacher />

      <main className="td-main">
        <div className="topbar">
          <div className="left"><span className="badge">Teacher</span></div>
          <div className="top-actions">
            <button className="btn logout" onClick={logout}><FiLogOut /> ออกจากระบบ</button>
          </div>
        </div>

        <div className="section-head">
          <div>
            <h2>บันทึกสุขภาพรายเดือน{titleClass}</h2>
            <p className="muted">เดือนที่เลือก: {monthVal}</p>
            <p className="muted">A = ดีมาก · B = ดี · C = พอใช้</p>
          </div>
          <div className="tools" style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <div className="date-wrap">
              <label><FiCalendar /> เลือกเดือน</label>
              <input type="month" value={monthVal} onChange={(e) => onChangeMonth(e.target.value)} />
            </div>
            
            {/* ปุ่มไปหน้ารายงานเพื่อพิมพ์ */}
            <button
              className="btn small"
              onClick={() =>
                navigate(
                  `/report/health-monthly/${encodeURIComponent(className || "")}?month=${monthVal}`
                )
              }
              title="เปิดหน้าแบบฟอร์มรายงานเพื่อพิมพ์/Export"
            >
              พิมพ์แบบบันทึก (PDF)
            </button>
            <button
              className="btn small primary"
              onClick={saveAll}
              disabled={loading || savingAll || !filtered.length}
              title="บันทึกทุกแถวที่กำลังแสดง"
            >
              <FiSave /> {savingAll ? "กำลังบันทึกทั้งหมด…" : `บันทึกทั้งหมด (${filtered.length})`}
            </button>
          </div>
        </div>

        <div className="table-wrap">
          {loading ? (
            <div className="loading">กำลังโหลด...</div>
          ) : (
            <table className="table compact">
              <thead>
                <tr>
                  <th className="col-no sticky-left-1">เลขที่</th>
                  <th className="col-name sticky-left-2">ชื่อ - สกุล</th>
                  <th className="col-num">น้ำหนัก(ก.ก)</th>
                  <th className="col-num">ส่วนสูง(ซ.ม)</th>
                  {FIELDS.map((f) => (
                    <th key={f.key} className="col-abc">{f.label}</th>
                  ))}
                  <th className="col-notes sticky-right-2">บันทึกเพิ่ม</th>
                  <th className="col-save sticky-right-1"></th>
                </tr>
              </thead>

              <tbody>
                {filtered.length ? (
                  filtered
                    .slice()
                    .sort((a, b) => (a.number ?? 0) - (b.number ?? 0))
                    .map((row) => (
                      <tr key={row.student_id}>
                        <td className="col-no sticky-left-1">{row.number}</td>
                        <td className="col-name sticky-left-2">
                          <span className="name" title={row.fullname}>{row.fullname}</span>
                        </td>

                        <td className="col-num">
                          <input
                            className="num"
                            type="number"
                            step="0.01"
                            value={row.weight_kg ?? ""}
                            onChange={(e) => onChangeCell(row.student_id, "weight_kg", e.target.value)}
                          />
                        </td>
                        <td className="col-num">
                          <input
                            className="num"
                            type="number"
                            step="0.01"
                            value={row.height_cm ?? ""}
                            onChange={(e) => onChangeCell(row.student_id, "height_cm", e.target.value)}
                          />
                        </td>

                        {FIELDS.map((f) => (
                          <td key={f.key} className="col-abc">
                            <StatusRadio
                              name={`abc-${row.student_id}-${f.key}`}
                              value={row[f.key] ?? ""}
                              onChange={(val) => onChangeCell(row.student_id, f.key, val)}
                            />
                          </td>
                        ))}

                        <td className="col-notes sticky-right-2">
                          <input
                            className="note"
                            value={row.notes ?? ""}
                            onChange={(e) => onChangeCell(row.student_id, "notes", e.target.value)}
                            placeholder="บันทึกเพิ่มเติม"
                            style={{ width: "100%" }}
                          />
                        </td>
                        <td className="col-save sticky-right-1">
                          <button className="btn small primary" onClick={() => saveRow(row)}>
                            <FiSave /> บันทึก
                          </button>
                        </td>
                      </tr>
                    ))
                ) : (
                  <tr>
                    <td colSpan={99} style={{ textAlign: "center", color: "#94a3b8" }}>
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
