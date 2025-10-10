// src/components/SidebarTeacher.jsx
import React from "react";
import { Link, useLocation } from "react-router-dom";
import {
  FiUsers, FiHeart, FiSmile, FiBookOpen, FiShield,
  FiTrendingUp, FiActivity, FiSun, FiLayers, FiAperture, FiFlag, FiDownload, FiUploadCloud
} from "react-icons/fi";

function normalizeClass(raw) {
  const c = String(raw || "").toLowerCase().replace(/\s+/g, " ").trim();
  if (!c) return "";
  if (c === "1" || /บริบาล\s*1/.test(c)) return "บริบาล 1";
  if (c === "2" || /บริบาล\s*2/.test(c)) return "บริบาล 2";
  if (c === "3" || /บริบาล\s*3/.test(c)) return "บริบาล 3";
  return "";
}

export default function SidebarTeacher({ me }) {
  const loc = useLocation();
  const isActive = (prefix) => loc.pathname.startsWith(prefix);

  const clsRaw = me?.class_level || localStorage.getItem("class_level") || "";
  const cls = normalizeClass(clsRaw);
  const today = new Date();
  const y = today.getFullYear();
  const m = String(today.getMonth() + 1).padStart(2, "0");
  const d = String(today.getDate()).padStart(2, "0");
  const ym = `${y}-${m}`;
  const ymd = `${y}-${m}-${d}`;

  const toMyOr = (hasClassPath, fallback) => (cls ? hasClassPath : fallback);

  return (
    <aside className="td-sidebar">
      <div className="brand">SMART KID</div>

      {/* แผงข้อมูลครู */}
      <div className="me-panel">
        <div className="avatar">{(me?.name || "T").charAt(0).toUpperCase()}</div>
        <div className="me-info">
          <div className="me-name">{me?.name || "-"}</div>
          <div className="me-sub">
            {(me?.role || "-")}
            {me?.class_level ? ` • ${me.class_level}` : ""}
          </div>
        </div>
      </div>


      {me?.role === "admin" && (
        <NavLink to="/students-import" className="nav-item">
          <FiUploadCloud /> นำเข้ารายชื่อนักเรียน
        </NavLink>
      )}

      {/* เมนู - ถ้ามีชั้น → พาไปหน้าบันทึกของชั้นนั้นทันที */}
      <nav className="nav">
        <Link
          to={cls ? `/reports/all/${encodeURIComponent(cls)}` : "/reports/all"}
          className="nav-item"
        >
          <FiDownload /> รายงาน (ทั้งหมด)
        </Link>

        <Link
          to="/teacher-dashboard"
          className={`nav-item ${isActive("/teacher-dashboard") ? "selected" : ""}`}
        >
          <FiUsers /> รายชื่อนักเรียน
        </Link>

        <Link
          to={toMyOr(`/attendance/${encodeURIComponent(cls)}`, "/attendance")}
          className={`nav-item ${isActive("/attendance") ? "selected" : ""}`}
        >
          <FiBookOpen /> เช็คมาเรียน(รายวัน)
        </Link>
        

        <Link
          to={toMyOr(`/tooth-brushing/${encodeURIComponent(cls)}?date=${ymd}`, "/tooth-brushing")}
          className={`nav-item ${isActive("/tooth-brushing") ? "selected" : ""}`}
        >
          <FiSmile /> แปรงฟัน(รายวัน)
        </Link>

        <Link
          to={toMyOr(`/milk/${encodeURIComponent(cls)}?date=${ymd}`, "/milk")}
          className={`nav-item ${isActive("/milk") ? "selected" : ""}`}
        >
          <FiSmile /> อาหารเสริม/นม(รายวัน)
        </Link>

        <Link
          to={toMyOr(`/body-check/${encodeURIComponent(cls)}?date=${ymd}`, "/body-check")}
          className={`nav-item ${isActive("/body-check") ? "selected" : ""}`}
        >
          <FiShield /> ความสะอาดนักเรียน(รายวัน)
        </Link>

        <Link
          to={toMyOr(`/health-record/${encodeURIComponent(cls)}`, "/health-home")}
          className={`nav-item ${isActive("/health-record") || isActive("/health-home") ? "selected" : ""}`}
        >
          <FiHeart /> สุขภาพอนามัย(รายเดือน)
        </Link>

        <Link
          to={cls ? `/behavior-annual/${encodeURIComponent(cls)}` : "/behavior-annual"}
          className={`nav-item ${isActive("/behavior-annual") ? "selected" : ""}`}
        >
          <FiSmile /> แบบสังเกตพฤติกรรม(ปีการศึกษา)
        </Link>

        <Link
          to={toMyOr(`/physical/${encodeURIComponent(cls)}?month=${ym}`, "/physical")}
          className={`nav-item ${isActive("/physical") ? "selected" : ""}`}
        >
          <FiActivity /> พัฒนาการร่างกาย(รายเทอม)
        </Link>

        {/* กลุ่มกิจกรรมที่ “ไม่ต้องเทอม” ตามที่คุณขอให้เรียบง่าย */}
        <Link
          to={cls ? `/experience/${encodeURIComponent(cls)}` : "/experience"}
          className={`nav-item ${isActive("/experience") ? "selected" : ""}`}
        >
          <FiSun /> เสริมประสบการณ์(รายเทอม)
        </Link>

        <Link
          to={cls ? `/movement/${encodeURIComponent(cls)}` : "/movement"}
          className={`nav-item ${isActive("/movement") ? "selected" : ""}`}
        >
          <FiLayers /> เคลื่อนไหวและจังหวะ(รายเทอม)
        </Link>

        <Link
          to={cls ? `/creative/${encodeURIComponent(cls)}` : "/creative"}
          className={`nav-item ${isActive("/creative") ? "selected" : ""}`}
        >
          <FiAperture /> กิจกรรมสร้างสรรค์(รายเทอม)
        </Link>
        <Link
          to={cls ? `/outdoor/${encodeURIComponent(cls)}/term` : "/outdoor"}
          className={`nav-item ${isActive("/outdoor") ? "selected" : ""}`}
        >
          <FiFlag /> กิจกรรมกลางแจ้ง(รายเทอม)
        </Link>

        <Link
          to={cls ? `/games/${encodeURIComponent(cls)}/term` : "/games"}
          className={`nav-item ${isActive("/games") ? "selected" : ""}`}
        >
          <FiFlag /> เกมการศึกษา(รายเทอม)
        </Link>

        <Link
          to={cls ? `/freeplay/${encodeURIComponent(cls)}` : "/freeplay"}
          className={`nav-item ${isActive("/freeplay") ? "selected" : ""}`}
        >
          <FiFlag /> กิจกรรมเสรี(รายเทอม)
        </Link>
      </nav>
    </aside>
  );
}
