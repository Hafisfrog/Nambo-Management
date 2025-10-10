import React from "react";

export default function ParentDashboard() {
  return (
    <div className="dashboard-container">
      {/* Header */}
      <header className="dashboard-header">
        <h1>แดชบอร์ดผู้ปกครอง</h1>
        <p>ยินดีต้อนรับเข้าสู่ระบบศูนย์พัฒนาเด็กเล็กบ้านน้ำบ่อ</p>
      </header>

      {/* Navigation */}
      <nav className="dashboard-nav">
        <ul>
          <li><a href="#">ข้อมูลบุตรหลาน</a></li>
          <li><a href="#">บันทึกพัฒนาการ</a></li>
          <li><a href="#">ประกาศจากศูนย์</a></li>
          <li><a href="#">ติดต่อครู</a></li>
        </ul>
      </nav>

      {/* Main Content */}
      <main className="dashboard-main">
        <section className="card">
          <h2>ข้อมูลบุตรหลาน</h2>
          <p>ระบบจะแสดงข้อมูลนักเรียนที่เชื่อมโยงกับบัญชีผู้ปกครอง</p>
        </section>

        <section className="card">
          <h2>บันทึกพัฒนาการ</h2>
          <p>ติดตามพัฒนาการรายวัน/รายสัปดาห์ของเด็ก</p>
        </section>

        <section className="card">
          <h2>ประกาศจากศูนย์</h2>
          <p>ข่าวสาร กิจกรรม และประกาศสำคัญจากศูนย์พัฒนาเด็กเล็ก</p>
        </section>
      </main>
    </div>
  );
}
