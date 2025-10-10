// src/pages/AttendanceClass.jsx
import React, { useEffect, useMemo, useRef, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { FiSearch, FiSave, FiLogOut, FiCalendar } from "react-icons/fi"; // ✅ เพิ่ม FiCalendar
import api from "../services/api";
import "./TeacherDashboard.css";
import "./AttendanceClass.css";
import SidebarTeacher from "../components/SidebarTeacher";

export default function AttendanceClass() {
  const { className } = useParams();
  const navigate = useNavigate();

  const [students, setStudents] = useState([]);
  const [q, setQ] = useState("");
  const [date, setDate] = useState(() => new Date().toISOString().split("T")[0]);

  // แผนที่สถานะ: { [id]: ''|'present'|'leave'|'absent' }
  const [statusMap, setStatusMap] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // กัน race เวลาเปลี่ยนวันเร็ว ๆ
  const reqIdRef = useRef(0);

  const filtered = useMemo(() => {
    if (!q.trim()) return students;
    const k = q.toLowerCase();
    return students.filter(
      (s) =>
        String(s.fullname ?? "").toLowerCase().includes(k) ||
        String(s.student_id ?? "").toLowerCase().includes(k) ||
        String(s.number ?? "").toLowerCase().includes(k)
    );
  }, [q, students]);

  // ===== สรุปรายวัน =====
  const dailyStats = useMemo(() => {
    const total = students.length;
    let present = 0, leave = 0, absent = 0;
    students.forEach((s) => {
      const v = statusMap[s.id] ?? "";
      if (v === "present") present++;
      else if (v === "leave") leave++;
      else if (v === "absent") absent++;
    });
    const rate = total ? ((present / total) * 100).toFixed(2) : "0.00";
    return { total, present, leave, absent, rate };
  }, [students, statusMap]);

  // ===== helpers =====
  const cacheKey = (d = date) => `att:${encodeURIComponent(className)}:${d}`;

  const blankMap = (list = students) => {
    const m = {};
    list.forEach((s) => { m[s.id] = ""; });
    return m;
  };

  const mergeWithRoster = (list, baseMapObj) => {
    const base = blankMap(list);
    Object.keys(baseMapObj || {}).forEach((k) => { base[k] = baseMapObj[k]; });
    return base;
  };

  const loadFromCacheOrServer = async (targetDate, list = students) => {
    const cachedRaw = localStorage.getItem(cacheKey(targetDate));
    if (cachedRaw) {
      try {
        const cached = JSON.parse(cachedRaw);
        setStatusMap(mergeWithRoster(list, cached));
        return;
      } catch { }
    }
    await fetchAttendanceForDate(targetDate, ++reqIdRef.current, list);
  };

  const saveCache = (m, d = date) => {
    localStorage.setItem(cacheKey(d), JSON.stringify(m));
  };

  // ===== โหลดรายชื่อนักเรียนของชั้น =====
  const fetchStudents = async () => {
    try {
      setLoading(true);
      const res = await api.get("/students", { params: { class: className } });
      const list = res.data || [];
      setStudents(list);
      await loadFromCacheOrServer(date, list);
    } catch (e) {
      console.error(e);
      setStudents([]);
      setStatusMap({});
    } finally {
      setLoading(false);
    }
  };

  // ===== โหลดสถานะของวันที่เลือก =====
  const fetchAttendanceForDate = async (targetDate, myId = ++reqIdRef.current, list = students) => {
    if (!list.length) return;
    try {
      const res = await api.get("/attendance", { params: { date: targetDate } });
      if (myId !== reqIdRef.current) return;

      const present_students = Object.keys(statusMap).filter(id => statusMap[id] === "present").map(Number);
      const leave_students = Object.keys(statusMap).filter(id => statusMap[id] === "leave").map(Number);

      const next = blankMap(list);
      list.forEach((s) => {
        const idN = Number(s.id);
        if (presentIds.has(idN)) next[idN] = "present";
        else if (leaveIds.has(idN)) next[idN] = "leave";
      });

      setStatusMap(next);
      localStorage.setItem(cacheKey(targetDate), JSON.stringify(next));
    } catch (e) {
      const cachedRaw = localStorage.getItem(cacheKey(targetDate));
      if (cachedRaw) {
        try {
          const cached = JSON.parse(cachedRaw);
          setStatusMap(mergeWithRoster(list, cached));
          return;
        } catch { }
      }
      setStatusMap(blankMap(list));
    }
  };

  // ===== Effects =====
  useEffect(() => { fetchStudents(); }, [className]);

  // ===== interactions =====
  const onChangeDate = (val) => {
    setDate(val);
    loadFromCacheOrServer(val, students);
  };

  const setStatus = (id, value) => {
    setStatusMap((prev) => {
      const m = { ...prev, [id]: value };
      saveCache(m);
      return m;
    });
  };

  const markAllPresent = () => {
    const m = { ...statusMap };
    filtered.forEach((s) => { m[s.id] = "present"; });
    setStatusMap(m);
    saveCache(m);
  };
  const markAllLeave = () => {
    const m = { ...statusMap };
    filtered.forEach((s) => { m[s.id] = "leave"; });
    setStatusMap(m);
    saveCache(m);
  };
  const markAllAbsent = () => {
    const m = { ...statusMap };
    filtered.forEach((s) => { m[s.id] = "absent"; });
    setStatusMap(m);
    saveCache(m);
  };

  const saveAttendance = async () => {
    try {
      setSaving(true);
      const present_students = Object.keys(statusMap).filter((id) => statusMap[id] === "present").map(Number);
      const leave_students = Object.keys(statusMap).filter((id) => statusMap[id] === "leave").map(Number);
      const absent_students = Object.keys(statusMap).filter((id) => statusMap[id] === "absent").map(Number);
      await api.post("/attendance", { date, present_students, leave_students, absent_students });
      alert("บันทึกเช็คชื่อสำเร็จ");
      saveCache(statusMap);
    } catch (e) {
      console.error(e);
      alert(e?.response?.data?.message || "บันทึกเช็คชื่อไม่สำเร็จ");
    } finally {
      setSaving(false);
    }
  };

  const logout = () => { localStorage.clear(); navigate("/"); };

  const Pill = ({ value }) => {
    const key = value ? value : "unset";
    const label =
      key === "present" ? "มา" :
        key === "leave" ? "ลา" :
          key === "absent" ? "ขาด" : "ยังไม่เลือก";
    return <span className={`status-badge ${key}`}>{label}</span>;
  };

  return (
    <div className="td-layout">
      {/* Sidebar */}
      <SidebarTeacher />

      <main className="td-main">
        <div className="topbar">
          <span className="badge">Teacher</span>
          <div className="top-actions">
            <button className="btn logout" onClick={logout}><FiLogOut /> ออกจากระบบ</button>
          </div>
        </div>

        <div className="section-head">
          <div>
            {/* ✅ แสดงชื่อชั้น */}
            <h2>เช็คชื่อ — {className}</h2>
            <p className="muted">วันที่: {date} · ทั้งหมด {students.length} คน</p>
          </div>
          <div className="tools">
            <div className="search-wrap">
              <FiSearch />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="ค้นหา: ชื่อ / เลขที่ / รหัส" />
            </div>
            <div className="date-wrap">
              <label>วันที่</label>
              <input type="date" value={date} onChange={(e) => onChangeDate(e.target.value)} />
            </div>
          </div>
        </div>

        {/* การ์ดสรุป */}
        <div className="cards" style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12, marginBottom: 12 }}>
          <div className="card"><div className="card-title">มา</div><div className="card-value" style={{ color: "#16a34a" }}>{dailyStats.present}</div></div>
          <div className="card"><div className="card-title">ลา</div><div className="card-value" style={{ color: "#f59e0b" }}>{dailyStats.leave}</div></div>
          <div className="card"><div className="card-title">ขาด</div><div className="card-value" style={{ color: "#ef4444" }}>{dailyStats.absent}</div></div>
          {/* <div className="card"><div className="card-title">อัตรามาเรียน</div><div className="card-value">{dailyStats.rate}%</div></div> */}
        </div>

        {/* แถวปุ่มบนตาราง */}
        <div className="table-head-actions" style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center" }}>
          <div className="left-tools">{/* filter/search เพิ่มเติมได้ */}</div>
          <div className="right-tools" style={{ display: "flex", gap: 8 }}>
            {/* ✅ ปุ่มไปหน้าสรุปรายเดือน */}
            <Link
              className="btn small"
              to={`/attendance/${encodeURIComponent(className)}/monthly`}
              title="ดูสรุปการมาเรียนรายเดือน"
            >
              <FiCalendar /> สรุป(เดือน)
            </Link>

            <button
              className="btn primary small"
              onClick={saveAttendance}
              disabled={saving}
            >
              <FiSave /> {saving ? "กำลังบันทึก..." : "บันทึก"}
            </button>
          </div>
        </div>

        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th style={{ width: 80 }}>เลขที่</th>
                <th>ชื่อ - สกุล</th>
                <th className="col-pill">สถานะ</th>
                <th className="col-radio"></th>
                <th className="col-radio">
                  <button className="col-action btn-green" onClick={markAllPresent}>All</button>
                </th>
                <th className="col-radio">
                  <button className="col-action btn-orange" onClick={markAllLeave}>All</button>
                </th>
                <th className="col-radio">
                  <button className="col-action btn-red" onClick={markAllAbsent}>All</button>
                </th>
              </tr>
            </thead>

            <tbody>
              {filtered.length ? (
                filtered.map((s) => {
                  const v = statusMap[s.id] ?? "";
                  return (
                    <tr key={s.id}>
                      <td>{s.number}</td>
                      <td>{s.fullname}</td>
                      <td className="col-pill"><Pill value={v} /></td>
                      {[
                        { val: "", color: "unset", label: "—", sr: "ยังไม่เลือก" },
                        { val: "present", color: "present", label: "มา", sr: "มาเรียน" },
                        { val: "leave", color: "leave", label: "ลา", sr: "ลาหยุด" },
                        { val: "absent", color: "absent", label: "ขาด", sr: "ขาดเรียน" },
                      ].map(opt => (
                        <td key={opt.val || "unset"} className="col-radio">
                          <label className={`seg-dot ${v === opt.val ? "active" : ""}`} data-color={opt.color}>
                            <input
                              type="radio"
                              name={`status-${s.id}`}
                              value={opt.val}
                              checked={v === opt.val}
                              onChange={() => setStatus(s.id, opt.val)}
                              aria-label={`${opt.sr} ของ ${s.fullname}`}
                            />
                            {opt.label}
                          </label>
                        </td>
                      ))}
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={7} style={{ textAlign: "center", color: "#94a3b8" }}>ไม่พบข้อมูล</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

      </main>
    </div>
  );
}
