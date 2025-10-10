// src/pages/GameMonthly.jsx
import React, { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { FiCalendar, FiLogOut } from "react-icons/fi";
import api from "../services/api";
import "./TeacherDashboard.css";

export default function GameMonthly(){
  const { className } = useParams();
  const qs = new URLSearchParams(useLocation().search);
  const [monthVal,setMonthVal] = useState(qs.get("month") || new Date().toISOString().slice(0,7));
  const [data,setData] = useState({ total_days:0, summary:[] });
  const navigate = useNavigate();

  const fetchMonthly = async (ym=monthVal)=>{
    const [y,m] = ym.split("-").map(Number);
    const res = await api.get("/games/summary",{ params:{ year:y, month:m, class: className }});
    const d = res.data || { total_days:0, summary:[] };
    d.summary = d.summary.slice().sort((a,b)=>(a.number??0)-(b.number??0));
    setData(d);
  };

  useEffect(()=>{ fetchMonthly(); },[className]);

  return (
    <div className="td-layout">
      <aside className="td-sidebar">
        <div className="brand">SMART KID</div>
        <nav className="nav">
          <Link to={`/games/${encodeURIComponent(className)}?date=${monthVal}-01`} className="nav-item">ย้อนกลับ (รายวัน)</Link>
        </nav>
      </aside>

      <main className="td-main">
        <div className="topbar">
          <span className="badge">Teacher</span>
          <div className="top-actions"><button className="btn logout" onClick={()=>{ localStorage.clear(); navigate("/"); }}><FiLogOut/> ออกจากระบบ</button></div>
        </div>

        <div className="section-head">
          <div>
            <h2>สรุปเกมการศึกษา — {className}</h2>
            <p className="muted">เดือน: {monthVal} · มีการบันทึก {data.total_days} วัน</p>
          </div>
          <div className="tools">
            <div className="date-wrap"><label><FiCalendar/> เดือน</label>
              <input type="month" value={monthVal} onChange={e=>{ setMonthVal(e.target.value); fetchMonthly(e.target.value); }} />
            </div>
          </div>
        </div>

        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th style={{width:80}}>เลขที่</th>
                <th>ชื่อ - สกุล</th>
                <th style={{width:140, textAlign:"right"}}>วันที่บันทึก</th>
                <th style={{width:160, textAlign:"right"}}>เฉลี่ย: เข้าใจเกม</th>
                <th style={{width:160, textAlign:"right"}}>เฉลี่ย: ถูกต้อง</th>
                <th style={{width:180, textAlign:"right"}}>เฉลี่ย: รอคอย/เก็บของ</th>
              </tr>
            </thead>
            <tbody>
              {data.summary.length ? data.summary.map(r=>(
                <tr key={r.student_id}>
                  <td>{r.number}</td>
                  <td>{r.fullname}</td>
                  <td style={{textAlign:"right"}}>{r.days} / {data.total_days}</td>
                  <td style={{textAlign:"right"}}>{r.avg_under.toFixed(2)}</td>
                  <td style={{textAlign:"right"}}>{r.avg_correct.toFixed(2)}</td>
                  <td style={{textAlign:"right"}}>{r.avg_tidy.toFixed(2)}</td>
                </tr>
              )) : (
                <tr><td colSpan={6} style={{textAlign:"center",color:"#94a3b8"}}>ไม่มีข้อมูล</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  );
}
