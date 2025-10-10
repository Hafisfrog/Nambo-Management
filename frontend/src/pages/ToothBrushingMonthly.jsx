// src/pages/ToothBrushingMonthly.jsx
import React, { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { FiCalendar, FiLogOut, FiSearch } from "react-icons/fi";
import api from "../services/api";
import "./TeacherDashboard.css";
import "./ToothBrushing.css";
import SidebarTeacher from "../components/SidebarTeacher";

/**
 * Monthly sheet summary
 * - คอลัมน์เป็นวันของเดือน
 * - สี: เขียว=แปรง(present), แดง=ไม่แปรง(absent), เทาอ่อน=ยังไม่บันทึก('')
 * - รวมต่อคน (present/absent)
 */

const DOW_TH = ["อา","จ","อ","พ","พฤ","ศ","ส"];
const getDow = (y, m, d) => DOW_TH[new Date(y, m - 1, d).getDay()];
const normalize = (v) => (v === "present" || v === "absent" ? v : "");

export default function ToothBrushingMonthly() {
  const { className } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const queryMonth = new URLSearchParams(location.search).get("month");

  const [monthVal, setMonthVal] = useState(() => {
    if (queryMonth) return queryMonth;
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}`;
  });

  // data
  const [loading, setLoading] = useState(false);
  const [days, setDays] = useState([]);         // [1..N]
  const [totals, setTotals] = useState([]);     // [{day,present,absent}]
  const [students, setStudents] = useState([]); // [{student_id, number, fullname, statuses[], sumPresent, sumAbsent}]
  const [q, setQ] = useState("");

  // เก็บ AbortController ปัจจุบันเพื่อยกเลิกรีเควสเก่า
  const [aborter, setAborter] = useState(null);

  const filtered = useMemo(() => {
    if (!q.trim()) return students;
    const k = q.toLowerCase();
    return students.filter(r =>
      String(r.fullname ?? "").toLowerCase().includes(k) ||
      String(r.number ?? "").toLowerCase().includes(k)
    );
  }, [q, students]);

  const logout = () => { localStorage.clear(); navigate("/"); };

  const recordedSet = useMemo(() => {
    const s = new Set();
    (totals || []).forEach(t => {
      const p = Number(t?.present || 0);
      const a = Number(t?.absent  || 0);
      if (p + a > 0) s.add(Number(t.day));
    });
    return s;
  }, [totals]);

  // โหลดกริดทั้งเดือน (มียกเลิกรีเควสต์เก่า + guard loading)
  const fetchMonthlyGrid = async (ym = monthVal) => {
    if (loading) return;
    const ctrl = new AbortController();
    setAborter((prev) => { if (prev) prev.abort(); return ctrl; });

    try {
      setLoading(true);
      const [y, m] = ym.split("-").map(Number);
      const res = await api.get("/brushing/monthly-grid", {
        params: { year: y, month: m, class: className },
        signal: ctrl.signal,
        timeout: 20000,
      });

      const d = res.data || {};
      const _days = Array.isArray(d.days) ? d.days : [];
      const _totals = Array.isArray(d.totals) ? d.totals : [];
      const _studentsRaw = Array.isArray(d.students) ? d.students : [];

      const _students = _studentsRaw
        .map(row => {
          const raw = Array.isArray(row.statuses) ? row.statuses : [];
          const fixed = _days.map((_, i) => normalize(raw[i]));
          return {
            student_id: row.student_id,
            number: row.number,
            fullname: row.fullname,
            statuses: fixed,
            sumPresent: fixed.filter(v => v === "present").length,
            sumAbsent:  fixed.filter(v => v === "absent").length,
          };
        })
        .sort((a, b) => (a.number ?? 0) - (b.number ?? 0));

      setDays(_days);
      setTotals(_totals);
      setStudents(_students);
    } catch (e) {
      // เงียบทิ้งถ้าเป็นการยกเลิกเอง
      if (e.name !== "CanceledError" && e.message !== "canceled") {
        console.warn("โหลด monthly grid ล้มเหลว", e);
        setDays([]); setTotals([]); setStudents([]);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMonthlyGrid();
    return () => { if (aborter) aborter.abort(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [className]);

  const onChangeMonth = (val) => {
    setMonthVal(val);
    clearTimeout(window.__bru_mdeb);
    window.__bru_mdeb = setTimeout(() => fetchMonthlyGrid(val), 250);
  };

  const [yy, mm] = monthVal.split("-").map(Number);

  return (
    <div className="td-layout">
      <SidebarTeacher />

      <main className="td-main">
        <div className="topbar">
          <span className="badge">Teacher</span>
          <div className="top-actions">
            <button className="btn logout" onClick={logout}> <FiLogOut /> ออกจากระบบ</button>
          </div>
        </div>

        <div className="section-head">
          <div>
            <h2>สรุปแปรงฟัน (แบบชีต) — {className}</h2>
            <p className="muted">เดือนที่เลือก: {monthVal}</p>
          </div>

          <div className="tools" style={{ display:"flex", gap:8, alignItems:"center" }}>
            <div className="search-wrap">
              <FiSearch />
              <input value={q} onChange={(e)=>setQ(e.target.value)} placeholder="ค้นหา: ชื่อ / เลขที่" />
            </div>

            <div className="date-wrap">
              <label><FiCalendar /> เลือกเดือน</label>
              <input type="month" value={monthVal} onChange={(e)=>onChangeMonth(e.target.value)} />
            </div>

            <button className="btn" disabled={loading} onClick={() => fetchMonthlyGrid(monthVal)}>
              {loading ? "กำลังโหลด..." : "รีเฟรช"}
            </button>

            <button className="btn" onClick={()=>{
              const headerDays = days.map(d => `${getDow(yy, mm, d)} ${d}`);
              const header = ["เลขที่","ชื่อ - สกุล", ...headerDays, "รวม-แปรง", "รวม-ไม่แปรง"];
              const rows = students.map(st => {
                const cells = st.statuses.map(v => (v === "present" ? "แปรง" : v === "absent" ? "ไม่แปรง" : ""));
                return [st.number, st.fullname, ...cells, st.sumPresent, st.sumAbsent];
              });
              const csv = [header, ...rows]
                .map(r => r.map(s => `"${String(s ?? "").replace(/"/g,'""')}"`).join(","))
                .join("\r\n");
              const blob = new Blob([csv], { type:"text/csv;charset=utf-8;" });
              const a = document.createElement("a");
              a.href = URL.createObjectURL(blob);
              a.download = `brushing-${className}-${monthVal}.csv`;
              document.body.appendChild(a); a.click();
              URL.revokeObjectURL(a.href); a.remove();
            }}>Export CSV</button>

            <Link className="btn small" to={`/tooth-brushing/${encodeURIComponent(className)}?date=${monthVal}-01`}>
              ไปหน้าบันทึก
            </Link>
          </div>
        </div>

        {/* Legend */}
        <div className="legend-row" style={{ marginBottom: 8 }}>
          <div className="legend-item"><span className="legend-box present" /> แปรง</div>
          <div className="legend-item"><span className="legend-box absent" /> ไม่แปรง</div>
          <div className="legend-item"><span className="legend-box unrec" /> ยังไม่บันทึก</div>
        </div>

        {/* ตาราง */}
        <div className="sheet-wrap">
          {loading ? (
            <div className="loading">กำลังโหลด...</div>
          ) : (
            <table className="sheet-table">
              <thead>
                <tr>
                  <th className="sticky-col no">เลขที่</th>
                  <th className="sticky-col name">ชื่อ - สกุล</th>
                  {days.map((d) => (
                    <th key={d} className="day-head">
                      <div className="dow">{getDow(yy, mm, d)}</div>
                      <div className="dnum">{d}</div>
                    </th>
                  ))}
                  <th className="sum-head">รวม</th>
                </tr>
              </thead>

              <tbody>
                {filtered.length ? filtered.map(st => (
                  <tr key={st.student_id}>
                    <td className="sticky-col no">{st.number}</td>
                    <td className="sticky-col name">{st.fullname}</td>
                    {st.statuses.map((v, idx) => {
                      const dnum = Number(days[idx]);
                      const recorded = recordedSet.has(dnum);
                      let cls = "cell ";
                      if (!recorded) cls += "unrec";
                      else if (v === "present") cls += "present";
                      else if (v === "absent")  cls += "absent";
                      else cls += "unset";
                      return <td key={idx} className={cls} />;
                    })}
                    <td className="sum">
                      <span className="dot present">{st.sumPresent}</span>
                      <span className="dot absent">{st.sumAbsent}</span>
                    </td>
                  </tr>
                )) : (
                  <tr>
                    <td colSpan={2 + days.length + 1} style={{ textAlign:"center", color:"#94a3b8" }}>
                      ไม่พบข้อมูล
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </div>
      </main>
    </div>
  );
}
