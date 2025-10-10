import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import Swal from 'sweetalert2';
import './StudentList.css';

function StudentList() {
  const [students, setStudents] = useState([]);

  // โหลดข้อมูลนักเรียน
  const fetchStudents = () => {
    axios.get('http://localhost:8000/api/students')
      .then(res => setStudents(res.data))
      .catch(err => console.error("โหลดข้อมูลไม่สำเร็จ", err));
  };

  useEffect(() => {
    fetchStudents();
  }, []);

  // ฟังก์ชันลบนักเรียน
  const handleDelete = (id) => {
    Swal.fire({
      title: 'คุณแน่ใจหรือไม่?',
      text: "คุณต้องการลบนักเรียนคนนี้หรือไม่",
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#3085d6',
      confirmButtonText: 'ลบ',
      cancelButtonText: 'ยกเลิก'
    }).then((result) => {
      if (result.isConfirmed) {
        axios.delete(`http://localhost:8000/api/students/${id}`)
          .then(() => {
            Swal.fire('ลบแล้ว!', 'ข้อมูลถูกลบเรียบร้อย', 'success');
            fetchStudents(); // โหลดข้อมูลใหม่หลังลบ
          })
          .catch(() => Swal.fire('ผิดพลาด', 'ไม่สามารถลบข้อมูลได้', 'error'));
      }
    });
  };

  return (
    <div className="table-container">
      <h2>รายชื่อนักเรียน</h2>
      <Link to="/students/create" className="add-btn">+ เพิ่มนักเรียน</Link>
      <table className="table">
        <thead>
          <tr>
            <th>เลขที่</th>
            <th>ชื่อ</th>
            <th>รหัสนักเรียน</th>
            <th>เลขบัตรประชาชน</th>
            <th>วันเกิด</th>
            <th>ชื่อบิดา</th>
            <th>อาชีพบิดา</th>
            <th>ชื่อมารดา</th>
            <th>อาชีพมารดา</th>
            <th>เบอร์โทร</th>
            <th>จัดการ</th>
          </tr>
        </thead>
        <tbody>
          {students.map((s) => (
            <tr key={s.id}>
              <td>{s.number}</td>
              <td>{s.fullname}</td>
              <td>{s.student_id}</td>
              <td>{s.citizen_id}</td>
              <td>{s.birthday}</td>
              <td>{s.father_name}</td>
              <td>{s.father_job}</td>
              <td>{s.mother_name}</td>
              <td>{s.mother_job}</td>
              <td>{s.phone}</td>
              <td>
                <Link to={`/students/edit/${s.id}`} className="btn btn-edit">แก้ไข</Link>{' '}
                <button 
                  className="btn btn-delete" 
                  onClick={() => handleDelete(s.id)}
                >
                  ลบ
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default StudentList;
