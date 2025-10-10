// src/pages/Reports/ExperienceReport.jsx
import React, { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import api from "../../services/api";

const PAGE_ROWS = 26;

const styles = `
@media print{
  .exp .no-print{ display:none !important; }
  @page{ size:A4 portrait; margin: 12mm 12mm 14mm 12mm; }
  html, body{ background:#fff; }
}
.exp{
  max-width: 730px;
  margin: 12px auto;
  background:#fff;
  color:#111827;
  /* บังคับฟอนต์ให้เหมือนฟอร์ม */
  font: 13px/1.25 "TH Sarabun New","Sarabun",Tahoma,Arial,sans-serif;
}
/* ป้องกันสไตล์ global มาทับ */
.exp *{ box-sizing:border-box; }
.exp table{ all:unset; display:table; border-collapse:collapse; table-layout:fixed; width:100%; background:#fff; }
.exp th, .exp td{ all:unset; display:table-cell; border:1px solid #000; padding:6px 6px; vertical-align:top; color:#111827; background:#fff; }
.exp thead th{ font-weight:700; text-align:center; }

/* หัวกระดาษ */
.exp .head{ text-align:center; margin-bottom:8px; }
.exp .title{ font-size:20px; font-weight:700; }
.exp .sub{ font-size:16px; color:#374151; margin-top:2px; }
.exp .meta{ margin-top:4px; color:#6b7280; }

/* ความกว้างคอลัมน์ให้เหมือนฟอร์ม */
.exp .col-no{ width:30px; text-align:center; }
.exp .col-name{ width:240px; }
.exp .col-talk, .exp .col-ans, .exp .col-exp{ width:120px; text-align:center; }
.exp .col-note{ width:auto; }

/* ความสูงแถวคงที่ */
.exp .fixed-row td{ height:28px; }

/* ทำกรอบนอกหนา */
.exp thead tr:first-child th{ border-top:2px solid #000; }
.exp tbody tr:last-child td{ border-bottom:2px solid #000; }
.exp tr th:first-child, .exp tr td:first-child{ border-left:2px solid #000; }
.exp tr th:last-child, .exp tr td:last-child{ border-right:2px solid #000; }

/* ปุ่มบนจอ */
.exp .toolbar{ display:flex; gap:8px; justify-content:flex-end; margin-bottom:8px; }
.exp .btn{ border:1px solid #e2e8f0; border-radius:8px; background:#f8fafc; padding:6px 10px; cursor:pointer; font-size:12px; }
.exp .btn:hover{ background:#eef2ff; }

/* ลายเซ็น */
.exp .sign-wrap{ margin-top:22px; text-align:right; }
.exp .sign-line{ display:inline-block; width:320px; height:54px; border-bottom:1px dashed #888; }
`;

export default function ExperienceReport() {
  const { className } = useParams();
  const navigate = useNavigate();
  const qs = new URLSearchParams(useLocation().search);

  const year = Number(qs.get("year") || new Date().getFullYear());
  const term = Number(qs.get("term") || 1);
  const yearBE = year + 543;

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    const load = async () => {
      setLoading(true);
      try {
        const [sres, rres] = await Promise.all([
          api.get("/students", { params: { class: className } }),
          api.get("/experience", { params: { class: className, year, term } }),
        ]);

        const roster = Array.isArray(sres.data) ? sres.data.slice() : [];
        roster.sort((a, b) => (a.number ?? 0) - (b.number ?? 0));

        const recs = Array.isArray(rres.data?.records) ? rres.data.records : [];
        const byId = new Map(recs.map(r => [Number(r.student_id), r]));

        const merged = roster.map((s, idx) => {
          const got = byId.get(Number(s.id)) || {};
          return {
            no: s.number ?? idx + 1,
            name: s.fullname ?? "",
            talk: (got.talk_opinion || "").toString().trim().toUpperCase(),
            ans:  (got.answering   || "").toString().trim().toUpperCase(),
            exp:  (got.express     || "").toString().trim().toUpperCase(),
            note: (got.summary     || "").toString().trim(),
          };
        });

        if (alive) setRows(merged);
      } finally {
        if (alive) setLoading(false);
      }
    };
    load();
    return () => { alive = false; };
  }, [className, year, term]);

  const filled = useMemo(() => {
    const r = rows.slice(0, PAGE_ROWS);
    for (let i = r.length; i < PAGE_ROWS; i++) {
      r.push({ no: i + 1, name: "", talk: "", ans: "", exp: "", note: "" });
    }
    return r;
  }, [rows]);

  return (
    <div className="exp">
      <style>{styles}</style>

      {/* ปุ่มบนจอ (ไม่ถูกพิมพ์) */}
      <div className="toolbar no-print">
        <button className="btn" onClick={() => {
          if (window.history.length > 2) navigate(-1);
          else navigate(`/experience/${encodeURIComponent(className || "")}`);
        }}>ย้อนกลับหน้าบันทึก</button>
        <button className="btn" onClick={() => window.print()}>พิมพ์</button>
      </div>

      {/* หัวกระดาษ */}
      <div className="head">
        <div className="title">แบบบันทึกกิจกรรมเสริมประสบการณ์</div>
        <div className="sub">ศูนย์พัฒนาเด็กเล็กบ้านใหม่ปอ</div>
        <div className="meta">
          ปีการศึกษา {yearBE} · ชั้น {decodeURIComponent(className || "")} · เทอม {term}
        </div>
      </div>

      {/* ตาราง */}
      <table>
        <thead>
          <tr>
            <th className="col-no">ที่</th>
            <th className="col-name">ชื่อ - สกุล</th>
            <th className="col-talk">การพูดแสดงความคิดเห็น</th>
            <th className="col-ans">การตอบคำถาม</th>
            <th className="col-exp">การแสดงออก</th>
            <th className="col-note">สรุป/หมายเหตุ</th>
          </tr>
        </thead>
        <tbody>
          {loading ? (
            <tr><td colSpan={6} style={{ textAlign:"center", color:"#64748b", padding:"10px" }}>กำลังโหลด…</td></tr>
          ) : (
            filled.map((r) => (
              <tr key={r.no} className="fixed-row">
                <td className="col-no" style={{ textAlign:"center" }}>{r.no}</td>
                <td className="col-name">{r.name}</td>
                <td className="col-talk" style={{ fontWeight:700 }}>{r.talk}</td>
                <td className="col-ans"  style={{ fontWeight:700 }}>{r.ans}</td>
                <td className="col-exp"  style={{ fontWeight:700 }}>{r.exp}</td>
                <td className="col-note">{r.note}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>

      <div className="sign-wrap">
        <span className="sign-line" /><br/>(ผู้บันทึก)
      </div>
    </div>
  );
}
