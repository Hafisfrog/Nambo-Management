import React, { useEffect, useMemo, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import SidebarTeacher from "../../components/SidebarTeacher";
import api from "../../services/api";
import { exportNodeToPDF, exportManyNodesToPDF } from "../../utils/exportToPDF";
import { FiDownload, FiLogOut } from "react-icons/fi";
import { fetchTermSummary } from "../../services/reports"; // เพิ่มบรรทัดนี้

// year CE↔BE
const toBE = y => y + 543;
const toCE = y => y - 543;
const guessTerm = (m) => (m >= 5 && m <= 10 ? 1 : 2);

// รายการหัวข้อทั้งหมดตาม Sidebar
const MODULES = [
    { key: "attendance", title: "เช็คมาเรียน" },
    { key: "health", title: "สุขภาพอนามัย" },
    { key: "tooth", title: "แปรงฟัน" },
    { key: "milk", title: "อาหารเสริม (นม)" },
    { key: "bodycheck", title: "ความสะอาดนักเรียน" },
    { key: "physical", title: "พัฒนาการร่างกาย" },
    { key: "experience", title: "กิจกรรมเสริมประสบการณ์" },
    { key: "movement", title: "เคลื่อนไหวและจังหวะ" },
    { key: "creative", title: "กิจกรรมสร้างสรรค์" },
    { key: "outdoor", title: "กิจกรรมกลางแจ้ง" },
    { key: "games", title: "กิจกรรมเกมการศึกษา" },
    { key: "freeplay", title: "กิจกรรมเสรี" },
    { key: "behavior", title: "แบบสังเกตพฤติกรรม (รายภาคเรียน/รายปี)" },
];

export default function AllReports() {
    const { className } = useParams();
    const navigate = useNavigate();

    const now = new Date();
    const [acadYearBE, setAcadYearBE] = useState(toBE(now.getFullYear()));
    const [term, setTerm] = useState(guessTerm(now.getMonth() + 1));
    const [mode, setMode] = useState("term"); // "term" | "year"
    const acadYearCE = useMemo(() => toCE(Number(acadYearBE)), [acadYearBE]);

    const [loading, setLoading] = useState(false);
    // เก็บสรุปของแต่ละโมดูลใน object เดียว
    const [data, setData] = useState({}); // {attendance:{...}, milk:{...}, ...}

    const logout = () => { localStorage.clear(); navigate("/"); };

    // ดึงสรุปทุกโมดูล (ให้ BE ทำ endpoint รวม หรือเรียกแยกแล้วรวม)
    const load = async () => {
        setLoading(true);
        try {
            const paramsCommon = { cls: className, year: acadYearCE, term, mode };

            const entries = await Promise.all(
                MODULES.map(async (m) => {
                    try {
                        const res = await fetchTermSummary({ module: m.key, ...paramsCommon });
                        return [m.key, res || {}];
                    } catch {
                        return [m.key, {}]; // ยังไม่มี summary ของโมดูลนั้นก็ปล่อยว่าง
                    }
                })
            );

            const obj = {};
            for (const [k, v] of entries) obj[k] = v;
            setData(obj);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { load(); /* เข้า/เปลี่ยนห้อง */ }, [className]);
    useEffect(() => { load(); /* เปลี่ยนปี/โหมด/เทอม */ }, [acadYearCE, term, mode]);

    // บล็อกสรุปแต่ละหัวข้อ (ปรับรูปแบบได้)
    const Block = ({ id, title, body }) => (
        <div id={id} className="blk card">
            <div className="blk-head">
                <h4>{title}</h4>
                <button className="btn small" onClick={() => exportNodeToPDF(document.getElementById(id), `${title}_${className}_${acadYearBE}${mode === "term" ? `_T${term}` : ""}.pdf`)}>
                    <FiDownload /> Export
                </button>
            </div>
            {body}
        </div>
    );

    // export รวมทุกหัวข้อ (รวมหลายหน้า)
    const exportAll = async () => {
        const nodes = MODULES
            .map(m => document.getElementById(`rep-${m.key}`))
            .filter(Boolean);
        await exportManyNodesToPDF(nodes, `รายงาน_ทั้งหมด_${className}_${acadYearBE}${mode === "term" ? `_T${term}` : ""}.pdf`);
    };

    const css = `
    .report-wrap{ background:#fff; padding:16px; border:1px solid #e2e8f0; border-radius:12px; }
    .blk{ margin-bottom:12px; }
    .blk-head{ display:flex; align-items:center; justify-content:space-between; gap:10px; margin-bottom:8px; }
    .card{ padding:12px; border:1px solid #e5e7eb; border-radius:10px; }
    .grid2{ display:grid; grid-template-columns: repeat(2, minmax(0,1fr)); gap:10px; }
    @media (max-width: 1024px){ .grid2{ grid-template-columns: 1fr; } }
    table.simple{ width:100%; border-collapse:collapse; }
    table.simple th, table.simple td{ border:1px solid #e5e7eb; padding:6px 8px; font-size:13px; }
    .muted{ color:#64748b; }
    .hdr{ display:flex; justify-content:space-between; align-items:center; margin-bottom:12px; }
  `;

    return (
        <div className="td-layout">
            <style>{css}</style>
            <SidebarTeacher />

            <main className="td-main">
                <div className="topbar">
                    <span className="badge">Teacher</span>
                    <div className="top-actions">
                        <button className="btn" onClick={exportAll}><FiDownload /> Export ทั้งหมด (PDF)</button>
                        <button className="btn logout" onClick={logout}><FiLogOut /> ออกจากระบบ</button>
                    </div>
                </div>

                <div className="section-head" style={{ gap: 12 }}>
                    <div>
                        <h2>รายงานสรุป (ทุกหัวข้อ) — {className}</h2>
                        <p className="muted">
                            โหมด: {mode === "term" ? `รายภาคเรียน • ปี ${acadYearBE} • เทอม ${term}` : `รายปี • ปี ${acadYearBE}`}
                        </p>
                    </div>
                    <div className="tools" style={{ gap: 8 }}>
                        <div className="date-wrap">
                            <label>โหมด</label>
                            <select value={mode} onChange={(e) => setMode(e.target.value)}>
                                <option value="term">รายภาคเรียน</option>
                                <option value="year">รายปีการศึกษา</option>
                            </select>
                        </div>
                        <div className="date-wrap">
                            <label>ปีการศึกษา (พ.ศ.)</label>
                            <input type="number" value={acadYearBE} onChange={(e) => setAcadYearBE(Number(e.target.value || acadYearBE))} style={{ width: 120 }} />
                        </div>
                        {mode === "term" && (
                            <div className="date-wrap">
                                <label>เทอม</label>
                                <select value={term} onChange={(e) => setTerm(Number(e.target.value))} style={{ width: 120 }}>
                                    <option value={1}>เทอม 1</option>
                                    <option value={2}>เทอม 2</option>
                                </select>
                            </div>
                        )}
                    </div>
                </div>

                {loading ? (
                    <div className="loading">กำลังโหลด…</div>
                ) : (
                    <div className="report-wrap">
                        {/* ตัวอย่างการแสดงผล: กรอกตามข้อมูลจริงจากแต่ละ summary */}
                        <Block id="rep-attendance" title="เช็คมาเรียน" body={
                            <table className="simple">
                                <tbody>
                                    <tr><td>วันที่มีการบันทึก</td><td>{data.attendance?.recordedDays ?? "—"}</td></tr>
                                    <tr><td>มา</td><td>{data.attendance?.present ?? "—"}</td></tr>
                                    <tr><td>ลา</td><td>{data.attendance?.leave ?? "—"}</td></tr>
                                    <tr><td>ขาด</td><td>{data.attendance?.absent ?? "—"}</td></tr>
                                </tbody>
                            </table>
                        } />

                        <Block id="rep-health" title="สุขภาพอนามัย" body={
                            <>
                                <table className="simple" style={{ marginBottom: 8 }}>
                                    <tbody>
                                        <tr><td>น้ำหนักเฉลี่ย (กก.)</td><td>{data.health?.avgWeight ?? "—"}</td></tr>
                                        <tr><td>ส่วนสูงเฉลี่ย (ซม.)</td><td>{data.health?.avgHeight ?? "—"}</td></tr>
                                    </tbody>
                                </table>
                                {Array.isArray(data.health?.fields) && data.health.fields.length > 0 && (
                                    <table className="simple">
                                        <thead><tr><th>หัวข้อ</th><th>A</th><th>B</th><th>C</th><th>ว่าง</th></tr></thead>
                                        <tbody>
                                            {data.health.fields.map((f, i) => (
                                                <tr key={i}><td>{f.label}</td><td>{f.A ?? 0}</td><td>{f.B ?? 0}</td><td>{f.C ?? 0}</td><td>{f.blank ?? 0}</td></tr>
                                            ))}
                                        </tbody>
                                    </table>
                                )}
                            </>
                        } />

                        <Block id="rep-tooth" title="แปรงฟัน" body={
                            <table className="simple">
                                <tbody>
                                    <tr><td>แปรง</td><td>{data.tooth?.brush ?? "—"}</td></tr>
                                    <tr><td>ไม่แปรง</td><td>{data.tooth?.nobrush ?? "—"}</td></tr>
                                </tbody>
                            </table>
                        } />

                        <Block id="rep-milk" title="อาหารเสริม (นม)" body={
                            <table className="simple">
                                <tbody>
                                    <tr><td>ดื่ม</td><td>{data.milk?.drink ?? "—"}</td></tr>
                                    <tr><td>ไม่ดื่ม</td><td>{data.milk?.nodrink ?? "—"}</td></tr>
                                </tbody>
                            </table>
                        } />

                        <Block id="rep-bodycheck" title="ความสะอาดนักเรียน" body={
                            <table className="simple">
                                <tbody>
                                    <tr><td>A</td><td>{data.bodycheck?.A ?? "—"}</td></tr>
                                    <tr><td>B</td><td>{data.bodycheck?.B ?? "—"}</td></tr>
                                    <tr><td>C</td><td>{data.bodycheck?.C ?? "—"}</td></tr>
                                </tbody>
                            </table>
                        } />

                        {/* กิจกรรม 7 หมวด */}
                        <div className="grid2">
                            {["physical", "experience", "movement", "creative", "outdoor", "games", "freeplay"].map(k => (
                                <Block key={k} id={`rep-${k}`} title={MODULES.find(m => m.key === k)?.title || k} body={
                                    <table className="simple">
                                        <tbody>
                                            <tr><td>รวมกิจกรรม</td><td>{data[k]?.total ?? "—"}</td></tr>
                                            <tr><td>วัน/ครั้งที่บันทึก</td><td>{data[k]?.days ?? "—"}</td></tr>
                                            {/* เติม fields ตาม payload ของคุณ */}
                                        </tbody>
                                    </table>
                                } />
                            ))}
                        </div>

                        <Block id="rep-behavior" title="แบบสังเกตพฤติกรรม" body={
                            <table className="simple">
                                <thead><tr><th style={{ width: 80 }}>เลขที่</th><th>ชื่อ</th><th>พฤติกรรม</th><th>แนวทางแก้ไข</th></tr></thead>
                                <tbody>
                                    {(data.behavior?.rows || []).length ? (
                                        data.behavior.rows.map((r, i) => (
                                            <tr key={i}>
                                                <td>{r.number ?? "-"}</td>
                                                <td>{r.fullname ?? "-"}</td>
                                                <td>{r.behavior ?? "-"}</td>
                                                <td>{r.intervention ?? "-"}</td>
                                            </tr>
                                        ))
                                    ) : (
                                        <tr><td colSpan={4} className="muted" style={{ textAlign: "center" }}>— ไม่มีข้อมูล —</td></tr>
                                    )}
                                </tbody>
                            </table>
                        } />
                    </div>
                )}
            </main>
        </div>
    );
}
