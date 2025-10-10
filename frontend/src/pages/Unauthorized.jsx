// src/pages/Unauthorized.jsx
import React from 'react';
import { Link } from 'react-router-dom';

function Unauthorized() {
  return (
    <div style={{ textAlign: 'center', marginTop: '50px' }}>
      <h2>⛔ ไม่มีสิทธิ์เข้าถึงหน้านี้</h2>
      <Link to="/">กลับหน้าหลัก</Link>
    </div>
  );
}

export default Unauthorized;
