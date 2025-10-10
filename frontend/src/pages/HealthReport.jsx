// src/pages/HealthReport.jsx
import React, { useEffect, useState } from "react";
import { FiDownload, FiCalendar } from "react-icons/fi";
import axios from "axios";
import SidebarTeacher from "../components/SidebarTeacher";

const api = axios.create({ baseURL: "http://127.0.0.1:8000/api" });
api.interceptors.request.use((cfg) => {
  const t = localStorage.getItem("token");
  if (t) cfg.headers.Authorization = `Bearer ${t}`;
  return cfg;
});

export default function HealthReport() {
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [className, setClassName] = useState("บริบาล 1");
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchReport = async () => {
    try {
      setLoading(true);
      const res = await api.get("/reports/health", { params: { month, class: className } });
      setRows(res.data.records || []);
    } catch (e) {
      console.error(e);
      alert("โหลดรายงานไม่สำเร็จ");
    } finally {
      setLoading(false);
    }
  };

  const exportPDF = async () => {
    try {
      const res = await api.get("/reports/health/pdf", {
        params: { month, class: className },
        responseType: "blob",
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement("a");
      a.href = url;
      a.download = `รายงานสุขภาพ_${className}_${month}.pdf`;
      a.click();
    } catch (e) {
      alert("ดาวน์โหลด PDF ไม่สำเร็จ");
    }
  };

  useEffect(() => {
    fetchReport();
  }, [month, className]);

  return (
    <div className="td-layout">
      <SidebarTeacher />
      <main className="td-main">
        <div className="section-head">
          <div>
            <h2>แบบบันทึกสุขภาพอนามัย — {className}</h2>
            <p>ประจำเดือน {month}</p>
          </div>
          <div style={{ display: "flex", gap: "8px" }}>
            <label>
              <FiCalendar /> เดือน:
              <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} />
            </label>
            <button className="btn small" onClick={fetchReport}>รีโหลด</button>
            <button className="btn small primary" onClick={exportPDF}>
              <FiDownload /> ดาวน์โหลด PDF
            </button>
          </div>
        </div>

        {loading ? (
          <div>กำลังโหลด...</div>
        ) : (
          <table className="table compact">
            <thead>
              <tr>
                <th>ที่</th>
                <th>ชื่อ - สกุล</th>
                <th>น้ำหนัก</th>
                <th>ส่วนสูง</th>
                <th>ผม</th><th>หู</th><th>มือ</th><th>เท้า</th>
                <th>ปาก</th><th>จมูก</th><th>อาหาร</th><th>ตา</th>
                <th>ผิวหนัง</th><th>เสื้อผ้า</th><th>หมายเหตุ</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={r.student_id}>
                  <td>{i + 1}</td>
                  <td>{r.fullname}</td>
                  <td>{r.weight_kg}</td>
                  <td>{r.height_cm}</td>
                  <td>{r.hair}</td><td>{r.ear}</td><td>{r.hand}</td><td>{r.foot}</td>
                  <td>{r.mouth}</td><td>{r.nose}</td><td>{r.eat}</td><td>{r.eye}</td>
                  <td>{r.skin}</td><td>{r.clothes}</td><td>{r.notes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </main>
    </div>
  );
}
