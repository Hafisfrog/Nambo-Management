import React, { useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import './Login.css';

function Login() {
  const [login, setLogin] = useState('');   // ✅ เดิมเป็น email
  const [password, setPassword] = useState('');

  const handleLogin = async e => {
    e.preventDefault();
    try {
      const res = await axios.post('http://localhost:8000/api/login', {
        login,          // ✅ ส่ง login
        password,
      });

      localStorage.setItem('token', res.data.token);
      localStorage.setItem('role',  String(res.data.user.role)); // เก็บเป็นสตริงกันผิดพลาด

      // ให้แน่ใจว่า BE ส่ง role เป็นรูปแบบที่ FE ใช้ (เช่น 0 admin / 1 teacher / 2 parent)
      if (String(res.data.user.role) === '0') {
        navigate('/admin-dashboard');
      } else if (String(res.data.user.role) === '2') {
        navigate('/parent-home');     // ถ้ามีหน้าผปค.
      } else {
        navigate('/teacher-dashboard');
      }
    } catch (err) {
      alert(err?.response?.data?.message || 'Login failed');
    }
  };

  return (
    <div className="login-container">
      <div className="login-card">
        <h2 className="login-title">เข้าสู่ระบบ</h2>
        <p className="login-subtitle">ระบบบริหารจัดการพัฒนาการเด็กเล็ก</p>

        <form onSubmit={handleLogin}>
          <div className="form-group">
            <label>อีเมล</label>
            <input 
              type="email" 
              placeholder="your@email.com"
              value={email}
              onChange={e => setEmail(e.target.value)} 
              required
            />
          </div>

          <div className="form-group">
            <label>รหัสผ่าน</label>
            <input 
              type="password" 
              placeholder="••••••••"
              value={password}
              onChange={e => setPassword(e.target.value)} 
              required
            />
          </div>

          <button type="submit" className="btn-primary">เข้าสู่ระบบ</button>
          
        </form>
      </div>
    </div>
  );
}

export default Login;
