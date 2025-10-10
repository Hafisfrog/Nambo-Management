import React, { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { FiCalendar, FiLogOut } from "react-icons/fi";
import api from "../services/api";
import "./TeacherDashboard.css";

export default function FreeMonthly() {
  const { className } = useParams();
  const navigate = useNavigate();
  const qs = new URLSearchParams(useLocation().search);
  const initMonth = qs.get("month") || new Date().toISOString().slice(0,7);

  const [monthVal, setMonthVal] = useState(initMonth);
  const [data, setData] = useState({ total_days: 0, summary: [] });
  const [loading, setLoading] = useState(false);
  const [q, setQ] = useState("");

  const filtered = useMemo(() => {
    const k = q.trim().toLowerCase();
    return (data.summary || []).filter(r =>
      String(r.fullname ?? "").toLowerCase().includes(k) ||
      String(r.number ?? "").toLowerCase().includes(k)
    );
  }, [q, data.summary]);

  const parseMonth = (ym) => {
    const [y, m] = ym.split("-").map(Number);
    return { y, m };
  };

  const fetchMonthly = async (ym = monthVal) => {
    try {
      setLoading(true);
      const { y, m } = parseMonth(ym);
      const res = await api.get("/freeplay/summary", {
        params: { year: y, month: m, class: className },
      });
      const d = res.data || { total_days: 0, summary: [] };
      d.summary = (d.summary || []).slice().sort((a,b)=>(a.number??0)-(b.number??0));
      setData(d);
    } catch (e) {
      console.warn("โหลดสรุปกิจกรรมเสรีล้มเหลว", e);
      setData({ total_days: 0, summary: [] });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchMonthly(); }, [className]);

  const logout = () => { localStorage.clear(); navigate("/"); };

  return (
    <div className="td-layout">
      <aside className="td-sidebar">
        <div className="brand">SMART KID</div>
        <nav className="nav">
          <Link to={`/freeplay/${encodeURIComponent(className)}?date=${monthVal}-01`} className="nav-item">
            ย้อนกลับ (รายวัน)
          </Link>
          <Link to="/freeplay" className="nav-item">เลือกชั้น</Link>
        </nav>
      </aside>

      <main className="td-main">
        <div className="topbar">
          <span className="badge">Teacher</span>
          <div className="top-actions">
            <button className="btn logout" onClick={logout}><FiLogOut /> ออกจากระบบ</button>
          </div>
        </div>

        <div className="section-head">
          <div>
            <h2>สรุปกิจกรรมเสรีรายเดือน — {className}</h2>
            <p className="muted">วันบันทึกในเดือนนี้: {data.total_days} วัน</p>
          </div>
          <div className="tools">
            <div className="date-wrap">
              <label><FiCalendar /> เลือกเดือน</label>
              <input type="month" value={monthVal} onChange={(e)=>{ setMonthVal(e.target.value); fetchMonthly(e.target.value); }} />
            </div>
            <input className="search" placeholder="ค้นหา: ชื่อ / เลขที่" value={q} onChange={e=>setQ(e.target.value)} />
          </div>
        </div>

        <div className="table-wrap">
          {loading ? (
            <div className="loading">กำลังโหลด...</div>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th style={{ width: 80 }}>เลขที่</th>
                  <th>ชื่อ - สกุล</th>
                  <th style={{ width: 140, textAlign: "right" }}>วันที่บันทึก</th>
                  <th style={{ width: 140, textAlign: "right" }}>เฉลี่ย ปรับตัว</th>
                  <th style={{ width: 160, textAlign: "right" }}>เฉลี่ย สื่อสารกับเพื่อน</th>
                  <th style={{ width: 200, textAlign: "right" }}>เฉลี่ย ระยะเวลาสนใจ</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length ? (
                  filtered.map(r => (
                    <tr key={r.student_id}>
                      <td>{r.number}</td>
                      <td>{r.fullname}</td>
                      <td style={{ textAlign: "right" }}>{r.days} / {data.total_days}</td>
                      <td style={{ textAlign: "right" }}>{Number(r.avg_adapt).toFixed(2)}</td>
                      <td style={{ textAlign: "right" }}>{Number(r.avg_comm).toFixed(2)}</td>
                      <td style={{ textAlign: "right" }}>{Number(r.avg_span).toFixed(2)}</td>
                    </tr>
                  ))
                ) : (
                  <tr><td colSpan={6} style={{ textAlign:"center", color:"#94a3b8" }}>ไม่พบข้อมูล</td></tr>
                )}
              </tbody>
            </table>
          )}
        </div>
      </main>
    </div>
  );
}
