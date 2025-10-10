// src/ThaiChildDevCenter.jsx
import React, { useState } from 'react';
import './App.css';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import ImageCarousel from "./components/Carousel";

import slide1 from './assets/a.jpg';
import slide2 from './assets/aa.jpg';
import slide3 from './assets/aaa.jpg';

export default function ThaiChildDevCenter() {
  const [showLogin, setShowLogin] = useState(false);
  const [showRegister, setShowRegister] = useState(false);

  // ✅ เปลี่ยนให้ล็อกอินด้วย "login" (อีเมลหรือชื่อผู้ใช้)
  const [loginForm, setLoginForm] = useState({ login: '', password: '' });

  // ✅ สมัครสมาชิกเพิ่ม username ด้วย
  const [registerForm, setRegisterForm] = useState({
    name: '',
    username: '',   // <-- ใหม่
    email: '',
    password: ''
  });

  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  // helper: เดินหน้าไปตาม role ที่ BE ส่งมา (รองรับทั้งเลขและสตริง)
  const goByRole = (role) => {
    const r = String(role).toLowerCase();
    if (r === '0' || r === 'admin') return navigate('/admin-dashboard', { replace: true });
    if (r === '2' || r === 'parent') return navigate('/parent-dashboard', { replace: true });
    // ค่าอื่นถือเป็นครู
    return navigate('/teacher-dashboard', { replace: true });
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      // ✅ ส่ง login (email หรือ username) ให้ AuthController
      const { data } = await axios.post('http://localhost:8000/api/login', {
        login: loginForm.login,
        password: loginForm.password,
      });

      localStorage.setItem('token', data.token);
      localStorage.setItem('role', data.user.role);
      localStorage.setItem('class_level', data.user.class_level || '');

      goByRole(data.user.role);
      setShowLogin(false);
    } catch (err) {
      alert(err?.response?.data?.message || 'เข้าสู่ระบบไม่สำเร็จ');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      // ✅ สมัครสมาชิกพร้อม username
      const { data } = await axios.post('http://localhost:8000/api/register', {
        name: registerForm.name,
        username: registerForm.username,   // <-- ใหม่
        email: registerForm.email,
        password: registerForm.password,
      });

      // สมัครสำเร็จ (ปกติ role เริ่มต้นเป็น user/1 แล้วแต่ระบบ)
      localStorage.setItem('token', data.token);
      localStorage.setItem('role', data.user.role);
      localStorage.setItem('class_level', data.user.class_level || '');

      alert('สมัครสมาชิกสำเร็จ (ให้ผู้ดูแลระบบกำหนดบทบาทภายหลัง)');
      setShowRegister(false);
      navigate('/', { replace: true });
    } catch (err) {
      alert(err?.response?.data?.message || 'สมัครสมาชิกไม่สำเร็จ');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container">
      {/* Header */}
      <header className="header">
        <h1 className="logo">ศูนย์พัฒนาเด็กเล็กบ้านน้ำบ่อ</h1>
        <div className="header-buttons">
          <button className="btn-secondary" onClick={() => setShowLogin(true)}>เข้าสู่ระบบ</button>
          <button className="btn-secondary" onClick={() => setShowRegister(true)}>สมัครสมาชิก</button>
        </div>
      </header>

      {/* Main */}
      <main className="main-content">
        <div className="welcome-section">
          <h2 className="main-title">ยินดีต้อนรับสู่ระบบ</h2>
          <h3 className="sub-title">บริการจัดการพัฒนาการเด็กเล็ก</h3>
          <p className="description">ติดตามและบันทึกพัฒนาการของเด็ก ๆ อย่างเป็นระบบ เพื่อการเติบโตที่ดีที่สุด</p>
          <p className="sub-description">ช่วยสร้างกิจกรรมและสิ่งแวดล้อมที่ดี</p>
        </div>

        <div className="about-section">
          <div className="about-content">
            <h3 className="about-title">เกี่ยวกับศูนย์</h3>
            <p className="about-text">
              เราเป็นศูนย์พัฒนาเด็กเล็กที่มุ่งเน้นการพัฒนาเด็กอย่างครบถ้วน 
              ด้วยระบบที่ทันสมัยและครูผู้สอนที่มีประสบการณ์
            </p>
            <p className="about-text">
              ระบบ <span className="highlight">SMART KID DEVELOPMENT</span> ช่วยให้ผู้ปกครองติดตามพัฒนาการลูกได้ใกล้ชิด
            </p>
          </div>

          <div className="about-image">
            <ImageCarousel
              images={[
                { src: slide1, alt: "บรรยากาศหน้าอาคาร" },
                { src: slide2, alt: "ห้องเรียนและสื่อการสอน" },
                { src: slide3, alt: "สนามเด็กเล่น" },
              ]}
              height={220}
              interval={4500}
              radius={12}
            />
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="footer">
        <div className="footer-content">
          <div className="footer-section">
            <h4 className="footer-title">ศูนย์พัฒนาเด็กเล็กบ้านน้ำบ่อ</h4>
            <p className="footer-text">Ban Nam Bo Child Development Center</p>
          </div>
          <div className="footer-section">
            <h4 className="footer-title">ที่อยู่</h4>
            <p className="footer-text">ต.น้ำบ่อ อ.ปะนาเระ จ.ปัตตานี</p>
          </div>
          <div className="footer-section">
            <h4 className="footer-title">โทรศัพท์</h4>
            <p className="footer-text">097-833-6646, 093-838-4343</p>
          </div>
        </div>
      </footer>

      {/* Login Modal */}
      {showLogin && (
        <div className="modal" onClick={() => setShowLogin(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h2>เข้าสู่ระบบ</h2>
            <form onSubmit={handleLogin}>
              {/* ✅ ช่องเดียว รองรับทั้งอีเมล/ชื่อผู้ใช้ */}
              <input
                type="text"
                placeholder="อีเมลหรือชื่อผู้ใช้"
                value={loginForm.login}
                onChange={(e) => setLoginForm({ ...loginForm, login: e.target.value })}
              />
              <input
                type="password"
                placeholder="รหัสผ่าน"
                value={loginForm.password}
                onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
              />
              <button className="btn-primary" type="submit" disabled={loading}>
                {loading ? 'กำลังเข้าสู่ระบบ...' : 'ยืนยัน'}
              </button>
              <button className="btn-close" type="button" onClick={() => setShowLogin(false)}>ปิด</button>
            </form>
          </div>
        </div>
      )}

      {/* Register Modal */}
      {showRegister && (
        <div className="modal" onClick={() => setShowRegister(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h2>สมัครสมาชิก</h2>
            <form onSubmit={handleRegister}>
              <input
                type="text"
                placeholder="ชื่อ-สกุล"
                value={registerForm.name}
                onChange={(e) => setRegisterForm({ ...registerForm, name: e.target.value })}
              />
              {/* ✅ ช่อง username ใหม่ */}
              <input
                type="text"
                placeholder="ชื่อผู้ใช้ (username)"
                value={registerForm.username}
                onChange={(e) => setRegisterForm({ ...registerForm, username: e.target.value })}
              />
              <input
                type="email"
                placeholder="อีเมล"
                value={registerForm.email}
                onChange={(e) => setRegisterForm({ ...registerForm, email: e.target.value })}
              />
              <input
                type="password"
                placeholder="รหัสผ่าน"
                value={registerForm.password}
                onChange={(e) => setRegisterForm({ ...registerForm, password: e.target.value })}
              />
              <button className="btn-primary" type="submit" disabled={loading}>
                {loading ? 'กำลังสมัคร...' : 'สมัคร'}
              </button>
              <button className="btn-close" type="button" onClick={() => setShowRegister(false)}>ปิด</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
