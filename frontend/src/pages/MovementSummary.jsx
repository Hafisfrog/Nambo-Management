// src/pages/MovementSummary.jsx
import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams, useLocation } from "react-router-dom";
import { FiCalendar, FiLogOut } from "react-icons/fi";
import api from "../services/api";
import "./TeacherDashboard.css";

const LABEL = { A: "ดีมาก", B: "ดี", C: "พอใช้" };
const CLASS_LEVELS = ["บริบาล 1","บริบาล 2","บริบาล 3"];

export default function MovementSummary() {
  const { className } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const qMonth = new URLSearchParams(location.search).get("month");
  const [monthVal, setMonthVal] = useState(() => {
    if (qMonth) return qMonth;
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}`;
  });

  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState({
    month: monthVal,
    total_students: 0,
    recorded: 0,
    counts: {
      body_movement: { A:0, B:0, C:0 },
      gesture_follow:{ A:0, B:0, C:0 },
      fun_expression:{ A:0, B:0, C:0 },
    },
  });

  const fetchSummary = async (ym = monthVal) => {
    try {
      setLoading(true);
      const [y,m] = ym.split("-").map(Number);
      const res = await api.get("/movement/summary", {
        params: { year:y, month:m, class: className },
      });
      setStats(res.data || {});
    } catch (e) {
      console.warn("โหลดสรุปเดือนล้มเหลว", e);
      setStats({
        month: ym, total_students: 0, recorded: 0,
        counts: {
          body_movement:{A:0,B:0,C:0},
          gesture_follow:{A:0,B:0,C:0},
          fun_expression:{A:0,B:0,C:0},
        }
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(()=>{ fetchSummary(); }, [className, monthVal]);

  const pct = (n, d) => (d ? ((n/d)*100).toFixed(1) : "0.0");

  const sections = useMemo(() => ([
    { key: "body_movement",  title: "เคลื่อนไหวส่วนต่างๆ ของร่างกาย" },
    { key: "gesture_follow", title: "ทำท่าทางตามคำสั่งข้อตกลง"     },
    { key: "fun_expression", title: "กล้าแสดงออกอย่างสนุกสนาน"    },
  ]), []);

  const logout = () => { localStorage.clear(); navigate("/"); };

  return (
    <div className="td-layout">
      <aside className="td-sidebar">
        <div className="brand">SMART KID</div>
        <nav className="nav">
          <Link to="/movement" className="nav-item">ย้อนกลับ (เลือกชั้น)</Link>
        </nav>
      </aside>

      <main className="td-main">
        <div className="topbar">
          <span className="badge">Parent/Teacher</span>
          <div className="top-actions">
            <button className="btn logout" onClick={logout}>
              <FiLogOut /> ออกจากระบบ
            </button>
          </div>
        </div>

        <div className="section-head">
          <div>
            <h2>สรุปกิจกรรมเคลื่อนไหวและจังหวะ — {className}</h2>
            <p className="muted">
              เดือน: {monthVal} · นักเรียนทั้งหมด {stats.total_students} คน · บันทึกแล้ว {stats.recorded} คน
            </p>
          </div>
          <div className="tools">
            <div className="date-wrap">
              <label><FiCalendar/> เลือกเดือน</label>
              <input type="month" value={monthVal} onChange={e=>setMonthVal(e.target.value)} />
            </div>
            <button className="btn small" onClick={()=>fetchSummary()}>รีเฟรช</button>
          </div>
        </div>

        {loading ? (
          <div className="loading">กำลังโหลด...</div>
        ) : (
          <div style={{display:"grid", gridTemplateColumns:"repeat(3, 1fr)", gap:16}}>
            {sections.map(sec => {
              const c = stats.counts?.[sec.key] || {A:0,B:0,C:0};
              const denom = stats.total_students || 0;
              return (
                <div key={sec.key} className="card">
                  <div className="card-title">{sec.title}</div>
                  <table className="table" style={{marginTop:8}}>
                    <thead>
                      <tr>
                        <th>ระดับ</th>
                        <th style={{width:100, textAlign:"right"}}>คน</th>
                        <th style={{width:120, textAlign:"right"}}>%</th>
                      </tr>
                    </thead>
                    <tbody>
                      {["A","B","C"].map(k => (
                        <tr key={k}>
                          <td>{LABEL[k]}</td>
                          <td style={{textAlign:"right"}}>{c[k]}</td>
                          <td style={{textAlign:"right"}}>{pct(c[k], denom)}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
