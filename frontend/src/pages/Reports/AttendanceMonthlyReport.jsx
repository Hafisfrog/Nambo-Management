import React, { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import api from "../../services/api";

// ===== helpers =====
const toBE = y => y + 543;
const TH_MONTH = {
  "01":"มกราคม", "02":"กุมภาพันธ์", "03":"มีนาคม", "04":"เมษายน", "05":"พฤษภาคม",
  "06":"มิถุนายน", "07":"กรกฎาคม", "08":"สิงหาคม", "09":"กันยายน", "10":"ตุลาคม",
  "11":"พฤศจิกายน", "12":"ธันวาคม"
};
const monthsOfTerm = (yearCE, term) =>
  term === 1
    ? [`${yearCE}-05`,`${yearCE}-06`,`${yearCE}-07`,`${yearCE}-08`,`${yearCE}-09`,`${yearCE}-10`]
    : [`${yearCE}-11`,`${yearCE}-12`,`${yearCE+1}-01`,`${yearCE+1}-02`,`${yearCE+1}-03`];

const css = `
@media print {
  .no-print { display:none !important; }
  @page { size: A4 portrait; margin: 10mm; }
}
.sheet {
  max-width: 730px; margin: 12px auto; background:#fff;
  font: 13px/1.25 "TH Sarabun New","Sarabun",Tahoma,Arial,sans-serif; color:#111827;
}
/* header */
.form-head { text-align:center; margin-bottom:8px; }
.form-head .big { font-size:20px; font-weight:700; }
.form-head .row { display:flex; justify-content:space-between; gap:12px; margin-top:4px; }
.form-head .line { border-bottom:1px dotted #64748b; min-width:160px; display:inline-block; }
/* toolbar */
.toolbar { display:flex; gap:8px; justify-content:flex-end; margin-bottom:8px; }
.btn { border:1px solid #e2e8f0; border-radius:8px; background:#f8fafc; padding:6px 10px; cursor:pointer; font-size:12px; }
.btn:hover{ background:#eef2ff; }
/* table */
.tbl { width:100%; border-collapse:collapse; table-layout:fixed; border:1px solid #000; }
.tbl th, .tbl td { border:1px solid #000; padding:4px 4px; text-align:center; }
.tbl thead th{ background:#fdfdfd; font-weight:700; }
.tbl th:first-child, .tbl td:first-child { border-left:2px solid #000; }
.tbl th:last-child,  .tbl td:last-child  { border-right:2px solid #000; }
.tbl tr:first-child th { border-top:2px solid #000; }
.tbl tr:last-child  td { border-bottom:2px solid #000; }

.col-no   { width:34px; }
.col-name { width:220px; text-align:left !important; padding-left:6px; }
.col-note { width:120px; }
.sub3 { display:grid; grid-template-columns: repeat(3,1fr); gap:0; }
.sub3 > div { border-left:1px solid #000; }
.sub3 > div:first-child{ border-left:0; }
.vert { writing-mode: vertical-rl; transform: rotate(180deg); white-space:nowrap; font-size:11px; }
.legend { color:#64748b; font-size:12px; margin-top:4px; }
/* footer sign */
.sign-row { display:flex; justify-content:flex-end; gap:40px; margin-top:10px; }
.sign { text-align:center; min-width:220px; }
.sign .line { height:56px; border-bottom:1px dashed #888; margin-bottom:4px; }
`;

export default function AttendanceTermReport(){
  const { className } = useParams();
  const qs = new URLSearchParams(useLocation().search);
  const navigate = useNavigate();

  // expect ?year=2025&term=1 (ปี ค.ศ.)
  const yearCE = Number(qs.get("year") || new Date().getFullYear());
  const term = Number(qs.get("term") || 1);
  const months = useMemo(()=>monthsOfTerm(yearCE, term), [yearCE, term]);

  const [students, setStudents] = useState([]); // [{id,number,fullname}]
  // counts[studentId][ym] = {present, absent, leave}
  const [counts, setCounts] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(()=>{
    const load = async ()=>{
      setLoading(true);
      try{
        // แนะนำ backend endpoint นี้ (จะเขียนตัวอย่างด้านล่าง)
        // shape: { students:[...], months:[...], counts:{ "8": { "2025-05":{present:5,absent:0,leave:1}, ... } } }
        const { data } = await api.get("/reports/attendance-grid", {
          params: { class: className, year: yearCE, term }
        });
        setStudents((data?.students||[]).slice().sort((a,b)=>(a.number??0)-(b.number??0)));
        setCounts(data?.counts||{});
      } catch(e){
        // ถ้ายังไม่มี endpoint ให้คืนตารางเปล่าไว้ก่อน
        setStudents([]);
        setCounts({});
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [className, yearCE, term]);

  const goBack = () => {
    // หน้าบันทึกเช็คมาเรียนของครู (สมมุติ path /attendance/:className)
    if (window.history.length > 2) navigate(-1);
    else navigate(`/attendance/${encodeURIComponent(className)}`);
  };

  return (
    <div className="sheet">
      <style>{css}</style>

      <div className="toolbar no-print">
        <button className="btn" onClick={goBack}>ย้อนกลับหน้าบันทึก</button>
        <button className="btn" onClick={()=>window.print()}>พิมพ์</button>
      </div>

      <div className="form-head">
        <div className="big">สรุปยอดประจำเดือน</div>
        <div>ภาคเรียนที่ {term}</div>
        <div className="row">
          <div>ชั้น <span className="line">{className || "–"}</span></div>
          <div>พ.ศ. <span className="line">{toBE(yearCE)}</span></div>
        </div>
        <div className="legend">แยกตามเดือนในภาคเรียน • มา / ขาด / ลา (ตัวเลขเป็นจำนวนครั้ง)</div>
      </div>

      <table className="tbl">
        <thead>
          <tr>
            <th className="col-no" rowSpan={2}>เลขที่</th>
            <th className="col-name" rowSpan={2}>ชื่อ - สกุล</th>
            {months.map(ym=>{
              const m = TH_MONTH[ym.slice(5,7)];
              return (
                <th key={ym} colSpan={3}>{m}</th>
              );
            })}
            <th className="col-note" rowSpan={2}>หมายเหตุ</th>
          </tr>
          <tr>
            {months.map(ym=>(
              <React.Fragment key={ym}>
                <th>มา</th><th>ข</th><th>ลา</th>
              </React.Fragment>
            ))}
          </tr>
        </thead>
        <tbody>
          {loading ? (
            <tr><td colSpan={2 + months.length*3 + 1} style={{padding:"10px"}}>กำลังโหลด…</td></tr>
          ) : students.length ? (
            students.map((s, idx)=>(
              <tr key={s.id}>
                <td>{s.number ?? idx+1}</td>
                <td>{s.fullname}</td>
                {months.map(ym=>{
                  const c = counts?.[s.id]?.[ym] || {present:0, absent:0, leave:0};
                  return (
                    <React.Fragment key={ym}>
                      <td>{c.present||0}</td>
                      <td>{c.absent||0}</td>
                      <td>{c.leave||0}</td>
                    </React.Fragment>
                  );
                })}
                <td></td>
              </tr>
            ))
          ) : (
            <tr><td colSpan={2 + months.length*3 + 1} style={{padding:"10px", color:"#64748b"}}>ไม่พบข้อมูล</td></tr>
          )}
        </tbody>
      </table>

      <div className="sign-row">
        <div className="sign">
          <div className="line" />
          <div>ผู้รับผิดชอบงานการศึกษา</div>
        </div>
      </div>
    </div>
  );
}
