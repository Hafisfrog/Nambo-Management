// import React, { useEffect, useMemo, useRef, useState } from "react";
// import { Link, useNavigate, useParams, useLocation } from "react-router-dom";
// import { FiCalendar, FiSave, FiSearch, FiUsers, FiLogOut } from "react-icons/fi";
// import api from "../services/api";
// import "./TeacherDashboard.css";

// const YEARS = (() => {
//   const y = new Date().getFullYear();
//   return [y - 1, y, y + 1];
// })();

// export default function PhysicalHealthClass() {
//   const { className } = useParams();
//   const nav = useNavigate();
//   const qs = new URLSearchParams(useLocation().search);
//   const initYear = Number(qs.get("year")) || new Date().getFullYear();
//   const initTerm = Number(qs.get("term")) || 1;

//   const [year, setYear] = useState(initYear);
//   const [term, setTerm] = useState(initTerm);
//   const [students, setStudents] = useState([]);
//   const [form, setForm] = useState({}); // {id: {...fields}}
//   const [q, setQ] = useState("");
//   const [loading, setLoading] = useState(true);
//   const [savingId, setSavingId] = useState(null);
//   const [savedMap, setSavedMap] = useState({});
//   const reqId = useRef(0);

//   const filtered = useMemo(() => {
//     const k = q.trim().toLowerCase();
//     if (!k) return students;
//     return students.filter(s =>
//       String(s.fullname ?? "").toLowerCase().includes(k) ||
//       String(s.number ?? "").toLowerCase().includes(k)
//     );
//   }, [q, students]);

//   const cacheKey = () => `ph:${encodeURIComponent(className)}:${year}:${term}`;
//   const getCached = () => { try { return JSON.parse(localStorage.getItem(cacheKey()) || "null"); } catch { return null; } };
//   const setCached = (m) => { try { localStorage.setItem(cacheKey(), JSON.stringify(m)); } catch {} };

//   // roster เฉพาะชั้น
//   const fetchRoster = async () => {
//     setLoading(true);
//     try {
//       const res = await api.get("/students", { params: { class: className } });
//       const list = (res.data || []).slice().sort((a,b)=>(a.number??0)-(b.number??0));
//       setStudents(list);

//       // init form จาก cache ก่อน
//       const cached = getCached() || {};
//       const init = {};
//       list.forEach(s => init[s.id] = cached[s.id] || {});
//       setForm(init);
//     } finally {
//       setLoading(false);
//     }
//   };

//   const fetchData = async (token = ++reqId.current) => {
//     if (!students.length) return;

//     // merge cache ก่อน
//     const cached = getCached();
//     if (cached) setForm(prev => ({ ...prev, ...cached }));

//     try {
//       const res = await api.get("/physical-health", {
//         params: { class: className, year, term }
//       });
//       if (token !== reqId.current) return;
//       const rows = res.data?.records || [];
//       const map = {};
//       rows.forEach(r => {
//         map[r.student_id] = {
//           dental_jun: r.dental_jun ?? null,
//           dental_sep: r.dental_sep ?? null,
//           dental_sum_t1: r.dental_sum_t1 ?? "",
//           dental_dec: r.dental_dec ?? null,
//           dental_feb: r.dental_feb ?? null,
//           dental_sum_t2: r.dental_sum_t2 ?? "",
//           immunization_t1: r.immunization_t1 ?? null,
//           immunization_t2: r.immunization_t2 ?? null,
//           immunization_note: r.immunization_note ?? "",
//           healthcheck_t1: r.healthcheck_t1 ?? null,
//           healthcheck_t2: r.healthcheck_t2 ?? null,
//           healthcheck_note: r.healthcheck_note ?? "",
//         };
//       });
//       setForm(prev => {
//         const merged = { ...prev };
//         students.forEach(s => merged[s.id] = { ...(merged[s.id]||{}), ...(map[s.id]||{}) });
//         setCached(merged);
//         return merged;
//       });
//     } catch {
//       // เงียบ ๆ ใช้ cache ไปก่อน
//     }
//   };

//   useEffect(() => { fetchRoster(); }, [className]);
//   useEffect(() => { if (students.length) fetchData(); }, [students.length, year, term]);

//   const setVal = (sid, key, value) => {
//     setForm(prev => {
//       const next = { ...prev, [sid]: { ...(prev[sid]||{}), [key]: value } };
//       setCached(next);
//       return next;
//     });
//   };

//   const boolSel = (val, onChange) => (
//     <select value={val ?? ""} onChange={e => onChange(e.target.value === "" ? null : e.target.value === "1")}>
//       <option value="">—</option>
//       <option value="1">ใช่</option>
//       <option value="0">ไม่ใช่</option>
//     </select>
//   );

//   const saveOne = async (sid) => {
//     try {
//       setSavingId(sid);
//       const r = form[sid] || {};
//       await api.post("/physical-health", {
//         student_id: sid, year, term,
//         dental_jun: r.dental_jun, dental_sep: r.dental_sep, dental_sum_t1: r.dental_sum_t1 || null,
//         dental_dec: r.dental_dec, dental_feb: r.dental_feb, dental_sum_t2: r.dental_sum_t2 || null,
//         immunization_t1: r.immunization_t1, immunization_t2: r.immunization_t2, immunization_note: r.immunization_note || null,
//         healthcheck_t1: r.healthcheck_t1, healthcheck_t2: r.healthcheck_t2, healthcheck_note: r.healthcheck_note || null,
//       });
//       setSavedMap(prev => ({ ...prev, [sid]: Date.now() }));
//       setCached(form);
//     } catch (e) {
//       alert(e?.response?.data?.message || "บันทึกไม่สำเร็จ");
//     } finally {
//       setSavingId(null);
//     }
//   };

//   const saveAll = async () => {
//     for (const s of students) {
//       // await ทีละคน (ง่ายสุด)
//       // ถ้าอยากเร็วขึ้น ทำ endpoint bulk ภายหลังได้
//       await saveOne(s.id);
//     }
//     alert("บันทึกทั้งหมดสำเร็จ");
//   };

//   const logout = () => { localStorage.clear(); nav("/"); };

//   return (
//     <div className="td-layout">
//       <aside className="td-sidebar">
//         <div className="brand">SMART KID</div>
//         <nav className="nav">
//           <Link to="/teacher-dashboard" className="nav-item"><FiUsers /> รายชื่อนักเรียน</Link>
//         </nav>
//       </aside>

//       <main className="td-main">
//         <div className="topbar">
//           <span className="badge">Teacher</span>
//           <div className="top-actions">
//             <button className="btn logout" onClick={logout}><FiLogOut /> ออกจากระบบ</button>
//           </div>
//         </div>

//         <div className="section-head">
//           <div>
//             <h2>พัฒนาการด้านร่างกาย — {className}</h2>
//             <p className="muted">ปี {year} · ภาคเรียน {term} · {students.length} คน</p>
//           </div>
//           <div className="tools">
//             <div className="search-wrap"><FiSearch />
//               <input value={q} onChange={e=>setQ(e.target.value)} placeholder="ค้นหา: ชื่อ/เลขที่" />
//             </div>
//             <div className="date-wrap">
//               <label><FiCalendar /> ปี</label>
//               <select value={year} onChange={e=>setYear(Number(e.target.value))}>
//                 {YEARS.map(y => <option key={y} value={y}>{y}</option>)}
//               </select>
//             </div>
//             <div className="date-wrap">
//               <label>ภาคเรียน</label>
//               <select value={term} onChange={e=>setTerm(Number(e.target.value))}>
//                 <option value={1}>1</option>
//                 <option value={2}>2</option>
//               </select>
//             </div>
//             <button className="btn primary small" onClick={saveAll}><FiSave /> บันทึกทั้งหมด</button>
//           </div>
//         </div>

//         <div className="table-wrap">
//           {loading ? <div className="loading">กำลังโหลด...</div> : (
//             <table className="table">
//               <thead>
//                 <tr>
//                   <th style={{width:80}}>เลขที่</th>
//                   <th>ชื่อ - สกุล</th>

//                   {/* ปากและฟัน ภาคเรียน 1 */}
//                   <th style={{width:120}}>ปาก/ฟัน มิ.ย.</th>
//                   <th style={{width:120}}>ปาก/ฟัน ก.ย.</th>
//                   <th style={{width:160}}>สรุป ป. เทอม1</th>

//                   {/* ปากและฟัน ภาคเรียน 2 */}
//                   <th style={{width:120}}>ปาก/ฟัน ธ.ค.</th>
//                   <th style={{width:120}}>ปาก/ฟัน ก.พ.</th>
//                   <th style={{width:160}}>สรุป ป. เทอม2</th>

//                   {/* ภูมิคุ้มกัน */}
//                   <th style={{width:120}}>ภูมิคุ้มกัน T1</th>
//                   <th style={{width:120}}>ภูมิคุ้มกัน T2</th>
//                   <th style={{width:180}}>หมายเหตุ(วัคซีน)</th>

//                   {/* ตรวจสุขภาพ */}
//                   <th style={{width:120}}>ตรวจสุขภาพ T1</th>
//                   <th style={{width:120}}>ตรวจสุขภาพ T2</th>
//                   <th style={{width:180}}>หมายเหตุ(ตรวจ)</th>

//                   <th style={{width:140,textAlign:"right"}}>บันทึก</th>
//                 </tr>
//               </thead>
//               <tbody>
//                 {filtered.map(s => {
//                   const r = form[s.id] || {};
//                   const justSaved = savedMap[s.id] && (Date.now() - savedMap[s.id] < 4000);
//                   return (
//                     <tr key={s.id}>
//                       <td>{s.number}</td>
//                       <td>{s.fullname}</td>

//                       <td>{boolSel(r.dental_jun, v => setVal(s.id,'dental_jun', v))}</td>
//                       <td>{boolSel(r.dental_sep, v => setVal(s.id,'dental_sep', v))}</td>
//                       <td><input value={r.dental_sum_t1 || ""} onChange={e=>setVal(s.id,'dental_sum_t1', e.target.value)} /></td>

//                       <td>{boolSel(r.dental_dec, v => setVal(s.id,'dental_dec', v))}</td>
//                       <td>{boolSel(r.dental_feb, v => setVal(s.id,'dental_feb', v))}</td>
//                       <td><input value={r.dental_sum_t2 || ""} onChange={e=>setVal(s.id,'dental_sum_t2', e.target.value)} /></td>

//                       <td>{boolSel(r.immunization_t1, v => setVal(s.id,'immunization_t1', v))}</td>
//                       <td>{boolSel(r.immunization_t2, v => setVal(s.id,'immunization_t2', v))}</td>
//                       <td><input value={r.immunization_note || ""} onChange={e=>setVal(s.id,'immunization_note', e.target.value)} /></td>

//                       <td>{boolSel(r.healthcheck_t1, v => setVal(s.id,'healthcheck_t1', v))}</td>
//                       <td>{boolSel(r.healthcheck_t2, v => setVal(s.id,'healthcheck_t2', v))}</td>
//                       <td><input value={r.healthcheck_note || ""} onChange={e=>setVal(s.id,'healthcheck_note', e.target.value)} /></td>

//                       <td style={{textAlign:"right"}}>
//                         <button className="btn small primary" onClick={()=>saveOne(s.id)} disabled={savingId===s.id}>
//                           {savingId===s.id ? "กำลังบันทึก..." : "บันทึก"}
//                         </button>
//                         {justSaved && <span style={{marginLeft:8,color:"#16a34a",fontSize:12}}>✓ บันทึกแล้ว</span>}
//                       </td>
//                     </tr>
//                   );
//                 })}
//               </tbody>
//             </table>
//           )}
//         </div>
//       </main>
//     </div>
//   );
// }
