// src/pages/HealthSummary.jsx
import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams, useLocation } from "react-router-dom";
import { FiHeart, FiLogOut, FiCalendar, FiRefreshCw, FiDownload, FiSearch } from "react-icons/fi";
import api from "../services/api";
import "./TeacherDashboard.css";
import "./HealthRecord.css";

const FIELDS = [
  { key: "hair", label: "ผม" },
  { key: "ear", label: "หู" },
  { key: "hand", label: "มือ" },
  { key: "foot", label: "เท้า" },
  { key: "mouth", label: "ปาก" },
  { key: "nose", label: "จมูก" },
  { key: "eat", label: "อาหาร" },
  { key: "eye", label: "ตา" },
  { key: "skin", label: "ผิว" },
  { key: "clothes", label: "เสื้อ" },
];

export default function HealthSummary() {
  const { className } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  // รับเดือนจาก query ?month=YYYY-MM
  const qsMonth = new URLSearchParams(location.search).get("month");
  const [monthVal, setMonthVal] = useState(() => {
    if (qsMonth) return qsMonth;
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  });

  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(false);

  const [expandedId, setExpandedId] = useState(null);


  // ค้นหารายคน
  const [q, setQ] = useState("");
  const filtered = useMemo(() => {
    if (!q.trim()) return records;
    const k = q.toLowerCase();
    return records.filter(
      (r) =>
        String(r.fullname ?? "").toLowerCase().includes(k) ||
        String(r.number ?? "").toLowerCase().includes(k)
    );
  }, [q, records]);

  const fetchData = async (ym = monthVal) => {
    try {
      setLoading(true);
      const res = await api.get("/health", {
        params: { month: ym, class: className || undefined },
      });
      setRecords(res.data?.records || []);
    } catch (e) {
      console.warn("โหลดสรุปสุขภาพล้มเหลว", e);
      setRecords([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, [className]); // eslint-disable-line react-hooks/exhaustive-deps

  // ===== สรุปทั้งชั้น =====
  const summary = useMemo(() => {
    const total = records.length;

    const nums = (arr) => arr.map(parseFloat).filter((x) => !isNaN(x));
    const avg = (list) => (list.length ? (list.reduce((a, b) => a + b, 0) / list.length) : 0);

    const wList = nums(records.map((r) => r.weight_kg));
    const hList = nums(records.map((r) => r.height_cm));
    const avgWeight = wList.length ? Number(avg(wList).toFixed(2)) : 0;
    const avgHeight = hList.length ? Number(avg(hList).toFixed(2)) : 0;

    const perField = FIELDS.map(({ key, label }) => {
      let A = 0, B = 0, C = 0, blank = 0;
      for (const r of records) {
        const v = (r[key] || "").toUpperCase();
        if (v === "A") A++;
        else if (v === "B") B++;
        else if (v === "C") C++;
        else blank++;
      }
      const pct = (n) => (total ? Number(((n / total) * 100).toFixed(1)) : 0);
      return { key, label, A, B, C, blank, pctA: pct(A), pctB: pct(B), pctC: pct(C), pctBlank: pct(blank) };
    });

    return { total, avgWeight, avgHeight, perField };
  }, [records]);

  // ===== สรุปรายคน (นับ A/B/C/ว่าง) =====
  const perStudent = useMemo(() => {
    return records
      .map((r) => {
        let A = 0, B = 0, C = 0, blank = 0;
        FIELDS.forEach(({ key }) => {
          const v = (r[key] || "").toUpperCase();
          if (v === "A") A++;
          else if (v === "B") B++;
          else if (v === "C") C++;
          else blank++;
        });
        const hasRecord =
          [r.weight_kg, r.height_cm].some((x) => x !== null && x !== "" && x !== undefined) ||
          A + B + C > 0 ||
          !!(r.notes && String(r.notes).trim());
        return {
          student_id: r.student_id,
          number: r.number,
          fullname: r.fullname,
          weight_kg: r.weight_kg,
          height_cm: r.height_cm,
          A, B, C, blank,
          hasRecord,
        };
      })
      .sort((a, b) => (a.number ?? 0) - (b.number ?? 0));
  }, [records]);

  // ===== Export CSV: สรุปหัวข้อ =====
  const exportSummaryCSV = () => {
    const header = [
      "หัวข้อ",
      "A(คน)", "A(%)",
      "B(คน)", "B(%)",
      "C(คน)", "C(%)",
      "ว่าง(คน)", "ว่าง(%)"
    ];

    const rows = summary.perField.map(f => [
      f.label, f.A, f.pctA, f.B, f.pctB, f.C, f.pctC, f.blank, f.pctBlank
    ]);

    const csv = [header, ...rows]
      .map(r => r.map(x => {
        const s = String(x ?? "");
        if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
        return s;
      }).join(","))
      .join("\n");

    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `สรุปสุขภาพ(หัวข้อ)_${className || "ทั้งหมด"}_${monthVal}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportPerStudentCSV = () => {
    const header = ["เลขที่", "ชื่อ - สกุล", "นน.(กก.)", "สส.(ซม.)", "สถานะ", "A", "B", "C"];
    const rows = perStudent.map(r => {
      const lists = getGradeLists(r);
      const recorded = (
        ((r.weight_kg ?? "") !== "") ||
        ((r.height_cm ?? "") !== "") ||
        FIELDS.some(f => !!(r[f.key] || "")) ||
        (r.notes && String(r.notes).trim())
      );
      return [
        r.number ?? "", r.fullname ?? "", r.weight_kg ?? "", r.height_cm ?? "",
        recorded ? "บันทึกแล้ว" : "ยังไม่บันทึก",
        lists.A.join(" "), lists.B.join(" "), lists.C.join(" "),
      ];
    });

    const csv = [header, ...rows]
      .map(r => r.map(x => {
        const s = String(x ?? "");
        if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
        return s;
      }).join(","))
      .join("\n");

    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `สรุปสุขภาพ(รายคน)_${className || "ทั้งหมด"}_${monthVal}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };


  // รวมชื่อหัวข้อที่ได้ A/B/C เป็นสตริงสำหรับแสดงและ tooltip
  const getGradeLists = (row) => {
    const by = { A: [], B: [], C: [] };
    FIELDS.forEach(({ key, label }) => {
      const v = (row[key] || "").toUpperCase();
      if (v === "A" || v === "B" || v === "C") by[v].push(label);
    });
    const txtA = by.A.join(", ") || "—";
    const txtB = by.B.join(", ") || "—";
    const txtC = by.C.join(", ") || "—";
    return {
      A: by.A, B: by.B, C: by.C,
      tip: `A: ${txtA}\nB: ${txtB}\nC: ${txtC}`
    };
  };


  const logout = () => { localStorage.clear(); navigate("/"); };

  return (
    <div className="td-layout">
      <aside className="td-sidebar">
        <div className="brand">SMART KID</div>
        <nav className="nav">
          <Link to="/health-home" className="nav-item">
            <FiHeart /> กลับหน้า Health Home
          </Link>
        </nav>
      </aside>

      <main className="td-main">
        <div className="topbar">
          <span className="badge">Teacher</span>
        </div>

        {/* หัวข้อ + tools */}
        <div className="section-head">
          <div>
            <h2>สรุปสุขภาพรายเดือน {className ? `• ${className}` : ""}</h2>
            <p className="muted">เดือน: {monthVal}</p>
          </div>
          <div className="tools" style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
            <div className="date-wrap">
              <label><FiCalendar /> เลือกเดือน</label>
              <input
                type="month"
                value={monthVal}
                onChange={(e) => { setMonthVal(e.target.value); fetchData(e.target.value); }}
              />
            </div>
            <button className="btn" onClick={() => fetchData()}><FiRefreshCw /> รีเฟรช</button>
          </div>
        </div>

        {/* การ์ด 3 ใบ */}
        <div style={{ display: "flex", gap: 16, flexWrap: "wrap", marginBottom: 16 }}>
          <div className="card stat-card" style={{ minWidth: 220 }}>
            <div className="title">นักเรียนทั้งหมด</div>
            <div className="value">{summary.total}</div>
            <div className="subtitle">คน</div>
          </div>
          <div className="card stat-card" style={{ minWidth: 220 }}>
            <div className="title">น้ำหนักเฉลี่ย</div>
            <div className="value">{summary.avgWeight}</div>
            <div className="subtitle">กก.</div>
          </div>
          <div className="card stat-card" style={{ minWidth: 220 }}>
            <div className="title">ส่วนสูงเฉลี่ย</div>
            <div className="value">{summary.avgHeight}</div>
            <div className="subtitle">ซม.</div>
          </div>
        </div>

        {/* ===== สรุปรายคน ===== */}
        <div className="section-head" style={{ marginTop: 8 }}>
          <div>
            <h3 style={{ margin: 0 }}>สรุปรายคน</h3>
            <p className="muted">แสดงผลเดือน {monthVal}</p>
          </div>
          <div className="tools" style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <div className="search-wrap">
              <FiSearch />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="ค้นหา: ชื่อ / เลขที่"
              />
            </div>
          </div>
        </div>

        <div className="table-wrap">
          {loading ? (
            <div className="loading">กำลังโหลด...</div>
          ) : (
            <table className="table compact">
              <colgroup>
                <col style={{ width: 80 }} />
                <col style={{ width: 260 }} />
                <col style={{ width: 120 }} />
                <col style={{ width: 120 }} />
              </colgroup>
              <thead>
                <tr>
                  <th>เลขที่</th>
                  <th>ชื่อ - สกุล</th>
                  <th style={{ width: 120 }}>นน. (กก.)</th>
                  <th style={{ width: 120 }}>สส. (ซม.)</th>
                  <th style={{ width: 260 }}>หัวข้อ (A/B/C)</th>
                   {/* <th style={{ width: 140 }}>สถานะ</th> */}
                </tr>
              </thead>


              <tbody>
                {filtered.length ? (
                  filtered.map((r) => {
                    const lists = getGradeLists(r);
                    const isOpen = expandedId === r.student_id;
                    const recorded = (
                      ((r.weight_kg ?? "") !== "") ||
                      ((r.height_cm ?? "") !== "") ||
                      FIELDS.some(f => !!(r[f.key] || "")) ||
                      (r.notes && String(r.notes).trim())
                    );

                    return (
                      <React.Fragment key={r.student_id}>
                        <tr>
                          <td>{r.number}</td>
                          <td>{r.fullname}</td>
                          <td>{r.weight_kg ?? "-"}</td>
                          <td>{r.height_cm ?? "-"}</td>
                          {/* <td>{recorded ? "บันทึกแล้ว" : "ยังไม่บันทึก"}</td> */}

                          {/* คอลัมน์ย่อหัวข้อ A/B/C */}
                          <td>
                            <div className="grade-compact" title={lists.tip}>
                              <div className="line a">A: {lists.A.length ? lists.A.join(", ") : "—"}</div>
                              <div className="line b">B: {lists.B.length ? lists.B.join(", ") : "—"}</div>
                              <div className="line c">C: {lists.C.length ? lists.C.join(", ") : "—"}</div>
                            </div>
                          </td>
                        </tr>

                        {isOpen && (
                          <tr className="grade-expand-row">
                            <td colSpan={7} style={{ background: "#fbfcff" }}>
                              <div className="grade-grid">
                                {FIELDS.map(({ key, label }) => (
                                  <div key={key} className="grade-item">
                                    <div className="label">{label}</div>
                                    <div className={`pill ${String(r[key] || "").toUpperCase()}`}>
                                      {r[key] || "—"}
                                    </div>
                                  </div>
                                ))}
                                {r.notes ? (
                                  <div className="grade-item note" style={{ gridColumn: "1 / -1" }}>
                                    <div className="label">บันทึกเพิ่มเติม</div>
                                    <div className="note-box">{r.notes}</div>
                                  </div>
                                ) : null}
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={7} style={{ textAlign: "center", color: "#94a3b8" }}>ไม่พบข้อมูล</td>
                  </tr>
                )}
              </tbody>


            </table>
          )}
        </div>

        <div style={{ marginTop: 10, display: "flex", justifyContent: "flex-end", gap: 8 }}>
          <button className="btn small" onClick={exportPerStudentCSV}>
            <FiDownload /> Export CSV (รายคน)
          </button>
        </div>

      </main>
    </div>
  );
}
