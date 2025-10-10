// src/pages/AdminDashboard.jsx
import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  FiBookOpen, FiUsers, FiEdit2, FiTrash2, FiPlus, FiRefreshCw,
  FiChevronDown, FiUserCheck, FiGrid, FiSearch, FiUploadCloud
} from "react-icons/fi";
import "./AdminDashboard.css";
import api from "../services/api";

const CLASS_LEVELS = ["บริบาล 1", "บริบาล 2", "บริบาล 3"];

export default function AdminDashboard() {
  const navigate = useNavigate();

  // เพิ่มแท็บ import เข้าไปด้วย
  // overview | students | alumni | users | teachers | parents | import
  const [activeTab, setActiveTab] = useState("overview");

  const [levelFilter, setLevelFilter] = useState("");

  // Students/Users data
  const [students, setStudents] = useState([]);
  const [users, setUsers] = useState([]);

  // Parents (ยังเผื่อไว้ ถ้าคุณมี endpoint นี้)
  const [parents, setParents] = useState([]);
  const [loadingParents, setLoadingParents] = useState(false);
  const [qParents, setQParents] = useState("");

  // UI states
  const [q, setQ] = useState("");
  const [savingUserId, setSavingUserId] = useState(null);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [error, setError] = useState(null);

  // Promote
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [toLevel, setToLevel] = useState("");

  // View filter
  const [statusView, setStatusView] = useState("active"); // 'active' | 'alumni'

  // Summary
  const [counts, setCounts] = useState({
    byLevel: { "บริบาล 1": 0, "บริบาล 2": 0, "บริบาล 3": 0 },
    totalActive: 0,
    alumni: 0,
  });

  const switchTab = (tab) => {
    setActiveTab(tab);
    if (tab === "students") setStatusView("active");
    if (tab === "alumni") setStatusView("alumni");
  };

  // ====== Fetchers ======
  const fetchStudents = async () => {
    setLoadingStudents(true);
    setError(null);
    try {
      const res = await api.get("/students", { params: { status: statusView } });
      setStudents(res.data || []);
      setSelectedIds(new Set());
    } catch (e) {
      console.error(e);
      setError(e?.response?.data?.message || "โหลดรายชื่อนักเรียนไม่สำเร็จ");
      if ([401, 403].includes(e?.response?.status)) window.location.href = "/";
    } finally {
      setLoadingStudents(false);
    }
  };

  const fetchUsers = async () => {
    setLoadingUsers(true);
    setError(null);
    try {
      const res = await api.get("/users");
      setUsers(res.data || []);
    } catch (e) {
      console.error(e);
      setError(e?.response?.data?.message || "โหลดข้อมูลผู้ใช้ไม่สำเร็จ");
      if ([401, 403].includes(e?.response?.status)) window.location.href = "/";
    } finally {
      setLoadingUsers(false);
    }
  };

  const fetchParents = async () => {
    setLoadingParents(true);
    try {
      const res = await api.get("/parents");
      setParents(Array.isArray(res.data?.data) ? res.data.data : (res.data || []));
    } catch (e) {
      console.warn("fetch parents failed", e);
      setParents([]);
    } finally {
      setLoadingParents(false);
    }
  };

  const fetchCounts = async () => {
    try {
      const [activeRes, alumniRes] = await Promise.all([
        api.get("/students", { params: { status: "active" } }),
        api.get("/students", { params: { status: "alumni" } }),
      ]);

      const actives = activeRes.data || [];
      const alumni = alumniRes.data || [];

      const byLevel = { "บริบาล 1": 0, "บริบาล 2": 0, "บริบาล 3": 0 };
      actives.forEach((s) => {
        if (byLevel[s.class_level] !== undefined) byLevel[s.class_level] += 1;
      });

      setCounts({
        byLevel,
        totalActive: actives.length,
        alumni: alumni.length,
      });
    } catch (e) {
      console.error(e);
    }
  };

  // ====== Effects ======
  useEffect(() => {
    if (activeTab !== "users" && activeTab !== "overview" && activeTab !== "parents" && activeTab !== "import") {
      fetchStudents();
    }
  }, [activeTab, statusView]);

  useEffect(() => {
    if (activeTab === "users" && users.length === 0) fetchUsers();
  }, [activeTab]); // eslint-disable-line

  useEffect(() => {
    if (activeTab === "overview") fetchCounts();
  }, [activeTab]);

  useEffect(() => {
    if (activeTab === "parents") fetchParents();
  }, [activeTab]);

  // ====== Search/Filter ======
  const filtered = useMemo(() => {
    if (!q.trim()) return students;
    const k = q.toLowerCase();
    return students.filter(
      (s) =>
        String(s.number ?? "").toLowerCase().includes(k) ||
        String(s.fullname ?? "").toLowerCase().includes(k) ||
        String(s.student_id ?? "").toLowerCase().includes(k) ||
        String(s.citizen_id ?? "").toLowerCase().includes(k) ||
        String(s.phone ?? "").toLowerCase().includes(k) ||
        String(s.class_level ?? "").toLowerCase().includes(k)
    );
  }, [q, students]);

  const parentsFiltered = useMemo(() => {
    const k = qParents.trim().toLowerCase();
    if (!k) return parents;
    return parents.filter(p =>
      String(p.name || "").toLowerCase().includes(k) ||
      String(p.username || "").toLowerCase().includes(k) ||
      String(p.email || "").toLowerCase().includes(k) ||
      String(p.phone || "").toLowerCase().includes(k)
    );
  }, [qParents, parents]);

  // ====== Actions ======
  const onDelete = async (id) => {
    if (!window.confirm("ยืนยันการลบรายการนี้?")) return;
    try {
      await api.delete(`/students/${id}`);
      setStudents((prev) => prev.filter((s) => s.id !== id));
      setSelectedIds((prev) => {
        const n = new Set(prev);
        n.delete(id);
        return n;
      });
      if (activeTab !== "overview") fetchCounts();
    } catch {
      alert("ลบไม่สำเร็จ");
    }
  };

  const handleRoleChange = (userId, newRole, newClassLevel) => {
    setUsers((prev) =>
      prev.map((u) =>
        u.id === userId ? { ...u, role: newRole, class_level: newClassLevel } : u
      )
    );
  };

  const saveRole = async (userId) => {
    try {
      setSavingUserId(userId);
      const user = users.find((u) => u.id === userId);
      await api.patch(`/users/${userId}/role`, {
        role: user.role,
        class_level: user.class_level,
      });
      alert("อัปเดตบทบาทสำเร็จ");
      fetchUsers();
    } catch (e) {
      alert(e?.response?.data?.message || "อัปเดตบทบาทไม่สำเร็จ");
    } finally {
      setSavingUserId(null);
    }
  };

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("role");
    window.location.href = "/";
  };

  const toggleSelect = (id) => {
    setSelectedIds((prev) => {
      const n = new Set(prev);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  };

  const toggleSelectAllForList = (list) => {
    setSelectedIds((prev) => {
      const n = new Set(prev);
      const ids = list.map((s) => s.id);
      const allSelected = ids.every((id) => n.has(id));
      if (allSelected) ids.forEach((id) => n.delete(id));
      else ids.forEach((id) => n.add(id));
      return n;
    });
  };

  const promoteSelected = async () => {
    if (!toLevel) return alert("กรุณาเลือกชั้นที่จะเลื่อนไป");
    if (selectedIds.size === 0) return alert("กรุณาเลือกนักเรียนอย่างน้อย 1 คน");
    if (!window.confirm(`ยืนยันเลื่อนชั้นนักเรียนที่เลือกไป "${toLevel}" ?`)) return;

    try {
      const payload = { student_ids: Array.from(selectedIds), to_level: toLevel };
      await api.post("/students/promote", payload);
      await fetchStudents();
      await fetchCounts();
      alert("เลื่อนชั้นสำเร็จ");
    } catch (e) {
      alert(e?.response?.data?.message || "เลื่อนชั้นไม่สำเร็จ");
    }
  };

  const rollupAll = async () => {
    if (!window.confirm("ยืนยันเลื่อนทั้งรุ่น? (3⇒ศิษย์เก่า, 2⇒3, 1⇒2 และ บริบาล 1 ว่าง)")) return;
    try {
      await api.post("/students/rollup");
      setToLevel("");
      setSelectedIds(new Set());
      await fetchStudents();
      await fetchCounts();
      alert("เลื่อนทั้งรุ่นสำเร็จ");
    } catch (e) {
      alert(e?.response?.data?.message || "เลื่อนทั้งรุ่นไม่สำเร็จ");
    }
  };

  const goToLevel = (level) => {
    setLevelFilter(level);
    switchTab("students");
    setTimeout(() => {
      const el = document.getElementById(`section-${level}`);
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 100);
  };

  const goToAlumni = () => switchTab("alumni");

  const SectionByLevel = ({ level }) => {
    const list = filtered
      .filter((s) => s.class_level === level)
      .sort((a, b) => (a.number ?? 0) - (b.number ?? 0));

    const allSelected = list.length > 0 && list.every((s) => selectedIds.has(s.id));

    return (
      <div id={`section-${level}`} style={{ marginBottom: 40 }}>
        <div className="section-head" style={{ marginTop: 8 }}>
          <div>
            <h3 style={{ margin: 0 }}>{level}</h3>
            <p className="muted" style={{ marginTop: 4 }}>
              ทั้งหมด {list.length} คน
            </p>
          </div>
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <button
              className="btn small"
              onClick={() => navigate("/students/create", { state: { defaultClass: level } })}
            >
              <FiPlus /> เพิ่มใน {level}
            </button>
          </div>
        </div>

        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th style={{ width: 36 }}>
                  <input
                    type="checkbox"
                    checked={allSelected}
                    onChange={() => toggleSelectAllForList(list)}
                  />
                </th>
                <th style={{ width: 80 }}>เลขที่</th>
                <th>รหัสนักเรียน</th>
                <th>ชื่อ-นามสกุล</th>
                <th>ชั้นเรียน</th>
                <th>บปชช</th>
                <th>วันเกิด</th>
                <th>ชื่อบิดา</th>
                <th>ชื่อมารดา</th>
                <th style={{ width: 160 }}>เบอร์โทร</th>
                <th style={{ width: 110, textAlign: "center" }}>จัดการ</th>
              </tr>
            </thead>
            <tbody>
              {list.length ? (
                list.map((s) => (
                  <tr key={s.id}>
                    <td>
                      <input
                        type="checkbox"
                        checked={selectedIds.has(s.id)}
                        onChange={() => toggleSelect(s.id)}
                      />
                    </td>
                    <td>{s.number || "-"}</td>
                    <td>{s.student_id || "-"}</td>
                    <td>{s.fullname}</td>
                    <td>{s.class_level || "-"}</td>
                    <td>{s.citizen_id || "-"}</td>
                    <td>{s.birthday || "-"}</td>
                    <td>{s.father_name || "-"}</td>
                    <td>{s.mother_name || "-"}</td>
                    <td>{s.phone || "-"}</td>
                    <td className="actions">
                      <button className="icon-btn" title="แก้ไข" onClick={() => navigate(`/students/edit/${s.id}`)}>
                        <FiEdit2 />
                      </button>
                      <button className="icon-btn danger" title="ลบ" onClick={() => onDelete(s.id)}>
                        <FiTrash2 />
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr><td colSpan={11} style={{ textAlign: "center", color: "#94a3b8" }}>ไม่มีนักเรียนใน {level}</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  const StatCard = ({ title, value, subtitle, onClick }) => (
    <div
      className="stat-card"
      onClick={onClick}
      style={{
        cursor: "pointer",
        padding: 16,
        border: "1px solid #e2e8f0",
        borderRadius: 12,
        display: "flex",
        flexDirection: "column",
        gap: 6,
        minWidth: 220,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <FiGrid />
        <strong style={{ fontSize: 16 }}>{title}</strong>
      </div>
      <div style={{ fontSize: 28 }}>{value}</div>
      {subtitle && <div className="muted">{subtitle}</div>}
    </div>
  );

  // ====== แท็บ: นำเข้ารายชื่อ (อยู่ใน AdminDashboard เลย) ======
  const [impFile, setImpFile] = useState(null);
  const [impBusy, setImpBusy] = useState(false);
  const [impResult, setImpResult] = useState(null);       // { imported, skipped, errors:[] }
  const [impServerErr, setImpServerErr] = useState(null); // เก็บ 422 จาก backend

  const onPickFile = (e) => {
    setImpFile(e.target.files?.[0] || null);
    setImpResult(null);
    setImpServerErr(null);
  };

  const downloadTemplate = () => {
    const header = [
      "number","fullname","student_id","citizen_id","birthday",
      "father_name","father_job","mother_name","mother_job","phone",
      "class_level","status"
    ].join(",");
    const sample = [
      "1","เด็กชาย ตัวอย่าง เอ","S001","1234567890123","2019-05-02",
      "พ่อเอ","เกษตรกร","แม่เอ","ค้าขาย","0812345678",
      "บริบาล 1","active"
    ].map(x => `"${String(x).replace(/"/g,'""')}"`).join(",");
    const csv = header + "\n" + sample + "\n";
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = "students_template.csv"; a.click();
    URL.revokeObjectURL(url);
  };

  const runImport = async () => {
    if (!impFile) { alert("เลือกไฟล์ก่อนครับ"); return; }
    setImpBusy(true);
    setImpResult(null);
    setImpServerErr(null);
    try {
      const form = new FormData();
      form.append("file", impFile);

      const res = await api.post("/students/import", form, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setImpResult(res.data);
      // อัปเดตสรุปรวม/รายการนักเรียนทันที
      await fetchStudents();
      await fetchCounts();
    } catch (err) {
      if (err?.response?.status === 422) {
        setImpServerErr(err.response.data);
      } else {
        alert(err?.response?.data?.message || "นำเข้าไม่สำเร็จ");
      }
    } finally {
      setImpBusy(false);
    }
  };

  return (
    <div className="ad-layout">
      {/* Sidebar */}
      <aside className="ad-sidebar">
        <div className="brand">SMART KID</div>
        <nav className="nav">
          <div className={`nav-item ${activeTab === "overview" ? "selected" : ""}`} onClick={() => setActiveTab("overview")}>
            <FiGrid /> ภาพรวม
          </div>
          <div className={`nav-item ${activeTab === "students" ? "selected" : ""}`} onClick={() => switchTab("students")}>
            <FiBookOpen /> นักเรียน
          </div>
          <div className={`nav-item ${activeTab === "teachers" ? "selected" : ""}`} onClick={() => setActiveTab("teachers")}>
            <FiUserCheck /> ครูประจำชั้น
          </div>
          <div className={`nav-item ${activeTab === "users" ? "selected" : ""}`} onClick={() => setActiveTab("users")}>
            <FiUsers /> ผู้ใช้ & บทบาท
          </div>
          <div className={`nav-item ${activeTab === "alumni" ? "selected" : ""}`} onClick={() => switchTab("alumni")}>
            <FiBookOpen /> นักเรียน (เก่า)
          </div>

          {/* เมนูใหม่: นำเข้ารายชื่อ */}
          <div className={`nav-item ${activeTab === "import" ? "selected" : ""}`} onClick={() => setActiveTab("import")}>
            <FiUploadCloud /> นำเข้ารายชื่อนักเรียน
          </div>
        </nav>
      </aside>

      {/* Main */}
      <main className="ad-main">
        {/* Topbar */}
        <div className="topbar">
          <span className="badge">Admin</span>
          <div className="top-actions">
            <button className="btn logout" onClick={() => { localStorage.removeItem("token"); localStorage.removeItem("role"); window.location.href = "/"; }}>
              ออกจากระบบ
            </button>
          </div>
        </div>

        {/* OVERVIEW */}
        {activeTab === "overview" && (
          <>
            <div className="section-head">
              <div>
                <h2 style={{ fontSize: "2rem" }}>ภาพรวม</h2>
                <p className="muted" style={{ fontSize: "1.1rem" }}>
                  จำนวนเด็กในแต่ละชั้น และศิษย์เก่า · กดการ์ดเพื่อดูรายละเอียด
                </p>
              </div>
            </div>

            <div style={{ display: "flex", gap: 20, flexWrap: "wrap" }}>
              {CLASS_LEVELS.map((lv) => (
                <StatCard
                  key={lv}
                  title={lv}
                  value={counts.byLevel[lv] ?? 0}
                  subtitle="นักเรียนกำลังเรียน"
                  onClick={() => goToLevel(lv)}
                />
              ))}
            </div>

            <div style={{ marginTop: 32, color: "#64748b", fontSize: "1.2rem" }}>
              รวมกำลังเรียนทั้งหมด: <b>{counts.totalActive}</b> คน
            </div>
          </>
        )}

        {/* STUDENTS */}
        {activeTab === "students" && (
          <>
            <div className="section-head">
              <div>
                <h2>ข้อมูลนักเรียน</h2>
                <p className="muted">แยกเป็นแต่ละชั้น · ค้นหาได้ทุกชั้น</p>
              </div>

              <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
                <input
                  className="search"
                  placeholder="ค้นหา: เลขที่ / ชื่อ / ชั้น / รหัส / บปชช / เบอร์โทร"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                />

                <select value={levelFilter} onChange={(e) => setLevelFilter(e.target.value)} title="กรองตามชั้น">
                  <option value="">— แสดงทุกชั้น —</option>
                  {CLASS_LEVELS.map((lv) => <option key={lv} value={lv}>{lv}</option>)}
                </select>
                {levelFilter && (
                  <button className="btn" onClick={() => setLevelFilter("")} title="ล้างตัวกรอง">แสดงทุกชั้น</button>
                )}

                <select value={toLevel} onChange={(e) => setToLevel(e.target.value)}>
                  <option value="">— เลือกชั้นที่จะเลื่อนไป —</option>
                  {CLASS_LEVELS.map((lv) => <option key={lv} value={lv}>{lv}</option>)}
                  <option value="ศิษย์เก่า">ศิษย์เก่า</option>
                </select>

                <button className="btn" onClick={promoteSelected} disabled={selectedIds.size === 0 || !toLevel}>
                  เลื่อนชั้น ({selectedIds.size})
                </button>

                <button className="btn" onClick={rollupAll} title="3⇒ศิษย์เก่า, 2⇒3, 1⇒2 และบริบาล 1 ว่าง">
                  <FiRefreshCw /> เลื่อนทั้งรุ่น
                </button>

                <button className="btn" onClick={fetchStudents} title="รีเฟรช">
                  <FiChevronDown style={{ transform: "rotate(180deg)" }} /> รีเฟรช
                </button>

                <button className="btn primary" onClick={() => navigate("/students/create")}>
                  <FiPlus /> เพิ่มนักเรียน
                </button>
              </div>
            </div>

            {loadingStudents ? (
              <div style={{ padding: 16 }}>กำลังโหลด...</div>
            ) : error ? (
              <div style={{ padding: 16, color: "crimson" }}>ผิดพลาด: {error}</div>
            ) : (
              <>
                {(levelFilter ? [levelFilter] : CLASS_LEVELS).map((lv) => (
                  <SectionByLevel key={lv} level={lv} />
                ))}
              </>
            )}
          </>
        )}

        {/* ALUMNI */}
        {activeTab === "alumni" && (
          <>
            <div className="section-head">
              <div>
                <h2>ศิษย์เก่า</h2>
                <p className="muted">ดูรายชื่อศิษย์เก่าทั้งหมด</p>
              </div>

              <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
                <input
                  className="search"
                  placeholder="ค้นหา: ชื่อ / รหัส / บปชช / เบอร์โทร"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                />
                <button className="btn" onClick={fetchStudents} title="รีเฟรช">
                  <FiChevronDown style={{ transform: "rotate(180deg)" }} /> รีเฟรช
                </button>
              </div>
            </div>

            {loadingStudents ? (
              <div style={{ padding: 16 }}>กำลังโหลด...</div>
            ) : error ? (
              <div style={{ padding: 16, color: "crimson" }}>ผิดพลาด: {error}</div>
            ) : (
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>ชื่อ-นามสกุล</th>
                      <th>สถานะ</th>
                      <th>สำเร็จการศึกษาเมื่อ</th>
                    </tr>
                  </thead>
                    <tbody>
                    {filtered.length ? (
                      filtered
                        .slice()
                        .sort((a, b) => (a.fullname || "").localeCompare(b.fullname || ""))
                        .map((s) => (
                          <tr key={s.id}>
                            <td>{s.fullname}</td>
                            <td>{s.status || "-"}</td>
                            <td>{s.graduated_at || "-"}</td>
                          </tr>
                        ))
                    ) : (
                      <tr><td colSpan={3} style={{ textAlign: "center", color: "#94a3b8" }}>ไม่พบศิษย์เก่า</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}

        {/* TEACHERS */}
        {activeTab === "teachers" && (
          <>
            <div className="section-head">
              <div>
                <h2>ครูประจำชั้น</h2>
                <p className="muted">รายชื่อครูและชั้นที่ดูแล</p>
              </div>
              <div><button className="btn" onClick={fetchUsers}>รีเฟรช</button></div>
            </div>

            <div className="table-wrap">
              {loadingUsers ? (
                <div style={{ padding: 16 }}>กำลังโหลด...</div>
              ) : error ? (
                <div style={{ padding: 16, color: "crimson" }}>ผิดพลาด: {error}</div>
              ) : (
                <table className="table">
                  <thead>
                    <tr>
                      <th>ชื่อ</th>
                      <th>อีเมล</th>
                      <th>ชั้นที่รับผิดชอบ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.filter((u) => u.role === "teacher").length ? (
                      users
                        .filter((u) => u.role === "teacher")
                        .map((u) => (
                          <tr key={u.id}>
                            <td>{u.name}</td>
                            <td>{u.email}</td>
                            <td>{u.class_level || "— ยังไม่กำหนด —"}</td>
                          </tr>
                        ))
                    ) : (
                      <tr><td colSpan={3} style={{ textAlign: "center", color: "#94a3b8" }}>ไม่พบครู</td></tr>
                    )}
                  </tbody>
                </table>
              )}
            </div>
          </>
        )}

        {/* USERS */}
        {activeTab === "users" && (
          <>
            <div className="section-head">
              <div>
                <h2>ผู้ใช้ & บทบาท</h2>
                <p className="muted">กำหนดบทบาทให้ผู้สมัครใหม่ (user) หรือแก้ไขได้</p>
              </div>
            </div>

            <div className="table-wrap">
              {loadingUsers ? (
                <div style={{ padding: 16 }}>กำลังโหลด...</div>
              ) : error ? (
                <div style={{ padding: 16, color: "crimson" }}>ผิดพลาด: {error}</div>
              ) : (
                <table className="table">
                  <thead>
                    <tr>
                      <th>ชื่อ</th>
                      <th>อีเมล</th>
                      <th style={{ width: 220 }}>บทบาท</th>
                      <th style={{ width: 120, textAlign: "center" }}>บันทึก</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.length ? (
                      users.map((u) => (
                        <tr key={u.id}>
                          <td>{u.name}</td>
                          <td>{u.email}</td>
                          <td>
                            <select
                              value={u.role || "user"}
                              onChange={(e) => handleRoleChange(u.id, e.target.value, u.class_level)}
                            >
                              <option value="user">user (รอจัดบทบาท)</option>
                              <option value="teacher">teacher</option>
                              <option value="parent">parent</option>
                              <option value="admin">admin</option>
                            </select>
                            {u.role === "teacher" && (
                              <select
                                value={u.class_level || ""}
                                onChange={(e) => handleRoleChange(u.id, u.role, e.target.value)}
                              >
                                <option value="">— เลือกชั้น —</option>
                                {CLASS_LEVELS.map((lv) => <option key={lv} value={lv}>{lv}</option>)}
                              </select>
                            )}
                          </td>
                          <td style={{ textAlign: "center" }}>
                            <button className="btn" disabled={savingUserId === u.id} onClick={() => saveRole(u.id)}>
                              {savingUserId === u.id ? "กำลังบันทึก…" : "บันทึก"}
                            </button>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr><td colSpan={5} style={{ textAlign: "center", color: "#94a3b8" }}>ไม่พบผู้ใช้</td></tr>
                    )}
                  </tbody>
                </table>
              )}
            </div>
          </>
        )}

        {/* IMPORT (ใหม่) */}
        {activeTab === "import" && (
          <div style={{ maxWidth: 900 }}>
            <div className="section-head">
              <div>
                <h2><FiUploadCloud style={{ marginRight: 8 }} /> นำเข้ารายชื่อนักเรียน</h2>
                <p className="muted">
                  รองรับ .csv / .xlsx (แนะนำ CSV) · ต้องล็อกอินเป็นแอดมิน · หัวคอลัมน์ต้องตรงตามไฟล์ตัวอย่าง
                </p>
              </div>
            </div>

            <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap", marginBottom: 12 }}>
              <input type="file" accept=".csv,.xlsx,.xls" onChange={(e)=>onPickFile(e)} />
              <button className="btn" onClick={downloadTemplate}>ดาวน์โหลดไฟล์ตัวอย่าง</button>
              <button className="btn primary" onClick={runImport} disabled={impBusy}>
                {impBusy ? "กำลังนำเข้า..." : "นำเข้า"}
              </button>
            </div>

            {impServerErr && (
              <div style={{ background:"#fef2f2", border:"1px solid #fecaca", padding:12, borderRadius:8, marginTop:10 }}>
                <div style={{ fontWeight:600, marginBottom:6 }}>ข้อมูลไม่ผ่านเงื่อนไข (422)</div>
                <pre style={{ margin:0, whiteSpace:"pre-wrap" }}>
                  {JSON.stringify(impServerErr, null, 2)}
                </pre>
                <div style={{ marginTop:8, color:"#64748b" }}>
                  * ดูคีย์ <code>errors</code> หรือ <code>message</code> เพื่อแก้ไขไฟล์แล้วอัปโหลดใหม่
                </div>
              </div>
            )}

            {impResult && (
              <div style={{ background:"#f1f5f9", border:"1px solid #e2e8f0", padding:12, borderRadius:8, marginTop:10 }}>
                <div style={{ display:"flex", gap:16, flexWrap:"wrap", marginBottom:8 }}>
                  <div>เพิ่มใหม่: <b>{impResult.imported ?? 0}</b> คน</div>
                  <div>ข้าม: <b>{impResult.skipped ?? 0}</b> คน</div>
                </div>

                {(impResult.errors?.length) ? (
                  <>
                    <div style={{ fontWeight:600, margin:"8px 0 6px" }}>รายการที่ผิดพลาด:</div>
                    <table style={{ width:"100%", borderCollapse:"collapse" }}>
                      <thead>
                        <tr>
                          <th style={{ textAlign:"left", borderBottom:"1px solid #e2e8f0", padding:"6px" }}>แถว</th>
                          <th style={{ textAlign:"left", borderBottom:"1px solid #e2e8f0", padding:"6px" }}>สาเหตุ</th>
                        </tr>
                      </thead>
                      <tbody>
                        {impResult.errors.map((e, i) => (
                          <tr key={i}>
                            <td style={{ padding:"6px", borderBottom:"1px solid #f1f5f9" }}>{e.row ?? "-"}</td>
                            <td style={{ padding:"6px", borderBottom:"1px solid #f1f5f9" }}>{e.message ?? "-"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </>
                ) : (
                  <div style={{ color:"#16a34a" }}>ไม่มี error 🎉</div>
                )}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
