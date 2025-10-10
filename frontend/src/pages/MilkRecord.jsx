// src/pages/MilkRecord.jsx
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams, useLocation } from "react-router-dom";
import { FiUsers, FiClipboard, FiSearch, FiSave, FiCheckSquare, FiLogOut } from "react-icons/fi";
import api from "../services/api";
import "./TeacherDashboard.css";
import "./MilkRecord.css";
import SidebarTeacher from "../components/SidebarTeacher";

const getLocalISODate = (d = new Date()) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};

export default function MilkRecord() {
  const navigate = useNavigate();
  const { className } = useParams();
  const qsDate = new URLSearchParams(useLocation().search).get("date");

  // วันที่เดียว (เปิดมาวันนี้)
  const [date, setDate] = useState(() => qsDate || getLocalISODate());
  const monthVal = date.slice(0, 7); // YYYY-MM สำหรับลิงก์สรุปรายเดือน

  // รายชื่อ + ค้นหา
  const [students, setStudents] = useState([]);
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

  // สถานะ per student: '' | 'present' | 'absent'
  const [drank, setDrank] = useState({});
  const [loading, setLoading] = useState(true);
  const [loadingDaily, setLoadingDaily] = useState(false);
  const [busy, setBusy] = useState(false);
  const reqIdRef = useRef(0);

  const logout = () => { localStorage.clear(); navigate("/"); };

  // cache helpers
  const cacheKey = (d = date) => `milk:${encodeURIComponent(className || "ALL")}:${d}`;
  const normalizeCachedVal = (v) => (v === "present" || v === "absent" || v === "" ? v : v === true ? "present" : "");
  const getCached = (d = date) => {
    try {
      const raw = localStorage.getItem(cacheKey(d));
      return raw ? JSON.parse(raw) : null;
    } catch { return null; }
  };
  const setCached = (map, d = date) => { try { localStorage.setItem(cacheKey(d), JSON.stringify(map)); } catch { } };

  // โหลดรายชื่อ
  const fetchStudents = async () => {
    try {
      setLoading(true);
      const res = await api.get("/students", { params: { class: className } });
      let list = Array.isArray(res.data) ? res.data : [];
      list = list.slice().sort((a, b) => (a.number ?? 0) - (b.number ?? 0));
      setStudents(list);

      // init จาก cache ของวันปัจจุบัน
      const cached = getCached() || {};
      const init = {};
      list.forEach((s) => (init[s.id] = normalizeCachedVal(cached[s.id])));
      setDrank(init);
    } catch (e) {
      console.error(e);
      setStudents([]); setDrank({});
    } finally { setLoading(false); }
  };

  // โหลดสถานะของวัน (คง 'absent' ถ้าเคยเลือกไว้)
  const fetchMilkForDate = async (targetDate, myReqId = ++reqIdRef.current) => {
    if (!students.length) return;

    const cached = getCached(targetDate) || {};
    const pre = {};
    students.forEach((s) => (pre[s.id] = normalizeCachedVal(cached[s.id])));
    setDrank(pre);

    try {
      setLoadingDaily(true);
      const res = await api.get("/milk", { params: { date: targetDate } });
      if (myReqId !== reqIdRef.current) return;

      const checked = new Set((res.data?.present_students || []).map(Number));
      const next = {};
      students.forEach((s) => {
        if (checked.has(Number(s.id))) next[s.id] = "present";
        else if (pre[s.id] === "absent") next[s.id] = "absent";
        else next[s.id] = "";
      });

      setDrank(next);
      setCached(next, targetDate);
    } catch (e) {
      console.warn("โหลดนมรายวันล้มเหลว", e);
    } finally { setLoadingDaily(false); }
  };

  useEffect(() => { fetchStudents(); }, [className]);
  useEffect(() => { if (students.length) fetchMilkForDate(date); }, [students.length, date]);

  const onChangeDate = (val) => setDate(val);

  // ตั้งค่าเป็นรายคน
  const setStatus = (id, val) => {
    setDrank((prev) => {
      const next = { ...prev, [id]: val };
      setCached(next);
      return next;
    });
  };

  // ===== ปุ่ม check-all ในหัวคอลัมน์ =====
  const markAllDrink = () => {
    setDrank((prev) => {
      const next = { ...prev };
      filtered.forEach((s) => (next[s.id] = "present"));
      setCached(next);
      return next;
    });
  };
  const markAllNoDrink = () => {
    setDrank((prev) => {
      const next = { ...prev };
      filtered.forEach((s) => (next[s.id] = "absent"));
      setCached(next);
      return next;
    });
  };
  const markAllUnset = () => {
    setDrank((prev) => {
      const next = { ...prev };
      filtered.forEach((s) => (next[s.id] = ""));
      setCached(next);
      return next;
    });
  };

  // pill แสดงสถานะ
  const Pill = ({ value }) => {
    const map = {
      present: { text: "ดื่ม", cls: "pill present" },
      absent: { text: "ไม่ดื่ม", cls: "pill absent" },
      "": { text: "ยังไม่เลือก", cls: "pill unset" },
    };
    const { text, cls } = map[value ?? ""] || map[""];
    return <span className={cls}>{text}</span>;
  };

  // บันทึก
  const saveDaily = async () => {
    try {
      setBusy(true);
      const present_students = Object.keys(drank).filter((id) => drank[id] === "present").map(Number);
      await api.post("/milk", { date, present_students });
      alert("บันทึกการดื่มนมสำเร็จ");
      setCached(drank);
    } catch (e) {
      console.error(e);
      alert(e?.response?.data?.message || "บันทึกไม่สำเร็จ");
    } finally { setBusy(false); }
  };

  return (
    <div className="td-layout">
      {/* Sidebar */}
      <SidebarTeacher />

      {/* Main */}
      <main className="td-main">
        <div className="topbar">
          <span className="badge">Teacher</span>
          <div className="top-actions">
            <button className="btn logout" onClick={logout}><FiLogOut /> ออกจากระบบ</button>
          </div>
        </div>

        <div className="section-head">
          <div>
            <h2>บันทึกอาหารเสริมกลางวัน(นม) (รายวัน) — {className}</h2>
            <p className="muted">วันที่เลือก: {date} · จำนวนนักเรียน: {students.length} คน</p>
          </div>
          <div className="tools" style={{ display: "flex", alignItems: "center", gap: 8 }}>
            

            <div className="date-wrap">
              <label>วันที่</label>
              <input type="date" value={date} onChange={(e) => onChangeDate(e.target.value)} />
            </div>

            {/* ✅ ปุ่มสรุปรายเดือน (ฝั่งขวา) */}
            <Link
              className="btn small"
              to={`/milk/${encodeURIComponent(className)}/monthly?month=${monthVal}`}
              title="ดูสรุปการดื่มนมรายเดือน"
              style={{ marginLeft: 4 }}
            >
              สรุป(เดือน)
            </Link>

            <button className="btn primary small" onClick={saveDaily} disabled={busy || loadingDaily}>
              <FiSave /> {busy ? "กำลังบันทึก..." : "บันทึกวันนี้"}
            </button>

          </div>
        </div>

        {/* ตาราง */}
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
                  <th style={{ textAlign: "center", width: 150 }}></th>
                  <th style={{ width: 150, textAlign: "center" }}>
                    <button
                      className="col-action btn-green"
                      onClick={markAllDrink}
                    >
                      ดื่ม (All)
                    </button>
                  </th>

                  <th style={{ width: 150, textAlign: "center" }}>
                    <button
                      className="col-action btn-red"
                      onClick={markAllNoDrink}
                    >
                      ไม่ดื่ม (All)
                    </button>
                  </th>

                </tr>
              </thead>
              <tbody>
                {filtered.length ? (
                  filtered.map((s) => {
                    const v = drank[s.id] ?? "";
                    return (
                      <tr key={s.id}>
                        <td>{s.number}</td>
                        <td>{s.fullname}</td>

                        {/* แสดงสถานะปัจจุบัน */}
                        <td style={{ textAlign: "center" }}>
                          <Pill value={v} />
                        </td>

                        {/* คอลัมน์ "ยังไม่เลือก" */}
                        <td style={{ textAlign: "center" }}>
                          <label className={`seg-dot ${v === "" ? "active" : ""}`} data-color="unset">
                            <input
                              type="radio"
                              name={`milk-${s.id}`}
                              value=""
                              checked={v === ""}
                              onChange={() => setStatus(s.id, "")}
                            />
                            ยังไม่เลือก
                          </label>
                        </td>

                        {/* คอลัมน์ "ดื่ม" */}
                        <td style={{ textAlign: "center" }}>
                          <label className={`seg-dot ${v === "present" ? "active" : ""}`} data-color="present">
                            <input
                              type="radio"
                              name={`milk-${s.id}`}
                              value="present"
                              checked={v === "present"}
                              onChange={() => setStatus(s.id, "present")}
                            />
                            ดื่ม
                          </label>
                        </td>

                        {/* คอลัมน์ "ไม่ดื่ม" */}
                        <td style={{ textAlign: "center" }}>
                          <label className={`seg-dot ${v === "absent" ? "active" : ""}`} data-color="absent">
                            <input
                              type="radio"
                              name={`milk-${s.id}`}
                              value="absent"
                              checked={v === "absent"}
                              onChange={() => setStatus(s.id, "absent")}
                            />
                            ไม่ดื่ม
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
      </main>
    </div>
  );
}
