// src/pages/Reports/MilkMonthlyReport.jsx
import React, { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import api from "../../services/api";

const styles = `
@media print{
  .milkrep .no-print{ display:none !important; }
  @page{ size: A4 landscape; margin: 10mm 10mm 12mm 10mm; }
  html, body{ background:#fff; }
}
.milkrep{
  max-width: 1040px;
  margin: 12px auto;
  background:#fff;
  color:#111827;
  font: 12px/1.25 "TH Sarabun New","Sarabun",Tahoma,Arial,sans-serif;
}
.milkrep *{ box-sizing:border-box; }

/* toolbar */
.milkrep .toolbar{ display:flex; gap:8px; justify-content:flex-end; margin-bottom:8px; }
.milkrep .btn{ border:1px solid #e2e8f0; border-radius:8px; background:#f8fafc; padding:6px 10px; cursor:pointer; font-size:12px; }
.milkrep .btn:hover{ background:#eef2ff; }

/* header */
.milkrep .head{ text-align:center; margin-bottom:6px; }
.milkrep .title{ font-size:18px; font-weight:700; }
.milkrep .sub{ color:#374151; }
.milkrep .meta{ color:#6b7280; margin-top:2px; }

/* table */
.milkrep table{ border-collapse:collapse; table-layout:fixed; width:100%; background:#fff; }
.milkrep th, .milkrep td{ border:1px solid #000; padding:4px; vertical-align:middle; background:#fff; }
.milkrep thead th{ font-weight:700; text-align:center; }
.milkrep .col-no{ width:36px; text-align:center; }
.milkrep .col-name{ width:210px; }
.milkrep .col-sum{ width:80px; text-align:center; }

/* day cells: small squares */
.milkrep .day-cell{ text-align:center; font-weight:700; font-size:11px; height:18px; }
.milkrep .mark-p{ color:#065f46; }   /* ดื่ม */
.milkrep .mark-a{ color:#991b1b; }   /* ไม่ดื่ม */
.milkrep .mark-u{ color:#9ca3af; }   /* ยังไม่บันทึก */

/* outer thick border */
.milkrep thead tr:first-child th{ border-top:2px solid #000; }
.milkrep tbody tr:last-child td{ border-bottom:2px solid #000; }
.milkrep tr th:first-child, .milkrep tr td:first-child{ border-left:2px solid #000; }
.milkrep tr th:last-child, .milkrep tr td:last-child{ border-right:2px solid #000; }

/* legend & footer */
.milkrep .legend{ margin:6px 0 0; color:#64748b; font-size:12px; }
.milkrep .foot{ display:flex; justify-content:space-between; gap:16px; margin-top:10px; }
.milkrep .sign{ text-align:right; flex:1; }
.milkrep .sign-line{ display:inline-block; width:260px; height:48px; border-bottom:1px dashed #888; }
`;

// helper
const DOW_TH = ["อา","จ","อ","พ","พฤ","ศ","ส"];
const getDow = (y,m,d) => DOW_TH[new Date(y, m-1, d).getDay()];

export default function MilkMonthlyReport(){
  const { className } = useParams();
  const qs = new URLSearchParams(useLocation().search);
  const navigate = useNavigate();

  const month = qs.get("month"); // YYYY-MM
  const [loading, setLoading] = useState(true);
  const [days, setDays] = useState([]);          // [1..N]
  const [students, setStudents] = useState([]);  // [{number, fullname, statuses:[]}]
  const [recordedSet, setRecordedSet] = useState(new Set());

  const [yy, mm] = useMemo(() => {
    const [y, m] = (month || "").split("-").map(Number);
    return [y || new Date().getFullYear(), m || (new Date().getMonth()+1)];
  }, [month]);

  const titleBE = useMemo(() => (yy + 543), [yy]);

  useEffect(() => {
    let alive = true;
    const load = async () => {
      setLoading(true);
      try{
        const res = await api.get("/milk/monthly-grid", { params:{ year: yy, month: mm, class: className }});
        const d = res.data || {};
        const _days = Array.isArray(d.days) ? d.days : [];
        const _rows = Array.isArray(d.students) ? d.students : [];
        const _recSet = new Set();
        (Array.isArray(d.totals) ? d.totals : []).forEach(t => {
          const p = Number(t?.present||0), a = Number(t?.absent||0);
          if (p + a > 0) _recSet.add(Number(t.day));
        });

        const fixed = _rows.map(r => ({
          number: r.number,
          fullname: r.fullname,
          statuses: _days.map((_,i)=> (r.statuses||[])[i] || "")
        })).sort((a,b)=>(a.number??0)-(b.number??0));

        if (!alive) return;
        setDays(_days);
        setStudents(fixed);
        setRecordedSet(_recSet);
      } finally {
        if (alive) setLoading(false);
      }
    };
    load();
    return () => { alive = false; };
  }, [className, yy, mm]);

  const dayHeaders = useMemo(() => {
    return days.map(d => ({
      d,
      label: `${getDow(yy, mm, d)} ${d}`
    }));
  }, [days, yy, mm]);

  const calcRowSums = (st) => {
    let P = 0, A = 0;
    st.statuses.forEach((v, i) => {
      const d = Number(days[i]);
      if (!recordedSet.has(d)) return;
      if (v === "present") P++;
      else if (v === "absent") A++;
    });
    return { P, A };
  };

  const goBack = () => {
    if (window.history.length > 2) navigate(-1);
    else navigate(`/milk/${encodeURIComponent(className || "")}?date=${month ? month+"-01" : ""}`);
  };

  return (
    <div className="milkrep">
      <style>{styles}</style>

      {/* toolbar */}
      <div className="toolbar no-print">
        <button className="btn" onClick={goBack}>ย้อนกลับหน้าบันทึก</button>
        <button className="btn" onClick={()=>window.print()}>พิมพ์</button>
      </div>

      {/* header */}
      <div className="head">
        <div className="title">แบบบันทึกการดื่มนมประจำเดือน</div>
        <div className="sub">ศูนย์พัฒนาเด็กเล็กบ้านใหม่ปอ</div>
        <div className="meta">
          เดือน {month || "-"} · พ.ศ. {titleBE} · ชั้น {decodeURIComponent(className || "")}
        </div>
      </div>

      {/* legend */}
      <div className="legend">สัญลักษณ์: <b className="mark-p">✓</b> ดื่ม · <b className="mark-a">×</b> ไม่ดื่ม · <span className="mark-u">—</span> ยังไม่บันทึก</div>

      {/* table */}
      <table>
        <thead>
          <tr>
            <th className="col-no">ที่</th>
            <th className="col-name">ชื่อ - สกุล</th>
            {dayHeaders.map(h => (
              <th key={h.d} title={h.label}>{h.d}</th>
            ))}
            <th className="col-sum">รวม</th>
          </tr>
        </thead>
        <tbody>
        {loading ? (
          <tr><td colSpan={2 + days.length + 1} style={{ textAlign:"center", color:"#64748b", padding:"10px" }}>กำลังโหลด…</td></tr>
        ) : students.length ? (
          students.map((st, idx) => {
            const { P, A } = calcRowSums(st);
            return (
              <tr key={idx}>
                <td className="col-no">{st.number}</td>
                <td className="col-name">{st.fullname}</td>
                {st.statuses.map((v,i) => {
                  const d = Number(days[i]);
                  const recorded = recordedSet.has(d);
                  let mark = <span className="mark-u">—</span>;
                  if (recorded) {
                    if (v === "present") mark = <span className="mark-p">✓</span>;
                    else if (v === "absent") mark = <span className="mark-a">×</span>;
                    else mark = <span className="mark-a" style={{opacity:.2}}>·</span>;
                  }
                  return <td key={i} className="day-cell">{mark}</td>;
                })}
                <td className="col-sum">{P} / {A}</td>
              </tr>
            );
          })
        ) : (
          <tr><td colSpan={2 + days.length + 1} style={{ textAlign:"center", color:"#94a3b8", padding:"10px" }}>ไม่พบข้อมูล</td></tr>
        )}
        </tbody>
      </table>

      <div className="foot">
        <div />
        <div className="sign">
          <span className="sign-line" /><br />
          (ผู้บันทึก)
        </div>
      </div>
    </div>
  );
}
