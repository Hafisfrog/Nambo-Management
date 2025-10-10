// src/pages/PhysicalClass.jsx
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { FiActivity, FiCalendar, FiLogOut, FiSave, FiSearch } from "react-icons/fi";
import api from "../services/api";
import "./TeacherDashboard.css";
import SidebarTeacher from "../components/SidebarTeacher";

// ใช้วันที่แบบ local (ไม่โดน UTC ทำให้เพี้ยน)
const getLocalISODate = (d = new Date()) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};

export default function PhysicalClass() {
  const { className } = useParams();
  const navigate = useNavigate();
  const qs = new URLSearchParams(useLocation().search);
  const initDate = qs.get("date") || getLocalISODate();

  const [date, setDate] = useState(initDate);
  const [students, setStudents] = useState([]);
  // form[id] = { weight_kg, height_cm, head_circum_cm }
  const [form, setForm] = useState({});
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState(null);
  const [savedMap, setSavedMap] = useState({});
  const reqId = useRef(0);

  // ปุ่มเดือนตามแบบฟอร์ม: มิ.ย., ก.ย., ธ.ค., ก.พ. ของปีการศึกษาเดียวกัน
  const academicMonths = useMemo(() => {
    const y = Number(date.slice(0, 4));
    // สมมุติปีการศึกษาเริ่มกลางปี (มิถุนายน)
    return [
      `${y}-06-01`,
      `${y}-09-01`,
      `${y}-12-01`,
      `${y + 1}-02-01`,
    ];
  }, [date]);

  const filtered = useMemo(() => {
    const k = q.trim().toLowerCase();
    if (!k) return students;
    return students.filter(
      (s) =>
        String(s.fullname ?? "").toLowerCase().includes(k) ||
        String(s.number ?? "").toLowerCase().includes(k)
    );
  }, [q, students]);

  // ---- Cache helpers (ตาม class + date) ----
  const cacheKey = (d = date) => `phys:${encodeURIComponent(className)}:${d}`;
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
    } catch {}
  };

  // ---- Utilities ----
  const makeBlankForm = (list = []) => {
    const m = {};
    list.forEach((s) => {
      m[s.id] = { weight_kg: "", height_cm: "", head_circum_cm: "" };
    });
    return m;
  };

  // ---- Fetch: รายชื่อในชั้น ----
  const fetchRoster = async () => {
    setLoading(true);
    try {
      const res = await api.get("/students", { params: { class: className } });
      const list = (Array.isArray(res.data) ? res.data : [])
        .slice()
        .sort((a, b) => (a.number ?? 0) - (b.number ?? 0));
      setStudents(list);

      // เริ่มจากฟอร์มว่าง + เติมค่าจาก cache ของ "วันนี้ (state: date)"
      const base = makeBlankForm(list);
      const cached = getCached() || {};
      setForm({ ...base, ...cached });
      setSavedMap({});
    } catch (e) {
      console.warn("โหลดรายชื่อนักเรียนไม่สำเร็จ", e);
      setStudents([]);
      setForm({});
    } finally {
      setLoading(false);
    }
  };

  // ---- Fetch: ข้อมูลวัดร่างกายรายวัน (อิงเดือนเดียวกัน) ----
  const fetchDaily = async (targetDate, token = ++reqId.current) => {
    if (!students.length) return;

    // โชว์ cache ของวันนั้นก่อน
    const cached = getCached(targetDate) || {};
    const base = makeBlankForm(students);
    setForm({ ...base, ...cached });

    try {
      // backend ให้ endpoint รายเดือน -> ดึงทั้งเดือน แล้วกรองเฉพาะวัน targetDate
      const res = await api.get("/physical", {
        params: { class: className, month: targetDate.slice(0, 7) },
      });
      if (token !== reqId.current) return;

      const rows = res.data?.records || [];
      const map = {};
      rows.forEach((r) => {
        if (r.observed_at === targetDate) {
          map[r.student_id] = {
            weight_kg: r.weight_kg ?? "",
            height_cm: r.height_cm ?? "",
            head_circum_cm: r.head_circum_cm ?? "",
          };
        }
      });

      const merged = { ...base, ...cached, ...map };
      setForm(merged);
      setCached(merged, targetDate);
    } catch (e) {
      console.warn("โหลดข้อมูลรายวันล้มเหลว", e);
      // คงค่าจาก base+cache ไปก่อน
    }
  };

  useEffect(() => {
    fetchRoster();
  }, [className]);

  useEffect(() => {
    if (students.length) fetchDaily(date);
  }, [students.length, date]);

  // ---- Handlers ----
  const onChangeDate = (val) => {
    setDate(val);
    const base = makeBlankForm(students);
    const cached = getCached(val) || {};
    setForm({ ...base, ...cached });
    setSavedMap({});
    fetchDaily(val, ++reqId.current);
  };

  const setVal = (sid, key, value) => {
    setForm((prev) => {
      const next = { ...prev, [sid]: { ...(prev[sid] || {}), [key]: value } };
      setCached(next); // cache ตามวันใน state
      return next;
    });
  };

  const buildPayload = (sid) => {
    const r = form[sid] || {};
    return {
      observed_at: date,
      student_id: sid,
      weight_kg: r.weight_kg !== "" ? Number(r.weight_kg) : null,
      height_cm: r.height_cm !== "" ? Number(r.height_cm) : null,
      head_circum_cm: r.head_circum_cm !== "" ? Number(r.head_circum_cm) : null,
    };
  };

  const saveOne = async (sid) => {
    try {
      setSavingId(sid);
      await api.post("/physical", buildPayload(sid));
      setSavedMap((prev) => ({ ...prev, [sid]: Date.now() }));
      setCached(form);
    } catch (e) {
      alert(e?.response?.data?.message || "บันทึกไม่สำเร็จ");
    } finally {
      setSavingId(null);
    }
  };

  const saveAll = async () => {
    try {
      const items = students.map((s) => buildPayload(s.id ?? s));
      await api.post("/physical/bulk", { observed_at: date, items });
      alert("บันทึกทั้งชั้นสำเร็จ");
      setCached(form);
    } catch (e) {
      alert(e?.response?.data?.message || "บันทึกทั้งหมดไม่สำเร็จ");
    }
  };

  const logout = () => {
    localStorage.clear();
    navigate("/");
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
            <button className="btn logout" onClick={logout}>
              <FiLogOut /> ออกจากระบบ
            </button>
          </div>
        </div>

        <div className="section-head">
          <div>
            <h2>พัฒนาการร่างกาย — {className}</h2>
            <p className="muted">วันที่: {date} · ทั้งหมด {students.length} คน</p>
          </div>
          <div className="tools">
            
            <div className="date-wrap">
              <label>
                <FiCalendar /> วันที่
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => onChangeDate(e.target.value)}
              />
            </div>

            <div className="days" style={{ display: "flex", gap: 6 }}>
              {academicMonths.map((d) => (
                <button
                  key={d}
                  className={"btn small " + (date === d ? "primary" : "")}
                  onClick={() => onChangeDate(d)}
                  title={`ไปที่ ${d}`}
                >
                  {Number(d.slice(5, 7))}/{d.slice(0, 4)}
                </button>
              ))}
            </div>

           <Link className="btn small" to={`/physical/${encodeURIComponent(className)}/term-summary?year=${Number(date.slice(0,4))}`}>
          สรุป(เทอม)
           </Link>

          <button className="btn small primary" onClick={saveAll}>
              <FiSave /> บันทึกทั้งหมด
          </button>
          </div>
        </div>

        <div className="table-wrap">
          {loading ? (
            <div className="loading">กำลังโหลด...</div>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th style={{ width: 80 }}>เลขที่</th>
                  <th>ชื่อ - สกุล</th>
                  <th style={{ width: 160 }}>น้ำหนัก (กก.)</th>
                  <th style={{ width: 160 }}>ส่วนสูง (ซม.)</th>
                  <th style={{ width: 180 }}>เส้นรอบศีรษะ (ซม.)</th>
                  <th style={{ width: 150, textAlign: "right" }}>บันทึก</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length ? (
                  filtered.map((s) => {
                    const r = form[s.id] || {};
                    const justSaved =
                      savedMap[s.id] && Date.now() - savedMap[s.id] < 5000;
                    return (
                      <tr key={s.id}>
                        <td>{s.number}</td>
                        <td>{s.fullname}</td>
                        <td>
                          <input
                            className="form-input"
                            type="number"
                            step="0.1"
                            placeholder="กิโลกรัม"
                            value={r.weight_kg ?? ""}
                            onChange={(e) => setVal(s.id, "weight_kg", e.target.value)}
                          />
                        </td>
                        <td>
                          <input
                            className="form-input"
                            type="number"
                            step="0.1"
                            placeholder="เซนติเมตร"
                            value={r.height_cm ?? ""}
                            onChange={(e) => setVal(s.id, "height_cm", e.target.value)}
                          />
                        </td>
                        <td>
                          <input
                            className="form-input"
                            type="number"
                            step="0.1"
                            placeholder="เซนติเมตร"
                            value={r.head_circum_cm ?? ""}
                            onChange={(e) =>
                              setVal(s.id, "head_circum_cm", e.target.value)
                            }
                          />
                        </td>
                        <td style={{ textAlign: "right" }}>
                          <button
                            className="btn small primary"
                            onClick={() => saveOne(s.id)}
                            disabled={savingId === s.id}
                          >
                            {savingId === s.id ? "กำลังบันทึก..." : "บันทึก"}
                          </button>
                          {justSaved && <span className="saved-label"> ✓ บันทึกแล้ว</span>}
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={6} style={{ textAlign: "center", color: "#94a3b8" }}>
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
