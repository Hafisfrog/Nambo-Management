// src/pages/AttendanceMonthly.jsx
import React, { useEffect, useMemo, useRef, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { FiCalendar, FiLogOut, FiSearch, FiArrowLeft, FiPrinter } from "react-icons/fi";
import api from "../services/api";
import "./TeacherDashboard.css";
import "./ToothBrushing.css";
import SidebarTeacher from "../components/SidebarTeacher";

// ===== Helpers =====
const getDaysInMonth = (year, month) =>
  Array.from({ length: new Date(year, month, 0).getDate() }, (_, i) => i + 1);
const isWeekend = (year, month, day) => {
  const dow = new Date(year, month - 1, day).getDay();
  return dow === 0 || dow === 6;
};
const thaiDow = (y, m, d) => {
  const dow = new Date(y, m - 1, d).getDay();
  return { dow, short: ["อา", "จ", "อ", "พ", "พฤ", "ศ", "ส"][dow] };
};
const normalize = (v) =>
  v === "present" || v === "leave" || v === "absent" ? v : "";
const statusSymbol = (v) =>
  v === "present" ? "มา" : v === "leave" ? "ลา" : v === "absent" ? "ขาด" : "–";
const symbolOf = (v) =>
  v === "present" ? "/" : v === "leave" ? "ล" : v === "absent" ? "x" : "";



export default function AttendanceMonthly() {
  const { className } = useParams();
  const classParam = decodeURIComponent(className || "").trim();
  const navigate = useNavigate();

  const [monthVal, setMonthVal] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  });

  const [days, setDays] = useState([]);
  const [totals, setTotals] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [q, setQ] = useState("");

  // === เต็มหน้าจอ: คำนวณความกว้างคอลัมน์วัน ===
  const sheetRef = useRef(null);
  const [dayW, setDayW] = useState(36);

  const recalcDayWidth = () => {
    const el = sheetRef.current;
    if (!el || !days.length) return;

    const container = el.clientWidth;
    const noW = 72, nameW = 300, sumW = 110, gutters = 48;
    const usable = container - (noW + nameW + sumW + gutters);

    const per = Math.max(24, Math.min(56, Math.floor(usable / days.length)));
    setDayW(per);
  };

  useEffect(() => {
    recalcDayWidth();
    window.addEventListener("resize", recalcDayWidth);
    return () => window.removeEventListener("resize", recalcDayWidth);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [days]);

  // filter by name or number
  const filtered = useMemo(() => {
    if (!q.trim()) return students;
    const k = q.toLowerCase();
    return students.filter(
      (r) =>
        String(r.fullname ?? "").toLowerCase().includes(k) ||
        String(r.number ?? "").toLowerCase().includes(k)
    );
  }, [q, students]);

  const logout = () => {
    localStorage.clear();
    navigate("/");
  };

  const recordedSet = useMemo(() => {
    const s = new Set();
    (totals || []).forEach((t) => {
      const sum =
        Number(t?.present || 0) +
        Number(t?.leave || 0) +
        Number(t?.absent || 0);
      if (sum > 0) s.add(Number(t.day));
    });
    return s;
  }, [totals]);

  // load monthly grid
  const fetchMonthlyGrid = async (ym = monthVal) => {
    try {
      setLoading(true);
      const [y, m] = ym.split("-").map(Number);
      const res = await api.get("/attendance/monthly-grid", {
        params: { year: y, month: m, class: classParam },
      });

      const d = res.data || {};
      const _totals = Array.isArray(d.totals) ? d.totals : [];
      const _studentsRaw = Array.isArray(d.students) ? d.students : [];

      const fullDays = getDaysInMonth(y, m);
      const recSet = new Set(
        _totals
          .filter(
            (t) =>
              Number(t.present || 0) +
              Number(t.leave || 0) +
              Number(t.absent || 0) >
              0
          )
          .map((t) => Number(t.day))
      );

      const _students = _studentsRaw.map((row) => {
        const fixed = fullDays.map((_, i) => normalize((row.statuses || [])[i]));
        let present = 0,
          leave = 0,
          absent = 0,
          unrecorded = 0;
        fixed.forEach((v, idx) => {
          const dayNum = fullDays[idx];
          const recorded = recSet.has(dayNum);
          if (!recorded) unrecorded++;
          else if (v === "present") present++;
          else if (v === "leave") leave++;
          else if (v === "absent") absent++;
        });
        return {
          student_id: row.student_id,
          number: row.number,
          fullname: row.fullname,
          statuses: fixed,
          sumPresent: present,
          sumLeave: leave,
          sumAbsent: absent,
          sumUnrecorded: unrecorded,
        };
      });

      setDays(fullDays);
      setTotals(_totals);
      setStudents(_students);
    } catch (e) {
      console.warn("โหลด monthly grid ล้มเหลว", e);
      setDays([]);
      setTotals([]);
      setStudents([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMonthlyGrid();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [classParam]);

  const onChangeMonth = (val) => {
    setMonthVal(val);
    fetchMonthlyGrid(val);
  };

  const y = Number(monthVal.split("-")[0]);
  const m = Number(monthVal.split("-")[1]);

  // export CSV
  const exportCSV = () => {
    const headerDays = days.map((d) => `${thaiDow(y, m, d).short}-${d}`);
    const header = [
      "เลขที่",
      "ชื่อ-สกุล",
      ...headerDays,
      "รวม(มา)",
      "รวม(ลา)",
      "รวม(ขาด)",
    ];
    const rows = filtered.map((row) => [
      row.number ?? "",
      row.fullname ?? "",
      ...row.statuses.map((v) => statusSymbol(v)),
      row.sumPresent ?? 0,
      row.sumLeave ?? 0,
      row.sumAbsent ?? 0,
    ]);
    const csv = [header, ...rows]
      .map((r) =>
        r
          .map((x) => {
            const s = String(x ?? "");
            return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
          })
          .join(",")
      )
      .join("\n");
    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `เช็คชื่อ_${classParam}_${monthVal}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const localStyles = `
    .tools-row{display:flex;gap:12px;align-items:center;justify-content:space-between;flex-wrap:wrap}
    .tools-left{display:flex;gap:8px;align-items:center}
    .tools-right{display:flex;gap:8px;align-items:center;flex-wrap:wrap}

    .sheet-wrap{
      background:#fff;border:1px solid #e2e8f0;border-radius:14px;
      padding:10px 10px 14px;box-shadow:0 2px 6px rgba(15,23,42,.04);
      overflow:hidden;
    }

    :root{
      --noW:72px; --nameW:300px; --sumW:110px; --dayW:36px;
    }

    .sheet-table{border-collapse:separate;border-spacing:0;width:100%;table-layout:fixed}
    .sheet-table th,.sheet-table td{padding:10px 12px}

    .sheet-table .sticky-col.no{
      position:sticky;left:0;z-index:3;
      width:var(--noW);min-width:var(--noW);max-width:var(--noW);
      background:#fff;box-shadow:2px 0 0 #e2e8f0;
    }
    .sheet-table .sticky-col.name{
      position:sticky;left:var(--noW);z-index:2;
      width:var(--nameW);min-width:var(--nameW);max-width:var(--nameW);
      background:#fff;box-shadow:2px 0 0 #e2e8f0;
    }
    .sheet-table thead .sticky-col{z-index:4}

    .sheet-table .day-head,.sheet-table .cell{
      width:var(--dayW);min-width:var(--dayW);max-width:var(--dayW);
      text-align:center;
    }
    .sheet-table .sum-head,.sheet-table .sum{
      width:var(--sumW);min-width:var(--sumW);max-width:var(--sumW);
    }
    .sheet-table .cell .mark{
      display:inline-block;width:100%;text-align:center;font-weight:700;letter-spacing:.5px;
    }
  `;

  return (
    <div className="td-layout">
      <style>{localStyles}</style>

      <SidebarTeacher />

      <main className="td-main">
        <div className="topbar no-print">
          <span className="badge">Teacher</span>
          <div className="top-actions">
            <button className="btn logout" onClick={logout}>
              <FiLogOut /> ออกจากระบบ
            </button>
          </div>
        </div>

        <div className="section-head no-print">
          <div>
            <h2>สรุปรายเดือน — {classParam || "-"}</h2>
            <p className="muted">เดือนที่เลือก: {monthVal}</p>
          </div>

          <div className="tools-row">

            <div className="tools-right">
              <div className="date-wrap">
                <label>
                  <FiCalendar /> เลือกเดือน
                </label>
                <input
                  type="month"
                  value={monthVal}
                  onChange={(e) => onChangeMonth(e.target.value)}
                />
              </div>
              <button className="btn small" onClick={() => fetchMonthlyGrid()}>
                รีเฟรช
              </button>

              {/* ปุ่มพิมพ์แบบบันทึก (PDF) — ไปหน้ารายงานแบบพิมพ์ */}
              <Link
                className="btn"
                to={`/reports/attendance-monthly/${encodeURIComponent(className || "")}?month=${monthVal}`}
              >
                <FiPrinter /> พิมพ์แบบบันทึก (PDF)
              </Link>


              <div className="tools-left">
                <Link
                  className="btn"
                  to={`/attendance/${encodeURIComponent(className || "")}`}
                  title="กลับหน้าเช็คชื่อ (รายวัน)"
                >
                  <FiArrowLeft /> ย้อนกลับ(รายวัน)
                </Link>
              </div>

            </div>
          </div>
        </div>

        {loading ? (
          <div className="loading">กำลังโหลด...</div>
        ) : (
          <div
            className="sheet-wrap"
            ref={sheetRef}
            style={{ "--dayW": `${dayW}px` }}
          >
            <table className="sheet-table" id="print-sheet">
              <thead>
                <tr>
                  <th className="sticky-col no">เลขที่</th>
                  <th className="sticky-col name">ชื่อ - สกุล</th>
                  {days.map((d) => {
                    const weekend = isWeekend(y, m, d);
                    const { short } = thaiDow(y, m, d);
                    return (
                      <th
                        key={`h-${d}`}
                        className={`day-head ${weekend ? "wk" : ""}`}
                        title={short}
                      >
                        <div className="dow">{short}</div>
                        <div className="dnum">{d}</div>
                      </th>
                    );
                  })}
                  <th className="sum-head">รวม</th>
                </tr>
              </thead>

              <tbody>
                {filtered.length ? (
                  filtered.map((row) => (
                    <tr key={row.student_id}>
                      <td className="sticky-col no">{row.number ?? "-"}</td>
                      <td className="sticky-col name">{row.fullname}</td>

                      {row.statuses.map((v, idx) => {
                        const d = days[idx];
                        const weekend = isWeekend(y, m, d);
                        const recorded = recordedSet.has(d);

                        let cls = "cell ";
                        if (weekend) cls += "wk ";
                        if (!recorded) cls += "unrec";
                        else if (v === "present") cls += "present";
                        else if (v === "leave") cls += "leave";
                        else if (v === "absent") cls += "absent";
                        else cls += "unset";

                        const mark = recorded ? symbolOf(v) : "";

                        return (
                          <td key={`c-${row.student_id}-${d}`} className={cls}>
                            <span className="mark">{mark}</span>
                          </td>
                        );
                      })}

                      <td className="sum">
                        <span className="dot present" title="มา">
                          {row.sumPresent}
                        </span>
                        <span className="dot leave" title="ลา">
                          {row.sumLeave}
                        </span>
                        <span className="dot absent" title="ขาด">
                          {row.sumAbsent}
                        </span>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={days.length + 3} className="empty">
                      ไม่พบข้อมูล
                    </td>
                  </tr>
                )}
              </tbody>
            </table>

            <div
              className="legend-row no-print"
              style={{
                marginTop: 12,
                display: "flex",
                gap: 16,
                flexWrap: "wrap",
              }}
            >
              <div className="legend-item">
                <span className="legend-box present"></span> มา (/)
              </div>
              <div className="legend-item">
                <span className="legend-box leave"></span> ลา (ล)
              </div>
              <div className="legend-item">
                <span className="legend-box absent"></span> ขาด (x)
              </div>
              <div className="legend-item">
                <span className="legend-box unrec"></span> ยังไม่บันทึก
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
