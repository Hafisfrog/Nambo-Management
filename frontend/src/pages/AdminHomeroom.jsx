import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../services/api";
import "./AdminDashboard.css";

const CLASS_LEVELS = ["บริบาล 1","บริบาล 2","บริบาล 3"];

const defaultAcademic = () => {
  const d = new Date();
  const m = d.getMonth()+1, y = d.getFullYear();
  // เทอม 1: พ.ค.–ต.ค. / เทอม 2: พ.ย.–มี.ค. / เม.ย.=เทอม2 ของปีก่อน
  if (m>=5 && m<=10) return {year:y, term:1};
  if (m===4)         return {year:y-1, term:2};
  return {year: (m>=11?y:y-1), term:2};
};

export default function AdminHomeroom(){
  const nav = useNavigate();
  const def = defaultAcademic();
  const [year, setYear] = useState(def.year);
  const [term, setTerm] = useState(def.term);
  const [teachers,setTeachers] = useState([]); // [{id,name,email}]
  const [rows,setRows] = useState([]);         // [{class_level, teacher:{id,name,...}}]
  const [savingKey,setSavingKey] = useState(null);
  const [loading,setLoading] = useState(false);

  // map ง่าย ๆ สำหรับแสดงผล
  const mapByClass = useMemo(()=>{
    const m = {};
    CLASS_LEVELS.forEach(c=> m[c] = null);
    rows.forEach(r=> m[r.class_level] = r.teacher || null);
    return m;
  }, [rows]);

  const fetchAll = async (yy = year, tt = term) => {
    setLoading(true);
    try{
      const [tres, hres] = await Promise.all([
        api.get("/homerooms/teachers"),
        api.get("/homerooms", { params:{ year:yy, term:tt } }),
      ]);
      setTeachers(tres.data || []);
      setRows(hres.data?.rows || []);
    } finally { setLoading(false); }
  };

  useEffect(()=>{ fetchAll(); },[]);
  useEffect(()=>{ fetchAll(year, term); },[year, term]);

  const setTeacher = async (classLevel, teacherId) =>{
    try{
      setSavingKey(classLevel);
      await api.post("/homerooms", { year, term, class_level: classLevel, teacher_id: Number(teacherId) });
      await fetchAll();
    } catch(e){
      alert(e?.response?.data?.message || "บันทึกไม่สำเร็จ");
    } finally {
      setSavingKey(null);
    }
  };

  const removeAssign = async (id) => {
    if(!window.confirm("ลบการกำหนดห้องนี้?")) return;
    try{
      await api.delete(`/homerooms/${id}`);
      await fetchAll();
    } catch(e){
      alert(e?.response?.data?.message || "ลบไม่สำเร็จ");
    }
  };

  const logout = ()=>{ localStorage.clear(); nav("/"); };

  return (
    <div className="ad-layout">
      <aside className="ad-sidebar">
        <div className="brand">SMART KID</div>
        <nav className="nav">
          <Link to="/admin-dashboard" className="nav-item">แดชบอร์ด</Link>
          <div className="nav-item selected">ครูประจำชั้น</div>
        </nav>
      </aside>

      <main className="ad-main">
        <div className="topbar">
          <span className="badge">Admin</span>
          <div className="top-actions">
            <button className="btn logout" onClick={logout}>ออกจากระบบ</button>
          </div>
        </div>

        <div className="section-head">
          <div>
            <h2>กำหนดครูประจำชั้น</h2>
            <p className="muted">ปีการศึกษา {year} · เทอม {term}</p>
          </div>
          <div style={{display:"flex", gap:10, alignItems:"center", flexWrap:"wrap"}}>
            <label>ปี</label>
            <input type="number" min="2000" max="2100" value={year} onChange={e=>setYear(Number(e.target.value||def.year))} style={{width:110}} />
            <label>เทอม</label>
            <select value={term} onChange={e=>setTerm(Number(e.target.value))}>
              <option value={1}>1</option>
              <option value={2}>2</option>
            </select>
            <button className="btn" onClick={()=>fetchAll(year,term)}>รีเฟรช</button>
          </div>
        </div>

        <div className="table-wrap">
          {loading ? <div className="loading">กำลังโหลด...</div> : (
            <table className="table">
              <thead>
                <tr>
                  <th style={{width:160}}>ชั้น</th>
                  <th>ครูประจำชั้น</th>
                  <th style={{width:220, textAlign:"right"}}>จัดการ</th>
                </tr>
              </thead>
              <tbody>
                {CLASS_LEVELS.map(cls=>{
                  const assigned = rows.find(r=>r.class_level===cls);
                  const currentTeacherId = assigned?.teacher?.id || "";

                  return (
                    <tr key={cls}>
                      <td>{cls}</td>
                      <td>
                        <select
                          value={currentTeacherId}
                          onChange={e=>setTeacher(cls, e.target.value)}
                          disabled={!!savingKey}
                        >
                          <option value="">— เลือกครู —</option>
                          {teachers.map(t => (
                            <option key={t.id} value={t.id}>{t.name} ({t.email})</option>
                          ))}
                        </select>
                      </td>
                      <td style={{textAlign:"right"}}>
                        {assigned ? (
                          <button className="btn danger small" onClick={()=>removeAssign(assigned.id)}>
                            ลบการกำหนด
                          </button>
                        ) : (
                          <span style={{color:"#94a3b8"}}>ยังไม่กำหนด</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </main>
    </div>
  );
}
