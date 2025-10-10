// src/pages/HealthStudentSummary.jsx
import React, { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import axios from "axios";
import { FiCalendar, FiLogOut, FiArrowLeft } from "react-icons/fi";
import SidebarTeacher from "../components/SidebarTeacher";
import "./TeacherDashboard.css";

const api = axios.create({ baseURL: "http://127.0.0.1:8000/api" });
api.interceptors.request.use((cfg) => {
  const t = localStorage.getItem("token");
  if (t) cfg.headers.Authorization = `Bearer ${t}`;
  return cfg;
});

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

const thaiMonths = ["ม.ค.","ก.พ.","มี.ค.","เม.ย.","พ.ค.","มิ.ย.","ก.ค.","ส.ค.","ก.ย.","ต.ค.","พ.ย.","ธ.ค."];

export default function HealthStudentSummary() {
  const { studentId } = useParams();
  const navigate = useNavigate();
  const qs = new URLSearchParams(useLocation().search);
  const [year, setYear] = useState(() => Number(qs.get("year")) || new Date().getFullYear());

  const [loading, setLoading] = useState(false);
  const [monthly, setMonthly] = useState([]); // [{month:'YYYY-MM', row: {...} | null}]
  const [studentName, setStudentName] = useState("");

  const logout = () => { localStorage.clear(); navigate("/"); };

  const fetchYear = async (yy = year) => {
    setLoading(true);
    try {
      const list = [];
      let nameFromFirst = "";
      for (let m = 1; m <= 12; m++) {
        const ym = `${yy}-${String(m).padStart(2,"0")}`;
        const res = await api.get("/health", { params: { month: ym } });
        const row = (res.data?.records || []).find(r => String(r.student_id) === String(studentId));
        if (row && !nameFromFirst) nameFromFirst = row.fullname || "";
        list.push({ month: ym, row: row || null });
      }
      setStudentName(nameFromFirst);
      setMonthly(list);
    } catch (e) {
      setMonthly([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchYear(); }, [studentId]); // eslint-disable-line

  const totals = useMemo(() => {
    const sum = {
      weight: [], height: [],
      fields: Object.fromEntries(FIELDS.map(f => [f.key, {A:0,B:0,C:0,blank:0}]))
    };
    monthly.forEach(({row}) => {
      if (!row) return;
      const w = parseFloat(row.weight_kg); if(!isNaN(w)) sum.weight.push(w);
      const h = parseFloat(row.height_cm); if(!isNaN(h)) sum.height.push(h);
      for (const f of FIELDS) {
        const v = (row[f.key] || "").toUpperCase();
        if (v==="A") sum.fields[f.key].A++;
        else if (v==="B") sum.fields[f.key].B++;
        else if (v==="C") sum.fields[f.key].C++;
        else sum.fields[f.key].blank++;
      }
    });
    const avg = (arr) => arr.length ? Number((arr.reduce((a,b)=>a+b,0)/arr.length).toFixed(2)) : 0;
    return {
      avgWeight: avg(sum.weight),
      avgHeight: avg(sum.height),
      fields: sum.fields
    };
  }, [monthly]);

  const onChangeYear = (e) => {
    const yy = Number(e.target.value) || new Date().getFullYear();
    setYear(yy);
    fetchYear(yy);
  };

  return (
    <div className="td-layout">
      <SidebarTeacher />
      <main className="td-main">
        <div className="topbar">
          <span className="badge">Teacher</span>
          <div className="top-actions">
            <button className="btn logout" onClick={logout}><FiLogOut/> ออกจากระบบ</button>
          </div>
        </div>

        <div className="section-head">
          <div>
            <h2>สรุปสุขภาพรายคน · {studentName || `รหัส ${studentId}`}</h2>
            <p className="muted">ปีการศึกษา (ค.ศ.)</p>
          </div>
          <div className="tools" style={{display:"flex", gap:8, alignItems:"center"}}>
            <Link className="btn" to={-1}><FiArrowLeft/> กลับ</Link>
            <div className="date-wrap">
              <label><FiCalendar/> เลือกปี</label>
              <input type="number" value={year} onChange={onChangeYear} style={{width:120}}/>
            </div>
          </div>
        </div>

        {/* ตาราง 12 เดือน */}
        <div className="table-wrap">
          {loading ? (
            <div className="loading">กำลังโหลด...</div>
          ) : (
            <table className="table compact">
              <thead>
                <tr>
                  <th style={{minWidth:80}}>เดือน</th>
                  <th style={{minWidth:80}}>น.กก.</th>
                  <th style={{minWidth:80}}>ส.ซม.</th>
                  {FIELDS.map(f => <th key={f.key} style={{minWidth:60}}>{f.label}</th>)}
                  <th style={{minWidth:200}}>บันทึกเพิ่ม</th>
                </tr>
              </thead>
              <tbody>
                {monthly.map(({month, row}) => (
                  <tr key={month}>
                    <td>{thaiMonths[Number(month.split("-")[1])-1]} {Number(month.split("-")[0])+543}</td>
                    <td>{row?.weight_kg ?? "-"}</td>
                    <td>{row?.height_cm ?? "-"}</td>
                    {FIELDS.map(f => <td key={f.key}>{row?.[f.key] ?? "-"}</td>)}
                    <td>{row?.notes ?? ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* สรุปย่อ */}
        <div className="cards" style={{marginTop:12}}>
          <div className="card"><div className="card-title">เฉลี่ย น.กก.</div><div className="card-value">{totals.avgWeight}</div></div>
          <div className="card"><div className="card-title">เฉลี่ย ส.ซม.</div><div className="card-value">{totals.avgHeight}</div></div>
        </div>

        <div className="table-wrap" style={{marginTop:12}}>
          <table className="table compact">
            <thead>
              <tr><th>หัวข้อ</th><th>A</th><th>B</th><th>C</th><th>ว่าง</th></tr>
            </thead>
            <tbody>
              {FIELDS.map(f => {
                const t = totals.fields[f.key];
                return (
                  <tr key={f.key}>
                    <td>{f.label}</td>
                    <td>{t.A}</td>
                    <td>{t.B}</td>
                    <td>{t.C}</td>
                    <td>{t.blank}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

      </main>
    </div>
  );
}
