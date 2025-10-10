// src/pages/PhysicalTermSummary.jsx
import React, { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { FiActivity, FiCalendar, FiDownload, FiLogOut, FiRefreshCw, FiSearch, FiTrendingUp } from "react-icons/fi";
import api from "../services/api";
import "./TeacherDashboard.css";
import SidebarTeacher from "../components/SidebarTeacher";

const DEFAULT_MODE = "term";
const SNAP_MONTHS = [
  { month: 6,  label: "มิ.ย." },
  { month: 9,  label: "ก.ย." },
  { month: 12, label: "ธ.ค." },
  { month: 2,  label: "ก.พ.", yearOffset: 1 },
];
const TERM_DEFS = [
  { key: "T1", label: "เทอม 1", months: [5, 6, 7, 8, 9] },
  { key: "T2", label: "เทอม 2", months: [11, 12, 1, 2, 3], crossesYear: true },
];

const pad2 = (n) => String(n).padStart(2, "0");
const getLocalISODate = (d = new Date()) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
const calcBMI = (weight_kg, height_cm) => {
  const w = Number(weight_kg || 0);
  const h = Number(height_cm || 0) / 100;
  if (!w || !h) return null;
  const bmi = w / (h * h);
  return isFinite(bmi) ? Math.round(bmi * 10) / 10 : null;
};

// ---------- Sparkline (mini) ----------
function Sparkline({ data, width = 140, height = 28, stroke = "#0ea5e9", strokeWidth = 2, dot = true, title = "" }) {
  const vals = data.filter((v) => v !== null && v !== undefined);
  const hasData = vals.length > 0;
  const min = hasData ? Math.min(...vals) : 0;
  const max = hasData ? Math.max(...vals) : 1;
  const range = max - min || 1;

  const points = data.map((v, i) => {
    const x = (i / Math.max(1, data.length - 1)) * (width - 6) + 3;
    const y = v == null ? null : height - 3 - ((v - min) / range) * (height - 6);
    return { x, y, v };
  });

  let path = "";
  points.forEach((p, i) => {
    if (p.y == null) return;
    if (!path) path = `M ${p.x} ${p.y}`;
    else {
      const prev = points[i - 1];
      path += !prev || prev.y == null ? ` M ${p.x} ${p.y}` : ` L ${p.x} ${p.y}`;
    }
  });

  return (
    <svg width={width} height={height} aria-label={title} role="img" style={{ display: "block" }}>
      <line x1="0" y1={height - 1} x2={width} y2={height - 1} stroke="#e2e8f0" />
      {hasData && <path d={path} fill="none" stroke={stroke} strokeWidth={strokeWidth} strokeLinecap="round" />}
      {hasData && (() => {
        const last = [...points].reverse().find(p => p.y != null);
        return last ? <circle cx={last.x} cy={last.y} r="3" fill={stroke} /> : null;
      })()}
    </svg>
  );
}

// ---------- Trend modal (big SVG) ----------
function TrendModal({ open, onClose, student, series }) {
  if (!open) return null;

  const width = 720, height = 320, padL = 46, padR = 12, padT = 18, padB = 34;
  const innerW = width - padL - padR;
  const innerH = height - padT - padB;

  const xLabels = (series?.[0]?.values || []).map(v => v.xLabel);
  const allVals = series.flatMap(s => s.values.map(v => v.y).filter(v => v != null));
  const hasValues = allVals.length > 0;
  const ymin = hasValues ? Math.min(...allVals) : 0;
  const ymax = hasValues ? Math.max(...allVals) : 10;
  const yrange = ymax - ymin || 1;

  const x = (i) => padL + (i / Math.max(1, xLabels.length - 1)) * innerW;
  const y = (val) => padT + innerH - ((val - ymin) / yrange) * innerH;

  const mkPath = (values) => {
    let d = "";
    values.forEach((v, i) => {
      if (v.y == null) return;
      const px = x(i), py = y(v.y);
      const prev = values[i - 1];
      d += (!d || !prev || prev.y == null) ? `M ${px} ${py}` : ` L ${px} ${py}`;
    });
    return d;
  };

  return (
    <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(15,23,42,.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 50 }}>
      <div onClick={(e)=>e.stopPropagation()} style={{ background: "#fff", borderRadius: 12, width, padding: 16, boxShadow: "0 10px 30px rgba(0,0,0,.25)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
          <div>
            <div style={{ fontSize: 18, fontWeight: 700 }}>กราฟเทรนด์ — {student?.fullname ?? "-"}</div>
            <div className="muted" style={{ fontSize: 12 }}>น้ำหนัก / ส่วนสูง / BMI ตลอดช่วงที่เลือก</div>
          </div>
          <button className="btn small" onClick={onClose}>ปิด</button>
        </div>

        <svg width={width} height={height}>
          <rect x={padL} y={padT} width={innerW} height={innerH} fill="#ffffff" stroke="#e2e8f0" />
          {[0,0.25,0.5,0.75,1].map((t,i)=>(
            <line key={i} x1={padL} x2={padL+innerW} y1={padT+innerH*t} y2={padT+innerH*t} stroke="#f1f5f9" />
          ))}
          <text x={padL-6} y={padT+12} textAnchor="end" fontSize="11" fill="#334155">{ymax.toFixed(1)}</text>
          <text x={padL-6} y={padT+innerH} textAnchor="end" fontSize="11" fill="#334155">{ymin.toFixed(1)}</text>

          {xLabels.map((lb, i)=>(
            <text key={i} x={x(i)} y={padT+innerH+16} textAnchor="middle" fontSize="11" fill="#475569">{lb}</text>
          ))}

          {series.map((s, idx)=>(
            <g key={idx}>
              <path d={mkPath(s.values)} fill="none" stroke={s.color} strokeWidth="2.5" strokeLinecap="round" />
              {(() => {
                const arr = s.values;
                const lastIdx = [...arr].map((v,i)=>({v,i})).reverse().find(e=>e.v.y!=null)?.i;
                if (lastIdx==null) return null;
                return <circle cx={x(lastIdx)} cy={y(arr[lastIdx].y)} r="3.5" fill={s.color} />;
              })()}
            </g>
          ))}
        </svg>

        <div style={{ display: "flex", gap: 16, marginTop: 8 }}>
          {[
            {label:"น้ำหนัก(กก.)", color:"#22c55e"},
            {label:"ส่วนสูง(ซม.)", color:"#a855f7"},
            {label:"BMI", color:"#0ea5e9"},
          ].map((l,i)=>(
            <span key={i} style={{ display:"inline-flex", alignItems:"center", gap:8 }}>
              <span style={{ width:12, height:12, background:l.color, borderRadius:3, display:"inline-block" }} />
              <span style={{ fontSize:12 }}>{l.label}</span>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function PhysicalTermSummary() {
  const { className } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const qs = new URLSearchParams(location.search);
  const initYear = Number(qs.get("year")) || new Date().getFullYear();
  const initMode = qs.get("mode") === "snapshot" || qs.get("mode") === "term" ? qs.get("mode") : DEFAULT_MODE;

  const [acadYear, setAcadYear] = useState(initYear);
  const [mode, setMode] = useState(initMode);

  const [students, setStudents] = useState([]);
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(false);

  const [sheet, setSheet] = useState({ headers: [], rows: [], monthsAxis: [] });
  const [modal, setModal] = useState({ open:false, student:null, series:[] });

  const filtered = useMemo(() => {
    const k = q.trim().toLowerCase();
    if (!k) return sheet.rows;
    return sheet.rows.filter(r =>
      String(r.fullname ?? "").toLowerCase().includes(k) ||
      String(r.number ?? "").toLowerCase().includes(k)
    );
  }, [q, sheet]);

  const logout = () => { localStorage.clear(); navigate("/"); };

  const fetchRoster = async () => {
    const res = await api.get("/students", { params: { class: className } });
    const list = (Array.isArray(res.data) ? res.data : [])
      .slice()
      .sort((a, b) => (a.number ?? 0) - (b.number ?? 0));
    setStudents(list);
    return list;
  };

  // ---- ช่วยตรวจจับว่าข้อมูลอยู่ในปี-เดือนที่ต้องการ (กัน null)
  const isInYearMonth = (rec, y, m) => {
    const d = rec?.date;
    if (typeof d !== "string" || d.length < 7) return false;
    return d.slice(0, 7) === `${y}-${pad2(m)}`;
  };

  const fetchPhysicalByMonths = async (months = []) => {
    const map = new Map(); // sid -> [{date, w,h,head}]
    for (const { y, m } of months) {
      try {
        const res = await api.get("/physical", { params: { class: className, month: `${y}-${pad2(m)}` } });
        const rows = res.data?.records || [];
        for (const r of rows) {
          // ข้ามเรคคอร์ดที่ไม่มี observed_at
          if (!r?.observed_at || typeof r.observed_at !== "string") continue;
          const sid = Number(r.student_id);
          if (!map.has(sid)) map.set(sid, []);
          map.get(sid).push({
            date: r.observed_at,
            weight_kg: r.weight_kg ?? null,
            height_cm: r.height_cm ?? null,
            head_circum_cm: r.head_circum_cm ?? null,
          });
        }
      } catch {}
    }
    for (const arr of map.values()) {
      arr.sort((a,b)=>{
        const da = a?.date || "", db = b?.date || "";
        return da > db ? 1 : da < db ? -1 : 0;
      });
    }
    return map;
  };

  const buildMonthsAxis = (year, mode) => {
    if (mode === "snapshot") {
      const axis = SNAP_MONTHS.map(s => {
        const y = year + (s.yearOffset ? s.yearOffset : 0);
        return { y, m: s.month, label: `${s.label} ${String(y).slice(-2)}` };
      });
      const headers = SNAP_MONTHS.map(s => ({
        key: `${year + (s.yearOffset ? s.yearOffset : 0)}-${pad2(s.month)}`,
        label: s.label
      }));
      return { monthsAxis: axis, headers };
    }
    const axis = [
      ...TERM_DEFS[0].months.map(m => ({ y: year, m, label: `${m}/${String(year).slice(-2)}` })),
      ...TERM_DEFS[1].months.map(m => ({ y: m<=3 ? year+1 : year, m, label: `${m}/${String(m<=3?year+1:year).slice(-2)}` }))
    ];
    const headers = TERM_DEFS.map(t => ({ key: t.key, label: t.label }));
    return { monthsAxis: axis, headers };
  };

  const pickCellByHeader = (records, headerKey, year) => {
    if (!records || !records.length) return null;

    if (mode === "snapshot") {
      const [yy, mm] = headerKey.split("-").map(Number);
      const arr = records.filter(r => isInYearMonth(r, yy, mm));
      if (!arr.length) return null;
      const it = arr[arr.length - 1];
      const bmi = calcBMI(it.weight_kg, it.height_cm);
      return { ...it, bmi, delta:null };
    }

    const t = TERM_DEFS.find(x => x.key === headerKey);
    if (!t) return null;
    const setM = new Set(t.months);
    const ok = records.filter(r => {
      const d = r?.date;
      if (typeof d !== "string" || d.length < 7) return false;
      const [y, m] = d.split("-").map(Number);
      if (!t.crossesYear) return (y === year) && setM.has(m);
      if (m >= 11) return (y === year) && setM.has(m);
      if (m <= 3)  return (y === year+1) && setM.has(m);
      return false;
    });
    if (!ok.length) return null;
    const it = ok[ok.length - 1];
    const bmi = calcBMI(it.weight_kg, it.height_cm);
    return { ...it, bmi, delta:null };
  };

  const refresh = async () => {
    try {
      setLoading(true);
      const roster = students.length ? students : await fetchRoster();

      const { monthsAxis, headers } = buildMonthsAxis(acadYear, mode);
      const monthsFetch = monthsAxis.map(a => ({ y:a.y, m:a.m }));
      const map = await fetchPhysicalByMonths(monthsFetch);

      const rows = roster.map(st => {
        const sid = Number(st.id);
        const recs = (map.get(sid) || []).slice();

        const trendWeight = monthsAxis.map(ax => {
          const hit = recs.filter(r => isInYearMonth(r, ax.y, ax.m));
          if (!hit.length) return null;
          return Number(hit[hit.length - 1].weight_kg ?? null);
        });
        const trendHeight = monthsAxis.map(ax => {
          const hit = recs.filter(r => isInYearMonth(r, ax.y, ax.m));
          if (!hit.length) return null;
          return Number(hit[hit.length - 1].height_cm ?? null);
        });
        const trendBMI = monthsAxis.map((_, i) => {
          const w = trendWeight[i], h = trendHeight[i];
          return (w == null || h == null) ? null : calcBMI(w, h);
        });

        const cells = {};
        headers.forEach(h => { cells[h.key] = pickCellByHeader(recs, h.key, acadYear); });

        return {
          id: sid,
          number: st.number,
          fullname: st.fullname,
          cells,
          trend: {
            months: monthsAxis.map(ax => ax.label),
            weight: trendWeight,
            height: trendHeight,
            bmi: trendBMI,
          }
        };
      });

      setSheet({ headers, rows, monthsAxis });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { refresh(); /* eslint-disable-next-line */ }, [className, acadYear, mode]);

  const exportCSV = () => {
    const headers = ["เลขที่", "ชื่อ - สกุล"];
    sheet.headers.forEach(h => {
      headers.push(`${h.label} น้ำหนัก(กก.)`);
      headers.push(`${h.label} ส่วนสูง(ซม.)`);
      headers.push(`${h.label} ศีรษะ(ซม.)`);
      headers.push(`${h.label} BMI`);
    });

    const rows = sheet.rows.map(r => {
      const line = [r.number, r.fullname];
      sheet.headers.forEach(h => {
        const c = r.cells[h.key];
        if (!c) line.push("", "", "", "");
        else line.push(c.weight_kg ?? "", c.height_cm ?? "", c.head_circum_cm ?? "", c.bmi ?? "");
      });
      return line;
    });

    const csv = [headers, ...rows].map(row =>
      row.map(s => {
        const t = String(s ?? "");
        return /[",\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
      }).join(",")
    ).join("\r\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `physical-summary-${className}-${acadYear}-${mode}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const openTrend = (row) => {
    const axis = sheet.monthsAxis.map(ax => `${ax.m}/${String(ax.y).slice(-2)}`);
    const makeValues = (arr) => axis.map((lb, i)=>({ x: i, xLabel: lb, y: arr[i] }));
    const series = [
      { label: "น้ำหนัก(กก.)", color: "#22c55e", values: makeValues(row.trend.weight) },
      { label: "ส่วนสูง(ซม.)", color: "#a855f7", values: makeValues(row.trend.height) },
      { label: "BMI",          color: "#0ea5e9", values: makeValues(row.trend.bmi) },
    ];
    setModal({ open:true, student: row, series });
  };

  return (
    <div className="td-layout">
      <SidebarTeacher  />

      <main className="td-main">
        <div className="topbar">
          <span className="badge">Teacher</span>
          <div className="top-actions">
            <button className="btn logout" onClick={() => { localStorage.clear(); navigate("/"); }}>
              <FiLogOut /> ออกจากระบบ
            </button>
          </div>
        </div>

        <div className="section-head">
          <div>
            <h2>สรุปพัฒนาการร่างกาย — {className}</h2>
            <p className="muted">ปีการศึกษา: {acadYear} · โหมด: {mode === "term" ? "ตามเทอม" : "จุดรายเดือน"}</p>
          </div>
          <div className="tools">

            <div className="date-wrap">
              <label><FiCalendar /> ปีการศึกษา</label>
              <input
                type="number" min="2000" max="2100"
                value={acadYear}
                onChange={(e)=>setAcadYear(Number(e.target.value||new Date().getFullYear()))}
                style={{ width: 120 }}
              />
            </div>

            <div className="date-wrap">
              <label>โหมดสรุป</label>
              <select value={mode} onChange={(e)=>setMode(e.target.value)} style={{ height: 36 }}>
                <option value="term">ตามเทอมโรงเรียน</option>
                <option value="snapshot">จุดรายเดือน (มิ.ย./ก.ย./ธ.ค./ก.พ.)</option>
              </select>
            </div>

            <button className="btn small" onClick={refresh}><FiRefreshCw /> รีเฟรช</button>

            <Link className="btn small" to={`/physical/${encodeURIComponent(className)}?date=${getLocalISODate()}`}>
              หน้าบันทึก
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
                  <th style={{width:80}}>เลขที่</th>
                  <th style={{minWidth:240}}>ชื่อ - สกุล</th>
                  {sheet.headers.map(h => (
                    <th key={h.key} style={{minWidth:190, textAlign:"left"}}>{h.label}<span className="muted" style={{fontSize:12, marginLeft:6}}>(นน./สูง/ศีรษะ/BMI)</span></th>
                  ))}
                  <th style={{width:180, textAlign:"center"}}>เทรนด์ BMI</th>
                  <th style={{width:110}}></th>
                </tr>
              </thead>
              <tbody>
                {filtered.length ? filtered.map(row => (
                  <tr key={row.id}>
                    <td>{row.number}</td>
                    <td>{row.fullname}</td>
                    {sheet.headers.map(h => {
                      const c = row.cells[h.key];
                      return (
                        <td key={h.key}>
                          {c ? (
                            <div style={{lineHeight:1.2}}>
                              <div>นน. {c.weight_kg ?? "—"}</div>
                              <div>สูง {c.height_cm ?? "—"}</div>
                              <div>ศีรษะ {c.head_circum_cm ?? "—"}</div>
                              <div><b>BMI</b> {c.bmi ?? "—"}</div>
                            </div>
                          ) : <span className="muted">—</span>}
                        </td>
                      );
                    })}
                    <td style={{ textAlign:"center" }}>
                      <Sparkline data={row.trend.bmi} title="BMI trend" />
                    </td>
                    <td>
                      <button className="btn small" onClick={()=>openTrend(row)}><FiTrendingUp /> ดูกราฟ</button>
                    </td>
                  </tr>
                )) : (
                  <tr><td colSpan={sheet.headers.length + 4} style={{textAlign:"center", color:"#94a3b8"}}>ไม่พบข้อมูล</td></tr>
                )}
              </tbody>
            </table>
          )}
        </div>
      </main>

      <TrendModal
        open={modal.open}
        onClose={()=>setModal({open:false, student:null, series:[]})}
        student={modal.student}
        series={modal.series}
      />
    </div>
  );
}
