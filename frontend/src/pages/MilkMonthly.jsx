// src/pages/MilkMonthly.jsx
import React, { useEffect, useMemo, useState } from "react";
import { Link, useParams, useLocation, useNavigate } from "react-router-dom";
import { FiSmile, FiUsers, FiCalendar, FiLogOut, FiSearch } from "react-icons/fi";
import api from "../services/api";
import "./TeacherDashboard.css";
import "./ToothBrushing.css"; // รีใช้สไตล์ชีต/ตารางเดียวกับแปรงฟัน
import SidebarTeacher from "../components/SidebarTeacher";

const DOW_TH = ["อา", "จ", "อ", "พ", "พฤ", "ศ", "ส"];
const getDow = (y, m, d) => DOW_TH[new Date(y, m - 1, d).getDay()];
const normalize = (v) => (v === "present" || v === "absent" ? v : "");

export default function MilkMonthly() {
  const { className } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  // เดือนเริ่มต้น (จาก ?month= หรือเดือนปัจจุบัน)
  const qsMonth = new URLSearchParams(location.search).get("month");
  const [monthVal, setMonthVal] = useState(() => {
    if (qsMonth) return qsMonth;
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  });

  // ข้อมูลชีต
  const [loading, setLoading] = useState(false);
  const [days, setDays] = useState([]);               // [1..N]
  const [totals, setTotals] = useState([]);           // [{day,present,absent}] วันไหนบันทึกแล้ว
  const [students, setStudents] = useState([]);       // [{student_id, number, fullname, statuses[], sumP, sumA}]
  const [q, setQ] = useState("");

  const filtered = useMemo(() => {
    if (!q.trim()) return students;
    const k = q.toLowerCase();
    return students.filter(r =>
      String(r.fullname ?? "").toLowerCase().includes(k) ||
      String(r.number ?? "").toLowerCase().includes(k)
    );
  }, [q, students]);

  const logout = () => { localStorage.clear(); navigate("/"); };

  // วันไหน “มีการบันทึก”
  const recordedSet = useMemo(() => {
    const s = new Set();
    (totals || []).forEach(t => {
      const p = Number(t?.present || 0);
      const a = Number(t?.absent || 0);
      if (p + a > 0) s.add(Number(t.day));
    });
    return s;
  }, [totals]);

  // รวมต่อวันสำหรับแสดงในหัวตาราง (ถ้า API ไม่ส่งครบจะคำนวณจากแถว)
  const perDayAgg = useMemo(() => {
    const map = new Map();
    totals.forEach(t => map.set(Number(t.day), { present: Number(t.present||0), absent: Number(t.absent||0) }));
    days.forEach((d, idx) => {
      if (!map.has(Number(d))) {
        let p=0, a=0;
        students.forEach(st => {
          const v = st.statuses[idx];
          if (v === "present") p++;
          else if (v === "absent") a++;
        });
        map.set(Number(d), { present:p, absent:a });
      }
    });
    return map;
  }, [totals, days, students]);

  // โหลดกริดรายเดือน
  const fetchMonthly = async (ym = monthVal) => {
    try {
      setLoading(true);
      const [y, m] = ym.split("-").map(Number);
      const res = await api.get("/milk/monthly-grid", { params: { year: y, month: m, class: className } });

      const d = res.data || {};
      const _days = Array.isArray(d.days) ? d.days : [];
      const _totals = Array.isArray(d.totals) ? d.totals : [];
      const _rowsRaw = Array.isArray(d.students) ? d.students : [];

      const recSet = new Set();
      _totals.forEach(t => {
        const p = Number(t?.present || 0);
        const a = Number(t?.absent || 0);
        if (p + a > 0) recSet.add(Number(t.day));
      });

      const _rows = _rowsRaw
        .map(row => {
          const fixed = _days.map((_, i) => normalize((row.statuses || [])[i]));
          // รวมเฉพาะวันที่บันทึกแล้ว
          let sumP = 0, sumA = 0;
          fixed.forEach((v, idx) => {
            const dnum = Number(_days[idx]);
            if (!recSet.has(dnum)) return;
            if (v === "present") sumP++;
            else if (v === "absent") sumA++;
          });
          return {
            student_id: row.student_id,
            number: row.number,
            fullname: row.fullname,
            statuses: fixed,
            sumP, sumA
          };
        })
        .sort((a,b) => (a.number ?? 0) - (b.number ?? 0));

      setDays(_days);
      setTotals(_totals);
      setStudents(_rows);
    } catch (e) {
      console.warn("โหลดสรุปการดื่มนมรายเดือนล้มเหลว", e);
      setDays([]); setTotals([]); setStudents([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchMonthly(); }, [className]); // eslint-disable-line

  const onChangeMonth = (val) => { setMonthVal(val); fetchMonthly(val); };

  // ส่งออก CSV (เฉพาะวันที่บันทึกแล้ว)
  const exportCSV = () => {
    const recSet = recordedSet;
    const [yy, mm] = monthVal.split("-").map(Number);
    const headerDays = days.map(d => `${getDow(yy, mm, d)} ${d}`);
    const header = ["เลขที่", "ชื่อ - สกุล", ...headerDays, "รวมดื่ม", "รวมไม่ดื่ม"];

    const rows = students.map(st => {
      const cells = st.statuses.map((v, idx) => {
        const d = Number(days[idx]);
        if (!recSet.has(d)) return "";  // ยังไม่บันทึก
        if (v === "present") return "ดื่ม";
        if (v === "absent") return "ไม่ดื่ม";
        return "";
      });
      return [st.number, st.fullname, ...cells, st.sumP, st.sumA];
    });

    const csv = [header, ...rows]
      .map(r => r.map(x => {
        const s = String(x ?? "");
        return /,|\n|"/.test(s) ? `"${s.replace(/"/g,'""')}"` : s;
      }).join(","))
      .join("\r\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `milk-monthly-${className}-${monthVal}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // เรนเดอร์หนึ่งเซลล์ (สีตามสถานะ + วันบันทึก/ไม่บันทึก)
  const Cell = ({ v, day }) => {
    const recorded = recordedSet.has(Number(day));
    let cls = "cell ";
    if (!recorded) cls += "unrec";
    else if (v === "present") cls += "present";
    else if (v === "absent") cls += "absent";
    else cls += "unset";
    return <td className={cls} />;
  };

  const [yy, mm] = monthVal.split("-").map(Number);

  return (
    <div className="td-layout">
      <SidebarTeacher />

      <main className="td-main">
        <div className="topbar">
          <span className="badge">Teacher</span>
          <div className="top-actions">
            <button className="btn logout" onClick={() => { localStorage.clear(); navigate("/"); }}>
              <FiLogOut /> ออกจากระบบ
            </button>
          </div>
        </div>

        <div className="section-head">
          <div>
            <h2>สรุปการดื่มนม (แบบชีต) — {className}</h2>
            <p className="muted">เดือนที่เลือก: {monthVal}</p>
            <div className="legend-row" style={{ marginTop: 6 }}>
              <div className="legend-item"><span className="legend-box present" /> ดื่ม</div>
              <div className="legend-item"><span className="legend-box absent" /> ไม่ดื่ม</div>
              <div className="legend-item"><span className="legend-box unrec" /> ยังไม่บันทึก</div>
            </div>
          </div>

          <div className="tools" style={{ gap: 8 }}>
            <div className="date-wrap">
              <label><FiCalendar /> เลือกเดือน</label>
              <input type="month" value={monthVal} onChange={e => onChangeMonth(e.target.value)} />
            </div>
            <Link
  className="btn small"
  to={`/report/milk-monthly/${encodeURIComponent(className || "")}?month=${monthVal}`}
  title="เปิดหน้าแบบฟอร์มรายงานเพื่อพิมพ์/Export"
>
  พิมพ์แบบบันทึก (PDF)
</Link>

            <button className="btn small" onClick={() => fetchMonthly(monthVal)}>รีเฟรช</button>
            <Link className="btn small" to={`/milk/${encodeURIComponent(className)}?date=${monthVal}-01`}>
              กลับหน้าบันทึก
            </Link>
          </div>
        </div>

        <div className="sheet-wrap">
          {loading ? (
            <div className="loading">กำลังโหลด...</div>
          ) : (
            <table className="sheet-table">
              <thead>
                <tr>
                  <th className="sticky-col no">เลขที่</th>
                  <th className="sticky-col name">ชื่อ - สกุล</th>

                  {days.map(d => {
                    const agg = perDayAgg.get(Number(d)) || { present: 0, absent: 0 };
                    return (
                      <th key={d} className="day-head" title={`ดื่ม ${agg.present} · ไม่ดื่ม ${agg.absent}`}>
                        <div className="dow">{getDow(yy, mm, d)}</div>
                        <div className="dnum">{d}</div>
                      </th>
                    );
                  })}

                  <th className="sum-head">รวม</th>
                </tr>
              </thead>

              <tbody>
                {filtered.length ? filtered.map(st => (
                  <tr key={st.student_id}>
                    <td className="sticky-col no">{st.number}</td>
                    <td className="sticky-col name">{st.fullname}</td>

                    {st.statuses.map((v, idx) => (
                      <Cell key={idx} v={v} day={days[idx]} />
                    ))}

                    <td className="sum">
                      <span className="dot present">{st.sumP}</span>
                      <span className="dot absent">{st.sumA}</span>
                    </td>
                  </tr>
                )) : (
                  <tr>
                    <td colSpan={days.length + 3} style={{ textAlign: "center", color: "#94a3b8" }}>ไม่พบข้อมูล</td>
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
