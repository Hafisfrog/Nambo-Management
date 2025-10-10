// src/pages/ToothBrushing.jsx
import React, { useEffect, useMemo, useState, useRef } from "react";
import { Link, useNavigate, useParams, useLocation } from "react-router-dom";
import { FiUsers, FiSmile, FiLogOut, FiSearch, FiSave } from "react-icons/fi";
import "./TeacherDashboard.css";
import "./ToothBrushing.css";
import SidebarTeacher from "../components/SidebarTeacher";

import axios from "axios";
const api = axios.create({ baseURL: "http://127.0.0.1:8000/api" });
api.interceptors.request.use((cfg) => {
  const t = localStorage.getItem("token");
  if (t) cfg.headers.Authorization = `Bearer ${t}`;
  return cfg;
});

// ===== helper: local YYYY-MM-DD =====
const getLocalISODate = (d = new Date()) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};

export default function ToothBrushing() {
  const navigate = useNavigate();
  const { className } = useParams();
  const location = useLocation();

  // ===== query =====
  // ===== query =====
  const qs = new URLSearchParams(location.search);
  const qsDate = qs.get("date");   // YYYY-MM-DD
  const qsMonth = qs.get("month"); // YYYY-MM

  // 🧷 ตรึงค่า initial date/month ด้วย useRef เพื่อไม่ให้ถูกคำนวณซ้ำ
  const initialRef = React.useRef(null);
  if (!initialRef.current) {
    // base = วันนี้ (local) หรือ ?date
    const base = qsDate || getLocalISODate();

    // ถ้ามี ?month แต่ไม่มี ?date → ใช้ “เลขวันของ base” แล้ว clamp ให้พอดีกับเดือนนั้น
    let initDate = base;
    if (qsMonth && !qsDate) {
      const keepDay = Number(base.slice(8, 10)) || 1;
      const [yy, mm] = qsMonth.split("-").map(Number);
      const last = new Date(yy, mm, 0).getDate();
      const d = String(Math.min(keepDay, last)).padStart(2, "0");
      initDate = `${qsMonth}-${d}`;
    }

    initialRef.current = {
      date: initDate,
      month: initDate.slice(0, 7),
    };
  }

  // ===== roster & search =====
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");

  const filtered = useMemo(() => {
    if (!q.trim()) return students;
    const k = q.toLowerCase();
    return students.filter(
      (s) =>
        String(s.fullname ?? "").toLowerCase().includes(k) ||
        String(s.number ?? "").toLowerCase().includes(k) ||
        String(s.student_id ?? "").toLowerCase().includes(k)
    );
  }, [q, students]);

  const [date, setDate] = useState(initialRef.current.date);
  const [monthVal, setMonthVal] = useState(initialRef.current.month);

  // ===== brushing map ('' | 'present' | 'absent') =====
  const [brushed, setBrushed] = useState({});
  const [busy, setBusy] = useState(false);
  const [loadingDaily, setLoadingDaily] = useState(false);

  // ===== cache helpers =====
  const cacheKey = (d = date) => `brush:${encodeURIComponent(className || "ALL")}:${d}`;

  const normalizeCachedVal = (v) => {
    if (v === "present" || v === "absent" || v === "") return v;
    if (v === true) return "present";
    return "";
  };

  const getCached = (d = date) => {
    try {
      const raw = localStorage.getItem(cacheKey(d));
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  };

  const setCached = (map, d = date) => {
    try {
      localStorage.setItem(cacheKey(d), JSON.stringify(map));
    } catch { }
  };

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("role");
    navigate("/");
  };

  // ===== roster (เฉพาะชั้น) =====
  const fetchStudents = async () => {
    try {
      setLoading(true);
      const res = await api.get("/students", { params: { class: className } });
      let list = Array.isArray(res.data) ? res.data : [];
      list = list.slice().sort((a, b) => (a.number ?? 0) - (b.number ?? 0));
      setStudents(list);

      // preload จาก cache ของ "วันปัจจุบันใน state" (ถ้ามี)
      const cached = getCached() || {};
      const init = {};
      list.forEach((s) => (init[s.id] = normalizeCachedVal(cached[s.id])));
      setBrushed(init);
    } catch (e) {
      console.error("โหลดรายชื่อนักเรียนไม่สำเร็จ", e);
      setStudents([]);
      setBrushed({});
    } finally {
      setLoading(false);
    }
  };

  // ===== cache helpers ฯลฯ ด้านบนคงเดิม ...

  // ⬇️ เพิ่มบรรทัดนี้ (กัน request เก่าทับใหม่)
  const reqIdRef = useRef(0);

  // ช่วยสร้างแผนที่สถานะจาก cache ของวัน targetDate ทันที (ถ้าไม่มีก็ว่างทุกคน)
  const preloadFromCache = (targetDate, roster = students) => {
    const cached = getCached(targetDate) || {};
    const pre = {};
    roster.forEach((s) => (pre[s.id] = normalizeCachedVal(cached[s.id])));
    setBrushed(pre);
    return pre; // เผื่อใช้ต่อ
  };




  // ==== Load brushing for selected date ====
  // ==== Load brushing for selected date ====
  const fetchBrushingForDate = async (targetDate, myReqId = ++reqIdRef.current) => {
    if (!students.length) return;

    // 1) โชว์ cache ของ "วันนั้น" ทันที (จะเห็นเปลี่ยนทันทีตอนเปลี่ยนวัน)
    const pre = preloadFromCache(targetDate, students);

    // 2) แล้วค่อยยิง API ของจริง -> ส่งเฉพาะ present
    try {
      setLoadingDaily(true);
      const res = await api.get("/brushing", { params: { date: targetDate } });
      if (myReqId !== reqIdRef.current) return;

      const presentSet = new Set((res.data?.present_students || []).map(Number));
      const next = {};
      students.forEach((s) => {
        const id = Number(s.id);
        if (presentSet.has(id)) next[id] = "present";    // มาแปรง
        else if (pre[id] === "absent") next[id] = "absent"; // คง "ไม่แปรง" จาก cache
        else next[id] = "";                               // อื่น ๆ เป็นว่าง
      });

      setBrushed(next);
      setCached(next, targetDate);
    } catch (e) {
      console.warn("โหลดแปรงฟันรายวันล้มเหลว", e);
      // คงค่า pre (จาก cache)
    } finally {
      setLoadingDaily(false);
    }
  };

  // ===== effects =====
  useEffect(() => { fetchStudents(); }, [className]);

  useEffect(() => {
    if (students.length) fetchBrushingForDate(date, ++reqIdRef.current);
  }, [students.length, date]);

  useEffect(() => {
    setMonthVal(date.slice(0, 7));
  }, [date]);


  // ===== เปลี่ยนวันแบบกดลูกศร =====
  const setDateAndPreload = (newDate) => {
    setDate(newDate);
    // โชว์ค่าของวันใหม่ทันทีจาก cache (ไม่ต้องรอ fetch)
    preloadFromCache(newDate, students);
    // แล้วค่อย fetch ของจริง
    fetchBrushingForDate(newDate, ++reqIdRef.current);
  };

  const shiftDay = (delta) => {
    const [y, m, d] = date.split("-").map(Number);
    const cur = new Date(y, m - 1, d);
    cur.setDate(cur.getDate() + delta);
    setDateAndPreload(getLocalISODate(cur));
  };


  // ===== set status per-student =====
  const setStatus = (id, val) => {
    setBrushed((prev) => {
      const next = { ...prev, [id]: val };
      setCached(next);
      return next;
    });
  };

  // ===== save one day =====
  const saveDaily = async () => {
    try {
      setBusy(true);
      const present_students = Object.keys(brushed)
        .filter((id) => brushed[id] === "present")
        .map(Number);
      await api.post("/brushing", { date, present_students });
      alert("บันทึกแปรงฟันสำเร็จ");
      setCached(brushed);
    } catch (e) {
      console.error(e);
      alert(e?.response?.data?.message || "บันทึกไม่สำเร็จ");
    } finally {
      setBusy(false);
    }
  };

  // ---- pill component ----
  const Pill = ({ value }) => {
    const map = {
      present: { text: "แปรง", cls: "pill present" },
      absent: { text: "ไม่แปรง", cls: "pill absent" },
      "": { text: "ยังไม่เลือก", cls: "pill unset" },
    };
    const { text, cls } = map[value ?? ""] || map[""];
    return <span className={cls}>{text}</span>;
  };

  return (
    <div className="td-layout">
      {/* Sidebar */}
      <SidebarTeacher />

      {/* Main */}
      <main className="td-main">
        <div className="topbar">
          <div className="left"><span className="badge">Teacher</span></div>
          <div className="top-actions">
            <button className="btn logout" onClick={logout}><FiLogOut /> ออกจากระบบ</button>
          </div>
        </div>

        <div className="tb-layout">
          <div className="section-head">
            <div>
              <h2>บันทึกการแปรงฟัน (รายวัน) — {className}</h2>
              <p className="muted">วันที่เลือก: {date} · จำนวนนักเรียน: {students.length} คน</p>
            </div>
            <div className="tools" style={{ display: "flex", alignItems: "center", gap: 8 }}>
              

              {/* เลือกวันเดียว + ปุ่มวันก่อน/ถัดไป */}
              <button className="btn small" onClick={() => shiftDay(-1)} title="วันก่อนหน้า">←</button>
              <div className="date-wrap">
                <label>วันที่</label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDateAndPreload(e.target.value)}
                />
              </div>
              <button className="btn small" onClick={() => shiftDay(1)} title="วันถัดไป">→</button>

              <Link className="btn small" to={`/tooth-brushing/${encodeURIComponent(className)}/monthly?month=${monthVal}`}>
                สรุป(เดือน)
              </Link>

              <button className="btn primary small" onClick={saveDaily} disabled={busy || loadingDaily}>
                <FiSave /> {busy ? "กำลังบันทึก..." : "บันทึกวันนี้"}
              </button>
            </div>
          </div>

          {/* ตารางรายวัน */}
          <div className="table-wrap">
            {loading ? (
              <div className="loading">กำลังโหลด...</div>
            ) : (
              <table className="table">
                <thead>
                  <tr>
                    <th style={{ width: 80 }}>เลขที่</th>
                    <th>ชื่อ - สกุล</th>
                    <th style={{ textAlign: "center", width: 140 }}>สถานะ</th>
                    <th style={{ width: 150, textAlign: "center" }}>
                      {/* <button className="col-action" onClick={() => filtered.forEach(s => setStatus(s.id, ""))}>
                        - (All)
                      </button> */}
                    </th>
                    <th style={{ width: 150, textAlign: "center" }}>
                      <button
                        className="col-action btn-green"
                        onClick={() => filtered.forEach((s) => setStatus(s.id, "present"))}
                      >
                        แปรง(All)
                      </button>
                    </th>

                    <th style={{ width: 150, textAlign: "center" }}>
                      <button
                        className="col-action btn-red"
                        onClick={() => filtered.forEach((s) => setStatus(s.id, "absent"))}
                      >
                        ไม่แปรง(All)
                      </button>
                    </th>

                  </tr>
                </thead>
                <tbody>
                  {filtered.length ? (
                    filtered.map((s) => {
                      const v = brushed[s.id] ?? "";
                      return (
                        <tr key={s.id}>
                          <td>{s.number}</td>
                          <td>{s.fullname}</td>
                          <td style={{ textAlign: "center" }}>
                            <Pill value={v} />
                          </td>

                          <td style={{ textAlign: "center" }}>
                            <label className={`seg-dot ${v === "" ? "active" : ""}`} data-color="unset">
                              <input
                                type="radio"
                                name={`brush-${s.id}`}
                                value=""
                                checked={v === ""}
                                onChange={() => setStatus(s.id, "")}
                              />
                              ยังไม่เลือก
                            </label>
                          </td>
                          <td style={{ textAlign: "center" }}>
                            <label className={`seg-dot ${v === "present" ? "active" : ""}`} data-color="present">
                              <input
                                type="radio"
                                name={`brush-${s.id}`}
                                value="present"
                                checked={v === "present"}
                                onChange={() => setStatus(s.id, "present")}
                              />
                              แปรง
                            </label>
                          </td>
                          <td style={{ textAlign: "center" }}>
                            <label className={`seg-dot ${v === "absent" ? "active" : ""}`} data-color="absent">
                              <input
                                type="radio"
                                name={`brush-${s.id}`}
                                value="absent"
                                checked={v === "absent"}
                                onChange={() => setStatus(s.id, "absent")}
                              />
                              ไม่แปรง
                            </label>
                          </td>
                         
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={6} style={{ textAlign: "center", color: "#94a3b8" }}>ไม่พบข้อมูล</td>
                    </tr>
                  )}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
