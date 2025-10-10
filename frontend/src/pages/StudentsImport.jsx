// src/pages/StudentsImport.jsx
import React, { useState } from "react";
import axios from "axios";

const api = axios.create({ baseURL: "http://127.0.0.1:8000/api" });
api.interceptors.request.use((cfg) => {
  const t = localStorage.getItem("token");
  if (t) cfg.headers.Authorization = `Bearer ${t}`;
  return cfg;
});

export default function StudentsImport() {
  const [file, setFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);       // { imported, skipped, errors:[] }
  const [serverErrors, setServerErrors] = useState(null); // 422

 const onFile = (e) => {
  const f = e.target.files?.[0] || null;
  setFile(f);
  setResult(null);
  setServerErrors(null);

  if (f) {
    console.log(file.name, file.type);
  }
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

  // ใช้ BOM (FEFF) ป้องกันภาษาไทยเพี้ยน
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });

  // สร้าง URL ชั่วคราว
  const url = window.URL.createObjectURL(blob);

  // ✅ วิธีหลัก (ทำงานได้บน Chrome Windows/Android)
  const a = document.createElement("a");
  a.href = url;
  a.download = "students_template.csv";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);

  // ลบ URL ชั่วคราว
  setTimeout(() => window.URL.revokeObjectURL(url), 500);
};



  const runImport = async () => {
    if (!file) { alert("กรุณาเลือกไฟล์ .csv"); return; }
    setSubmitting(true);
    setResult(null);
    setServerErrors(null);

    try {
      const form = new FormData();
      form.append("file", file); // ชื่อ key ต้องเป็น 'file'

      // ⛔️ อย่าใส่ headers Content-Type เอง ปล่อยให้เบราว์เซอร์ตั้ง boundary ให้อัตโนมัติ
      const res = await api.post("/students/import", form);

      setResult(res.data);
    } catch (err) {
      if (err.response?.status === 422) {
        setServerErrors(err.response.data);
      } else {
        console.error(err?.response?.data || err);
        alert(err?.response?.data?.message || "นำเข้าไม่สำเร็จ");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ maxWidth: 900, margin: "20px auto", padding: 16 }}>
      <h2>นำเข้ารายชื่อนักเรียน (เฉพาะผู้ดูแลระบบ)</h2>
      <p style={{ color:"#64748b" }}>
        รองรับไฟล์ <b>.csv</b> (หัวคอลัมน์ต้องตรงตาม <em>template</em>)<br/>
        * แนะนำใช้ CSV เพื่อหลีกเลี่ยงปัญหา mime/encoding
      </p>

      <div style={{ display:"flex", gap:12, alignItems:"center", margin:"14px 0 10px" }}>
        {/* จำกัดให้เลือกเฉพาะ .csv ให้ตรง backend */}
        <input type="file" accept=".csv" onChange={onFile} />
        <button onClick={downloadTemplate}>ดาวน์โหลดไฟล์ตัวอย่าง</button>
        <button onClick={runImport} disabled={submitting || !file}>
          {submitting ? "กำลังนำเข้า..." : "นำเข้า"}
        </button>
      </div>

      {serverErrors && (
        <div style={{ background:"#fef2f2", border:"1px solid #fecaca", padding:12, borderRadius:8, marginTop:10 }}>
          <div style={{ fontWeight:600, marginBottom:6 }}>ข้อมูลไม่ผ่านเงื่อนไข (422)</div>
          <pre style={{ margin:0, whiteSpace:"pre-wrap" }}>
            {JSON.stringify(serverErrors, null, 2)}
          </pre>
          <div style={{ marginTop:8, color:"#64748b" }}>
            * ตรวจดูคีย์ <code>errors.file</code> และแก้เป็นไฟล์ .csv
          </div>
        </div>
      )}

      {result && (
        <div style={{ background:"#f1f5f9", border:"1px solid #e2e8f0", padding:12, borderRadius:8, marginTop:10 }}>
          <div style={{ display:"flex", gap:16, flexWrap:"wrap", marginBottom:8 }}>
            <div>เพิ่มใหม่: <b>{result.imported ?? 0}</b> คน</div>
            <div>ข้าม: <b>{result.skipped ?? 0}</b> คน</div>
          </div>

          {(result.errors?.length) ? (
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
                  {result.errors.map((e, i) => (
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
  );
}
