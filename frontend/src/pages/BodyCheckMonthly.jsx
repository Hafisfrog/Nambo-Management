// src/pages/BodyCheckMonthly.jsx
import React, { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { FiCalendar, FiLogOut, FiSearch } from "react-icons/fi";
import api from "../services/api";
import "./TeacherDashboard.css";

/* ---------- ค่าคงที่/ตัวช่วย ---------- */
const PART_KEYS = [
  "hair_face","eyes","ears","mouth","teeth","nose",
  "throat","hands","nails","skin","clothes"
];
const PART_LABEL = {
  hair_face: "ผม/ศีรษะ", eyes: "ตา", ears: "หู", mouth: "ปาก", teeth: "ฟัน",
  nose: "จมูก", throat: "คอ/คอหอย", hands: "มือ/เท้า", nails: "เล็บ", skin: "ผิวหนัง", clothes: "เสื้อผ้า"
};
const norm = (v) => (v === "A" || v === "B" || v === "C" ? v : "");
const pickSymbolFromParts = (parts) => {
  if (!parts || typeof parts !== "object") return "";
  // เลือกค่าสถานะตัวแรกที่พบ (A/B/C) เพื่อวาดจุดสีในตารางรายวัน
  for (const k of Object.keys(parts)) {
    const s = norm(parts[k]?.status);
    if (s) return s;
  }
  return "";
};
const pad2 = (n) => String(n).padStart(2, "0");

/* ---------- หน้าเพจ ---------- */
export default function BodyCheckMonthly() {
  const { className } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const qs = new URLSearchParams(location.search);
  const qsMonth = qs.get("month"); // YYYY-MM
  const today = new Date();
  const defaultMonth = `${today.getFullYear()}-${pad2(today.getMonth() + 1)}`;

  const [monthVal, setMonthVal] = useState(qsMonth || defaultMonth);

  const [loading, setLoading] = useState(false);
  const [days, setDays] = useState([]);           // [1..N]
  const [totals, setTotals] = useState([]);       // [{day, count}] วันที่มีการบันทึก
  const [rows, setRows] = useState([]);           // [{student_id,number,fullname,statuses:[],partsByDay:[],sumA,sumB,sumC}]
  const [q, setQ] = useState("");

  // วันที่มีการบันทึกแล้ว
  const recordedSet = useMemo(() => {
    const s = new Set();
    (totals || []).forEach(t => {
      const d = Number(t?.day);
      const c = Number(t?.count || t?.present || 0) + Number(t?.absent || 0) + Number(t?.any || 0);
      if (d && c > 0) s.add(d);
    });
    // เผื่อ backend ไม่ส่ง totals มา แต่ส่งข้อมูลรายคน — เดาเองจาก partsByDay
    if (s.size === 0 && rows.length && days.length) {
      days.forEach((d, idx) => {
        let has = false;
        for (const r of rows) {
          const p = r.partsByDay?.[idx];
          if (p && typeof p === "object") { has = true; break; }
        }
        if (has) s.add(Number(d));
      });
    }
    return s;
  }, [totals, rows, days]);

  // กรองชื่อตามค้นหา
  const filtered = useMemo(() => {
    if (!q.trim()) return rows;
    const k = q.toLowerCase();
    return rows.filter(r =>
      String(r.fullname ?? "").toLowerCase().includes(k) ||
      String(r.number ?? "").toLowerCase().includes(k)
    );
  }, [q, rows]);

  // โหลดข้อมูลรายเดือน
  const fetchMonthly = async (ym = monthVal) => {
    try {
      setLoading(true);
      const [y, m] = ym.split("-").map(Number);
      const res = await api.get("/bodycheck/monthly-grid", {
        params: { year: y, month: m, class: className }
      });

      const d = res.data || {};
      const _days = Array.isArray(d.days) ? d.days : [];
      const _totals = Array.isArray(d.totals) ? d.totals : [];
      const _students = Array.isArray(d.students) ? d.students : [];

      // map นักเรียน → แถวตาราง
      const _rows = _students
        .map((stu) => {
          // statuses: A/B/C/"" (ไว้ลงสี)
          const statuses = _days.map((_, i) => {
            const cell = (stu.statuses || [])[i];
            const direct = norm(cell);
            if (direct) return direct;
            return pickSymbolFromParts(cell);
          });
          // parts จริงของแต่ละวัน (ใช้ทำสรุปแยกอวัยวะ)
          const partsByDay = _days.map((_, i) => {
            const cell = (stu.statuses || [])[i];
            return cell && typeof cell === "object" ? cell : null;
          });

          // รวมเฉพาะวันที่บันทึกแล้ว
          let sumA = 0, sumB = 0, sumC = 0;
          statuses.forEach((v, idx) => {
            const dnum = Number(_days[idx]);
            if (!Number.isFinite(dnum) || !dnum) return;
            if (!(_totals || []).length || recordedSet.has(dnum)) {
              if (v === "A") sumA++;
              else if (v === "B") sumB++;
              else if (v === "C") sumC++;
            }
          });

          return {
            student_id: stu.student_id,
            number: stu.number,
            fullname: stu.fullname,
            statuses,
            partsByDay,
            sumA, sumB, sumC,
          };
        })
        .sort((a, b) => (a.number ?? 0) - (b.number ?? 0));

      setDays(_days);
      setTotals(_totals);
      setRows(_rows);
    } catch (e) {
      console.warn("โหลด BodyCheck monthly-grid ล้มเหลว", e);
      setDays([]); setTotals([]); setRows([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchMonthly(); /* eslint-disable-next-line */ }, [className]);

  const onChangeMonth = (val) => {
    setMonthVal(val);
    const u = new URLSearchParams(location.search);
    u.set("month", val);
    navigate({ search: `?${u.toString()}` }, { replace: true });
    fetchMonthly(val);
  };

  /* ---------- สรุปทั้งเดือน (แยกตามอวัยวะ) ---------- */
  const partAgg = useMemo(() => {
    const agg = {};
    PART_KEYS.forEach(k => (agg[k] = { A: 0, B: 0, C: 0 }));
    rows.forEach(r => {
      r.partsByDay.forEach((parts, idx) => {
        const dnum = Number(days[idx]);
        if (!recordedSet.has(dnum)) return;
        if (!parts) return;
        PART_KEYS.forEach(k => {
          const s = norm(parts[k]?.status);
          if (s) agg[k][s] += 1;
        });
      });
    });
    return agg;
  }, [rows, days, recordedSet]);

  /* ---------- ตัวช่วย cell ---------- */
  const Dot = ({ v, recorded }) => {
    // วาด dot สีตามค่า A/B/C; ถ้ายังไม่บันทึกเป็นสีจาง
    let cls = "cell ";
    if (!recorded) cls += "unrecorded";
    else if (v === "A") cls += "present";     // ใช้สีเขียวของ ToothBrushing.css เดิม
    else if (v === "B") cls += "pending";     // เหลืองอ่อน
    else if (v === "C") cls += "absent";      // แดงอ่อน
    else cls += "unset";                      // เทา
    return <div className={cls} title={v} />;
  };

  return (
    <div className="td-layout">
      <style>{`
        /* ปรับสีสำหรับ B (กลาง) */
        .pending { background:#fde68a; border:1px solid #facc15; }
        .mini-table { border-collapse:collapse; width:100%; max-width:980px; }
        .mini-table th, .mini-table td { border-bottom:1px solid #e5e7eb; padding:6px 10px; text-align:center; }
        .mini-table th { background:#f8fafc; }
        .mini-table td:first-child, .mini-table th:first-child { text-align:left; }
        .legend .dot.pending { background:#fde68a; border-color:#facc15; }
      `}</style>

      {/* Sidebar */}
      <aside className="td-sidebar">
        <div className="brand">SMART KID</div>
        <nav className="nav">
          <Link to="/body-check" className="nav-item">
            เลือกชั้น
          </Link>
        </nav>
      </aside>

      {/* Main */}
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
            <h2>สรุปตรวจความสะอาด (รายเดือน) — {className}</h2>
            <p className="muted">เดือนที่เลือก: {monthVal}</p>
            <div style={{ display: "flex", gap: 16, marginTop: 8 }}>
              <span className="legend"><span className="dot present" /> A (ดีมาก)</span>
              <span className="legend"><span className="dot pending" /> B (ดี)</span>
              <span className="legend"><span className="dot absent" /> C (พอใช้)</span>
              <span className="legend"><span className="dot unset" /> ยังไม่บันทึก</span>
            </div>
          </div>

          <div className="tools">
            <div className="search-wrap">
              <FiSearch />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="ค้นหา: ชื่อ / เลขที่" />
            </div>

            <div className="date-wrap">
              <label><FiCalendar /> เลือกเดือน</label>
              <input type="month" value={monthVal} onChange={(e) => onChangeMonth(e.target.value)} />
            </div>
          </div>
        </div>

        {/* สรุปทั้งเดือน แยกตามอวัยวะ */}
        <div className="card" style={{ marginBottom: 16 }}>
          <div className="card-title">สรุปทั้งเดือน (ตามอวัยวะ)</div>
          <div className="muted" style={{ marginBottom: 6 }}>
            นับจำนวน A/B/C ของทุกคนตลอดเดือน เฉพาะวันที่มีการบันทึกจริง
          </div>
          <div className="table-wrap" style={{ overflowX: "auto" }}>
            <table className="mini-table">
              <thead>
                <tr>
                  <th>หัวข้อ</th>
                  <th>A (ดีมาก)</th>
                  <th>B (ดี)</th>
                  <th>C (พอใช้)</th>
                </tr>
              </thead>
              <tbody>
                {PART_KEYS.map((k) => (
                  <tr key={`sum-${k}`}>
                    <td>{PART_LABEL[k]}</td>
                    <td className="sum-green">{partAgg[k]?.A ?? 0}</td>
                    <td style={{ color: "#ca8a04", fontWeight: 600 }}>{partAgg[k]?.B ?? 0}</td>
                    <td className="sum-red">{partAgg[k]?.C ?? 0}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* ตารางรายวันแบบชีต */}
        <div className="table-wrap">
          {loading ? (
            <div className="loading">กำลังโหลด...</div>
          ) : (
            <table className="table sheet" style={{ "--nd": days.length }}>
              <colgroup>
                <col className="num" />
                <col className="name" />
                {days.map((_, i) => <col key={`c-${i}`} className="day" />)}
                <col className="total" />
              </colgroup>

              <thead>
                <tr>
                  <th>เลขที่</th>
                  <th>ชื่อ - สกุล</th>
                  {days.map((d, i) => <th key={`hd-${d}-${i}`} className="th-day">{d}</th>)}
                  <th className="th-total">รวม</th>
                </tr>
              </thead>

              <tbody>
                {filtered.length ? filtered.map((r) => (
                  <tr key={r.student_id}>
                    <td>{r.number}</td>
                    <td className="ellipsis">{r.fullname}</td>
                    {r.statuses.map((v, idx) => {
                      const day = Number(days[idx]);
                      const recorded = recordedSet.has(day);
                      return (
                        <td key={`d-${r.student_id}-${idx}`} className="td-day">
                          <Dot v={v} recorded={recorded} />
                        </td>
                      );
                    })}
                    <td className="td-total">
                      <span className="sum-green">{r.sumA}</span>{" "}
                      <span style={{ color:"#ca8a04", fontWeight:600 }}>{r.sumB}</span>{" "}
                      <span className="sum-red">{r.sumC}</span>
                    </td>
                  </tr>
                )) : (
                  <tr>
                    <td colSpan={days.length + 3} style={{ textAlign: "center", color: "#94a3b8" }}>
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
