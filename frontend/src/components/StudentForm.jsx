// src/pages/StudentForm.jsx
import React, { useState } from "react";
import "./StudentForm.css";
import api from "../services/api";
import { useNavigate, useLocation } from "react-router-dom";

const CLASS_LEVELS = ["บริบาล 1", "บริบาล 2", "บริบาล 3"];

export default function StudentForm() {
  const navigate = useNavigate();
  const location = useLocation();
  const defaultClass = location.state?.defaultClass ?? "";

  // --- state ---
  const [form, setForm] = useState({
    number: "",
    first_name: "",
    last_name: "",
    student_id: "",
    citizen_id: "",
    birthdate: "",        // ใช้ชื่อนี้ในฟอร์ม แล้ว map ไป birthday ตอนส่ง
    phone: "",
    father_name: "",
    father_job: "",
    mother_name: "",
    mother_job: "",
    class_level: defaultClass, // เลือกชั้น
  });

  const [errors, setErrors] = useState({});

  // --- handlers: ประกาศไว้ก่อนการใช้งานใน JSX ---
  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((p) => ({ ...p, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrors({});

    // map ฟิลด์ให้ตรงกับ Laravel
    const payload = {
      number:      form.number,
      fullname:    `${form.first_name} ${form.last_name}`.trim(),
      student_id:  form.student_id,
      citizen_id:  form.citizen_id,
      birthday:    form.birthdate,            // <- map birthdate -> birthday
      father_name: form.father_name || null,
      father_job:  form.father_job  || null,
      mother_name: form.mother_name || null,
      mother_job:  form.mother_job  || null,
      phone:       form.phone       || null,
      class_level: form.class_level || null,  // <- เพิ่มส่งชั้นเรียนไป backend
    };

    try {
      const { data } = await api.post("/students", payload);
      navigate("/admin-dashboard", {
        state: {
          flash: "เพิ่มนักเรียนสำเร็จ",
          newStudent: data.data,
        },
      });
    } catch (err) {
      if (err.response?.status === 422) {
        setErrors(err.response.data.errors || {});
      } else {
        alert(err.response?.data?.message || "เกิดข้อผิดพลาด");
      }
    }
  };

  return (
    <div className="page-wrap">
      <div className="form-card">
        <form onSubmit={handleSubmit}>
          <div className="grid-2">
            <div className="field">
              <label>เลขที่ <span className="req">*</span></label>
              <input name="number" value={form.number} onChange={handleChange} required />
              {errors.number && <small className="error-text">{errors.number[0]}</small>}
            </div>
            <div className="field">
              <label>ชั้นเรียน <span className="req">*</span></label>
              <select
                name="class_level"
                value={form.class_level}
                onChange={handleChange}
                required
              >
                <option value="">— เลือกชั้นเรียน —</option>
                {CLASS_LEVELS.map((lv) => (
                  <option key={lv} value={lv}>{lv}</option>
                ))}
              </select>
              {errors.class_level && <small className="error-text">{errors.class_level[0]}</small>}
            </div>
          </div>

          <div className="grid-2">
            <div className="field">
              <label>ชื่อ <span className="req">*</span></label>
              <input name="first_name" value={form.first_name} onChange={handleChange} required />
            </div>
            <div className="field">
              <label>นามสกุล <span className="req">*</span></label>
              <input name="last_name" value={form.last_name} onChange={handleChange} required />
            </div>
          </div>

          <div className="grid-2">
            <div className="field">
              <label>เลขประจำตัวนักเรียน <span className="req">*</span></label>
              <input name="student_id" value={form.student_id} onChange={handleChange} required />
              {errors.student_id && <small className="error-text">{errors.student_id[0]}</small>}
            </div>
            <div className="field">
              <label>เลขบัตรประชาชน <span className="req">*</span></label>
              <input name="citizen_id" value={form.citizen_id} onChange={handleChange} maxLength={13} required />
              {errors.citizen_id && <small className="error-text">{errors.citizen_id[0]}</small>}
            </div>
          </div>

          <div className="grid-2">
            <div className="field">
              <label>วันเกิด <span className="req">*</span></label>
              <input type="date" name="birthdate" value={form.birthdate} onChange={handleChange} required />
              {errors.birthday && <small className="error-text">{errors.birthday[0]}</small>}
            </div>
          </div>

          <div className="section-box">
            <div className="section-title">ข้อมูลบิดา</div>
            <div className="grid-2">
              <div className="field">
                <label>ชื่อบิดา</label>
                <input name="father_name" value={form.father_name} onChange={handleChange} />
              </div>
              <div className="field">
                <label>อาชีพบิดา</label>
                <input name="father_job" value={form.father_job} onChange={handleChange} />
              </div>
            </div>

            <div className="section-title mt">ข้อมูลมารดา</div>
            <div className="grid-2">
              <div className="field">
                <label>ชื่อมารดา</label>
                <input name="mother_name" value={form.mother_name} onChange={handleChange} />
              </div>
              <div className="field">
                <label>อาชีพมารดา</label>
                <input name="mother_job" value={form.mother_job} onChange={handleChange} />
              </div>
            </div>
             <div className="field">
              <label>เบอร์โทร</label>
              <input name="phone" value={form.phone} onChange={handleChange} placeholder="081xxxxxxxx" />
              {errors.phone && <small className="error-text">{errors.phone[0]}</small>}
            </div>
          </div>

          <div className="btn-row">
            <button className="btn-secondary" type="button" onClick={() => navigate(-1)}>ยกเลิก</button>
            <button className="btn-primary" type="submit">บันทึก</button>
          </div>
        </form>
      </div>
    </div>
  );
}
