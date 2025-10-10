import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams, useLocation } from "react-router-dom";
import { FiAperture, FiCalendar, FiLogOut } from "react-icons/fi";
import api from "../services/api";
import "./TeacherDashboard.css";

export default function CreativeMonthly(){
  const { className } = useParams();
  const navigate = useNavigate();
  const qs = new URLSearchParams(useLocation().search);
  const initMonth = qs.get("month") || new Date().toISOString().slice(0,7);

  const [monthVal, setMonthVal] = useState(initMonth);
  const [data, setData] = useState({ total_days:0, summary:[] });
  const [loading, setLoading] = useState(false);

  const fetchSummary = async (ym=monthVal)=>{
    setLoading(true);
    try{
      const [y,m] = ym.split("-").map(Number);
      const res = await api.get("/creative/summary",{ params:{ year:y, month:m, class: className }});
      const d = res.data || { total_days:0, summary:[] };
      d.summary = d.summary.slice().sort((a,b)=>(a.number??0)-(b.number??0));
      setData(d);
    }finally{
      setLoading(false);
    }
  };

  useEffect(()=>{ fetchSummary(); }, [className]);

  const logout = ()=>{ localStorage.clear(); navigate("/"); };

  return (
    <div className="td-layout">
      <aside className="td-sidebar">
        <div className="brand">SMART KID</div>
        <nav className="nav">
          <Link to="/creative" className="nav-item"><FiAperture/> เลือกชั้น</Link>
        </nav>
      </aside>

      <main className="td-main">
        <div className="topbar">
          <span className="badge">Teacher</span>
          <div className="top-actions">
            <button className="btn logout" onClick={logout}><FiLogOut/> ออกจากระบบ</button>
          </div>
        </div>

        <div className="section-head">
          <div>
            <h2>สรุปกิจกรรมสร้างสรรค์ — {className}</h2>
            <p className="muted">เดือน: {monthVal}</p>
          </div>
          <div className="tools">
            <div className="date-wrap">
              <label><FiCalendar/> เลือกเดือน</label>
              <input type="month" value={monthVal} onChange={e=>{ setMonthVal(e.target.value); fetchSummary(e.target.value); }} />
            </div>
          </div>
        </div>

        <div className="table-wrap">
          {loading ? <div className="loading">กำลังโหลด...</div> : (
            <table className="table">
              <thead>
                <tr>
                  <th style={{width:80}}>เลขที่</th>
                  <th>ชื่อ - สกุล</th>
                  <th style={{width:160, textAlign:"right"}}>เฉลี่ย ประสานสัมพันธ์</th>
                  <th style={{width:160, textAlign:"right"}}>เฉลี่ย แปลกใหม่</th>
                  <th style={{width:180, textAlign:"right"}}>เฉลี่ย อธิบายผลงาน</th>
                  <th style={{width:120, textAlign:"right"}}>เฉลี่ยรวม</th>
                  <th style={{width:120, textAlign:"right"}}>จำนวนวันที่บันทึก</th>
                </tr>
              </thead>
              <tbody>
                {data.summary.length ? data.summary.map(r=>(
                  <tr key={r.student_id}>
                    <td>{r.number}</td>
                    <td>{r.fullname}</td>
                    <td style={{textAlign:"right"}}>{r.avg_coordination}</td>
                    <td style={{textAlign:"right"}}>{r.avg_originality}</td>
                    <td style={{textAlign:"right"}}>{r.avg_expression}</td>
                    <td style={{textAlign:"right"}}>{r.avg_total}</td>
                    <td style={{textAlign:"right"}}>{r.days}</td>
                  </tr>
                )):(
                  <tr><td colSpan={7} style={{textAlign:"center",color:"#94a3b8"}}>ไม่พบข้อมูล</td></tr>
                )}
              </tbody>
            </table>
          )}
        </div>
      </main>
    </div>
  );
}
