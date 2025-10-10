import React, { useEffect, useMemo, useState } from "react";
import { useParams, useLocation, useNavigate } from "react-router-dom";
import api from "../../services/api";

const css = `
@media print {
  .no-print { display:none !important; }
  @page { size: A4 portrait; margin: 10mm 10mm 12mm 10mm; }
  html, body { background:#fff; }
}

.sheet {
  max-width: 730px;
  margin: 12px auto;
  background:#fff;
  color:#111827;
  font: 13px/1.25 "TH Sarabun New", "Sarabun", Tahoma, Arial, sans-serif;
}

/* หัวฟอร์ม */
.form-head { text-align:center; margin-bottom:8px; }
.form-head .big { font-size:20px; font-weight:700; }
.form-head .mid { font-size:18px; }
.form-head .row { display:flex; justify-content:space-between; margin-top:4px; gap:12px; }
.form-head .line { border-bottom:1px dotted #64748b; min-width:160px; display:inline-block; }
.legend { color:#64748b; font-size:12px; margin-top:4px; }

/* ตาราง */
.tbl { width:100%; border-collapse:collapse; table-layout:fixed; border:1px solid #000; }
.tbl th, .tbl td { padding:4px 4px; border:1px solid #000; text-align:center; }
.tbl thead th { font-weight:700; background:#fdfdfd; }

/* กรอบหนาเฉพาะขอบนอก */
.tbl th:first-child, .tbl td:first-child { border-left:2px solid #000; }
.tbl th:last-child, .tbl td:last-child { border-right:2px solid #000; }
.tbl tr:first-child th { border-top:2px solid #000; }
.tbl tr:last-child td { border-bottom:2px solid #000; }

/* ความกว้าง */
.col-no   { width: 34px; }
.col-name { width: 230px; text-align:left !important; padding-left:6px; }
.col-num  { width: 70px; }

/* หัวคอลัมน์แนวตั้ง */
.vert { writing-mode: vertical-rl; transform: rotate(180deg); white-space:nowrap; font-size:11px; }

/* ตัวอักษรในช่อง A/B/C (ไม่มีกรอบ) */
.letter {
  font-weight:700;
  font-size:13px;
  text-transform:uppercase;
  color:#111;
}

/* ลายเซ็น */
.sign-row { display:flex; justify-content:flex-end; gap:40px; margin-top:10px; }
.sign { text-align:center; min-width:220px; }
.sign .line { height:56px; border-bottom:1px dashed #888; margin-bottom:4px; }

/* ปุ่ม */
.toolbar { display:flex; gap:8px; justify-content:flex-end; margin-bottom:8px; }
.btn { border:1px solid #e2e8f0; border-radius:8px; background:#f8fafc; padding:6px 10px; cursor:pointer; font-size:12px; }
.btn:hover { background:#eef2ff; }
`;

const FIELDS = [
  { key: "hair",    label: "ผมและหน้าผาก" },
  { key: "ear",     label: "หู" },
  { key: "hand",    label: "มือและเล็บ" },
  { key: "foot",    label: "เท้าและเล็บเท้า" },
  { key: "mouth",   label: "ปาก ลิ้น ฟัน เหงือก" },
  { key: "nose",    label: "จมูก" },
  { key: "eye",     label: "ตา" },
  { key: "skin",    label: "ผิวหนังและใบหน้า" },
  { key: "clothes", label: "เสื้อผ้า" },
];

export default function HealthMonthlyReport(){
  const { className } = useParams();
  const qs = new URLSearchParams(useLocation().search);
  const navigate = useNavigate();

  const month = qs.get("month");
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);

  const titleMonth = useMemo(()=> month || "………………", [month]);

  useEffect(()=>{
    const load = async ()=>{
      setLoading(true);
      try{
        const { data } = await api.get("/health", { params:{ class: className, month } });
        const list = (data?.records || []).slice().sort((a,b)=>(a.number??0)-(b.number??0));
        setRows(list);
      }finally{
        setLoading(false);
      }
    };
    load();
  },[className, month]);

  const goBack = () => {
    if (window.history.length > 2) navigate(-1);
    else navigate(`/health/${encodeURIComponent(className||"")}?month=${month||""}`);
  };

  return (
    <div className="sheet">
      <style>{css}</style>

      {/* ปุ่มหน้าจอ */}
      <div className="toolbar no-print">
        <button className="btn" onClick={goBack}>ย้อนกลับหน้าบันทึก</button>
        <button className="btn" onClick={()=>window.print()}>พิมพ์</button>
      </div>

      {/* หัวฟอร์ม */}
      <div className="form-head">
        <div className="big">แบบบันทึกสุขภาพอนามัย</div>
        <div className="mid">ศูนย์พัฒนาเด็กเล็กบ้านใหม่ปอ</div>
        <div className="row">
          <div>ประจำเดือน <span className="line">{titleMonth}</span></div>
          <div>พ.ศ. <span className="line">{new Date().getFullYear()+543}</span></div>
          <div>ชั้น <span className="line">{className || "บริบาล 1"}</span></div>
        </div>
        <div className="legend">A = ดีมาก · B = ดี · C = พอใช้</div>
      </div>

      {/* ตาราง */}
      <table className="tbl">
        <thead>
          <tr>
            <th className="col-no" rowSpan={3}>ที่</th>
            <th className="col-name" rowSpan={3}>ชื่อ - สกุล</th>
            <th colSpan={2}>ภาวะการเจริญเติบโต</th>
            <th colSpan={FIELDS.length}>สุขภาพอนามัย</th>
          </tr>
          <tr>
            <th>น้ำหนัก (กก.)</th>
            <th>ส่วนสูง (ซม.)</th>
            {FIELDS.map(f => <th key={f.key}></th>)}
          </tr>
          <tr>
            <th></th>
            <th></th>
            {FIELDS.map(f => (
              <th key={f.key}><div className="vert">{f.label}</div></th>
            ))}
          </tr>
        </thead>

        <tbody>
          {loading ? (
            <tr><td colSpan={99} style={{padding:"10px"}}>กำลังโหลด…</td></tr>
          ) : rows.length ? (
            rows.map((r, i) => (
              <tr key={r.student_id ?? `${i}-${r.fullname}`}>
                <td>{r.number ?? i+1}</td>
                <td>{r.fullname}</td>
                <td>{r.weight_kg ?? ""}</td>
                <td>{r.height_cm ?? ""}</td>

                {FIELDS.map(f => (
                  <td key={f.key}>
                    <span className="letter">
                      {r[f.key] ? String(r[f.key]).toUpperCase() : ""}
                    </span>
                  </td>
                ))}
              </tr>
            ))
          ) : (
            <tr><td colSpan={99} style={{padding:"10px",color:"#64748b"}}>ไม่พบข้อมูล</td></tr>
          )}
        </tbody>
      </table>

      {/* ลายเซ็น */}
      <div className="sign-row">
        <div className="sign">
          <div className="line" />
          <div>(ผู้ตรวจ)</div>
        </div>
      </div>
    </div>
  );
}
