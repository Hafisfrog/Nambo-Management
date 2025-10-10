// import React, { useState, useEffect } from "react";
// import axios from "axios";
// import { useNavigate } from "react-router-dom";
// import "./Attendance.css";

// function Attendance() {
//   const [students, setStudents] = useState([]);
//   const [attendance, setAttendance] = useState({});
//   const [date, setDate] = useState(() => new Date().toISOString().split("T")[0]);
//   const [month, setMonth] = useState(() => new Date().getMonth() + 1);
//   const [selectAll, setSelectAll] = useState(false);
//   const navigate = useNavigate();

//   useEffect(() => {
//     axios.get("http://localhost:8000/api/students")
//       .then(res => {
//         setStudents(res.data);
//         const initialState = {};
//         res.data.forEach(s => initialState[s.id] = false);
//         setAttendance(initialState);
//       })
//       .catch(err => console.error("โหลดนักเรียนไม่สำเร็จ", err));
//   }, []);

//   const handleCheck = (id) => {
//     setAttendance(prev => ({ ...prev, [id]: !prev[id] }));
//   };

//   const handleSelectAll = () => {
//     const newState = {};
//     students.forEach(s => newState[s.id] = !selectAll);
//     setAttendance(newState);
//     setSelectAll(!selectAll);
//   };

//   const handleSave = () => {
//     const presentStudents = Object.keys(attendance).filter(id => attendance[id]);
//     axios.post("http://localhost:8000/api/attendance", {
//       date,
//       month,
//       present_students: presentStudents
//     })
//     .then(() => alert("บันทึกสำเร็จ"))
//     .catch(() => alert("บันทึกไม่สำเร็จ"));
//   };

//   return (
//     <div className="attendance-container">
//       <h2>บันทึกการเข้าเรียน</h2>
      
//       <div className="form-group">
//         <label>วันที่:</label>
//         <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
//         <label>เดือน:</label>
//         <input type="number" min="1" max="12" value={month} onChange={(e) => setMonth(e.target.value)} />
//       </div>

//       <button onClick={handleSelectAll} className="btn-select-all">
//         {selectAll ? "ยกเลิกทั้งหมด" : "เลือกทั้งหมด"}
//       </button>

//       <table className="attendance-table">
//         <thead>
//           <tr>
//             <th>ชื่อ - สกุล</th>
//             <th>มาเรียน</th>
//           </tr>
//         </thead>
//         <tbody>
//           {students.map((s) => (
//             <tr key={s.id}>
//               <td>{s.fullname}</td>
//               <td>
//                 <input
//                   type="checkbox"
//                   checked={attendance[s.id] || false}
//                   onChange={() => handleCheck(s.id)}
//                 />
//               </td>
//             </tr>
//           ))}
//         </tbody>
//       </table>

//       <button onClick={handleSave} className="btn-save">บันทึก</button>

//       {/* ปุ่มย้อนกลับ */}
//       <button onClick={() => navigate("/teacher-dashboard")} className="btn-back">
//         ← กลับหน้าหลักครู
//       </button>
//     </div>
//   );
// }

// export default Attendance;
