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
.col-date { width: 90px; text-align:center; }
.col-beh  { width: auto; }
.col-fix  { width: 200px; }

/* ลายเซ็น */
.sign-row { display:flex; justify-content:flex-end; gap:40px; margin-top:10px; }
.sign { text-align:center; min-width:220px; }
.sign .line { height:56px; border-bottom:1px dashed #888; margin-bottom:4px; }

/* ปุ่ม */
.toolbar { display:flex; gap:8px; justify-content:flex-end; margin-bottom:8px; }
.btn { border:1px solid #e2e8f0; border-radius:8px; background:#f8fafc; padding:6px 10px; cursor:pointer; font-size:12px; }
.btn:hover { background:#eef2ff; }
`;

const PAGE_ROWS = 26;

export default function BehaviorReport(){
  const { className } = useParams();
  const qs = new URLSearchParams(useLocation().search);
  const navigate = useNavigate();

  const year = Number(qs.get("year") || new Date().getFullYear());
  const term = Number(qs.get("term") || 1);
  const wholeYear = Number(qs.get("wholeYear") || 0) === 1;
  const limit = Number(qs.get("limit") || 200);

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const yearBE = year + 543;

  useEffect(()=>{
    const load = async ()=>{
      setLoading(true);
      try{
        let data = [];
        if (wholeYear) {
          const [r1, r2] = await Promise.all([
            api.get("/behavior/term", { params:{ class: className, year, term: 1 } }),
            api.get("/behavior/term", { params:{ class: className, year, term: 2 } }),
          ]);
          data = [...(r1.data?.records||[]), ...(r2.data?.records||[])];
        } else {
          const r = await api.get("/behavior/term", { params:{ class: className, year, term } });
          data = r.data?.records || [];
        }

        data.sort((a,b)=>(a.number??0)-(b.number??0));
        const limited = data.slice(0, limit);
        setRows(limited);
      } catch(e){
        console.error(e);
        setRows([]);
      } finally {
        setLoading(false);
      }
    };
    load();
  },[className, year, term, wholeYear, limit]);

  const goBack = () => {
    if (window.history.length > 2) navigate(-1);
    else navigate(`/behavior/${encodeURIComponent(className||"")}`);
  };

  const fmtDate = (iso)=>{
    if(!iso) return "";
    const d = new Date(iso);
    if(isNaN(d.getTime())) return "";
    const dd = String(d.getDate()).padStart(2,"0");
    const mm = String(d.getMonth()+1).padStart(2,"0");
    const yyyy = d.getFullYear() + 543;
    return `${dd}/${mm}/${yyyy}`;
  };

  const filled = useMemo(()=>{
    const list = rows.map((x,i)=>({
      no: i+1,
      name: x.fullname ?? "",
      date: fmtDate(x.date ?? x.bdate ?? x.created_at),
      behavior: x.behavior ?? "",
      intervention: x.intervention ?? "",
    }));
    const blank = Math.max(0, PAGE_ROWS - list.length);
    for(let i=0;i<blank;i++){
      list.push({ no:list.length+1, name:"", date:"", behavior:"", intervention:"" });
    }
    return list;
  },[rows]);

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
        <div className="big">แบบสังเกตพฤติกรรมนักเรียน</div>
        <div className="mid">ประจำปีการศึกษา {yearBE}</div>
      </div>

      {/* ตาราง */}
      <table className="tbl">
        <thead>
          <tr>
            <th className="col-no">ที่</th>
            <th className="col-name">ชื่อ - สกุล</th>
            <th className="col-date">วันเดือนปี</th>
            <th className="col-beh">พฤติกรรมที่แสดงออก</th>
            <th className="col-fix">แนวทางอบรม/แก้ไข</th>
          </tr>
        </thead>
        <tbody>
          {loading ? (
            <tr><td colSpan={5} style={{padding:"10px"}}>กำลังโหลด…</td></tr>
          ) : filled.length ? (
            filled.map((r)=>(
              <tr key={r.no}>
                <td>{r.no}</td>
                <td style={{textAlign:"left",paddingLeft:"6px"}}>{r.name}</td>
                <td>{r.date}</td>
                <td>{r.behavior}</td>
                <td>{r.intervention}</td>
              </tr>
            ))
          ) : (
            <tr><td colSpan={5} style={{padding:"10px",color:"#64748b"}}>ไม่พบข้อมูล</td></tr>
          )}
        </tbody>
      </table>

      {/* ลายเซ็น */}
      <div className="sign-row">
        <div className="sign">
          <div className="line" />
          <div>(ผู้บันทึก)</div>
        </div>
      </div>
    </div>
  );
}
