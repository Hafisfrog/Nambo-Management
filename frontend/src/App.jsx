// src/App.jsx

import React from "react";
import { Routes, Route } from "react-router-dom";
// import { AuthProvider, useAuth } from "./context/AuthContext";
// หน้าหลัก
import ThaiChildDevCenter from "./ThaiChildDevCenter";
// importรายชื่อนักเรียน
import StudentsImport from "./pages/StudentsImport";

import AdminDashboard from "./pages/AdminDashboard";
import TeacherDashboard from "./pages/TeacherDashboard";
import ParentDashboard from "./pages/ParentDashboard";

import StudentForm from "./components/StudentForm";
import ProtectedRoute from "./components/ProtectedRoute";

import AttendanceHome from "./pages/AttendanceHome";
import AttendanceClass from "./pages/AttendanceClass";
import AttendanceMonthly from "./pages/AttendanceMonthly"; // ต้องมีไฟล์จริง

import HealthRecord from "./pages/HealthRecord";
import HealthHome from "./pages/HealthHome"; // ยังไม่ใช้ก็คอมเมนต์ไว้ก่อน
import HealthSummary from "./pages/HealthSummary";
import HealthStudentSummary from "./pages/HealthStudentSummary";

import ToothBrushing from "./pages/ToothBrushing";
import ToothBrushingHome from "./pages/ToothBrushingHome";
import ToothBrushingMonthly from "./pages/ToothBrushingMonthly";

import MilkHome from "./pages/MilkHome";
import MilkRecord from "./pages/MilkRecord";
import MilkMonthly from "./pages/MilkMonthly";

import BehaviorAnnual from "./pages/BehaviorAnnual";
import BehaviorHome from "./pages/BehaviorHome";

import ExperienceHome from "./pages/ExperienceHome";
import ExperienceClass from "./pages/ExperienceClass";

import MovementHome from "./pages/MovementHome";
import MovementClass from "./pages/MovementClass";
import MovementSummary from "./pages/MovementSummary";

import CreativeHome from "./pages/CreativeHome";
import CreativeClass from "./pages/CreativeClass";
import CreativeMonthly from "./pages/CreativeMonthly";

import OutdoorHome from "./pages/OutdoorHome";
import OutdoorClass from "./pages/OutdoorClass";
import OutdoorMonthly from "./pages/OutdoorMonthly";

import GameHome from "./pages/GameHome";
import GameClass from "./pages/GameClass";
import GameMonthly from "./pages/GameMonthly";

import FreeHome from "./pages/FreeHome";
import FreeClass from "./pages/FreeClass";
import FreeMonthly from "./pages/FreeMonthly";

import PhysicalHome from "./pages/PhysicalHome";
import PhysicalClass from "./pages/PhysicalClass";
import PhysicalTermSummary from "./pages/PhysicalTermSummary";

// import PhysicalHealthClass from "./pages/PhysicalHealthClass";
import BodyCheckHome from "./pages/BodyCheckHome";
import BodyCheckClass from "./pages/BodyCheckClass";
import BodyCheckMonthly from "./pages/BodyCheckMonthly";

import AllReports from "./pages/Reports/AllReports";
import HealthMonthlyReport from "./pages/Reports/HealthMonthlyReport";
import AttendanceMonthlyReport from "./pages/Reports/AttendanceMonthlyReport";
import BehaviorReport from "./pages/Reports/BehaviorReport.jsx";
import ExperienceReport from "./pages/Reports/ExperienceReport";
import MilkMonthlyReport from "./pages/Reports/MilkMonthlyReport.jsx";


function NotFound() {
  return <div style={{ padding: 16 }}>404 — ไม่พบหน้านี้</div>;
}

export default function App() {
  return (

    <Routes>
      <Route path="/" element={<ThaiChildDevCenter />} />
      {/* นำเข้ารายชื่อนักเรียน */}
      <Route
        path="/students-import"
        element={
          <ProtectedRoute allow={["admin"]}>
            <StudentsImport />
          </ProtectedRoute>
        }
      />

      <Route path="/reports/all/:className" element={<AllReports/>} />

      {/* Public */}
      <Route path="/students/create" element={<StudentForm />} />
      <Route path="/students/edit/:id" element={<StudentForm />} />
      {/* Attendance */}
      <Route path="/attendance" element={<AttendanceHome />} />
      <Route path="/attendance/:className" element={<AttendanceClass />} />
      <Route path="/attendance/:className/monthly" element={<AttendanceMonthly />} />
      {/* Health */}
      <Route path="/health-home" element={<HealthHome />} />
      <Route path="/health-record" element={<HealthRecord />} />
      <Route path="/health-record/:className" element={<HealthRecord />} />
      <Route path="/health-summary/:className" element={<HealthSummary />} />
      {/* tooth */}
      <Route path="/tooth-brushing" element={<ToothBrushingHome />} />
      <Route path="/tooth-brushing/:className" element={<ToothBrushing />} />
      <Route path="/tooth-brushing/:className/monthly" element={<ToothBrushingMonthly />} />
      {/* milk */}
      <Route path="/milk" element={<MilkHome />} />
      <Route path="/milk/:className" element={<MilkRecord />} />
      <Route path="/milk/:className/monthly" element={<MilkMonthly />} />
      {/* Behavior Observation */}
      <Route path="/behavior-home" element={<BehaviorHome />} />
      <Route path="/behavior-annual/:className" element={<BehaviorAnnual />} />
      {/* Experience Activities */}
      <Route path="/experience" element={<ExperienceHome />} />
      <Route path="/experience/:className" element={<ExperienceClass />} />
      {/* Movement Activities */}
      <Route path="/movement" element={<MovementHome />} />
      <Route path="/movement/:className" element={<MovementClass />} />
      <Route path="/movement/:className/summary" element={<MovementSummary />} />
      {/* Creative Activities */}
      <Route path="/creative" element={<CreativeHome />} />
      <Route path="/creative/:className" element={<CreativeClass />} />
      <Route path="/creative/:className/monthly" element={<CreativeMonthly />} />
      {/* Outdoor Activities */}
      <Route path="/outdoor" element={<OutdoorHome />} />
      <Route path="/outdoor/:className/term" element={<OutdoorClass />} />
      <Route path="/outdoor/:className/monthly" element={<OutdoorMonthly />} />
      {/* Educational Games */}
      <Route path="/games" element={<GameHome />} />
      <Route path="/games/:className/term" element={<GameClass />} />
      <Route path="/games/:className/monthly" element={<GameMonthly />} />
      {/* Free Play Activities */}
      <Route path="/freeplay" element={<FreeHome />} />
      <Route path="/freeplay/:className" element={<FreeClass />} />
      <Route path="/freeplay/:className/monthly" element={<FreeMonthly />} />
      {/* Physical Development */}
      <Route path="/physical" element={<PhysicalHome />} />
      <Route path="/physical/:className" element={<PhysicalClass />} />
      <Route path="/physical/:className/term-summary" element={<PhysicalTermSummary />} />
      {/* Body Check */}
      <Route path="/body-check" element={<BodyCheckHome />} />
      <Route path="/body-check/:className" element={<BodyCheckClass />} />
      <Route path="/body-check/:className/monthly" element={<BodyCheckMonthly />} />

      {/* Reporttttttt */}
      <Route path="/report/health-monthly/:className" element={<HealthMonthlyReport />} />
      <Route path="/reports/attendance-monthly/:className"element={<AttendanceMonthlyReport />}/>
      <Route path="/report/behavior-annual/:className"element={<BehaviorReport />}/>
      <Route path="/report/experience/:className"element={<ExperienceReport />}/>
      <Route path="/report/milk-monthly/:className"element={<MilkMonthlyReport />}/>

      {/* Protected */}
      <Route
        path="/admin-dashboard"
        element={
          <ProtectedRoute allow={["admin"]}>
            <AdminDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/teacher-dashboard"
        element={
          <ProtectedRoute allow={["teacher"]}>
            <TeacherDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/parent-dashboard"
        element={
          <ProtectedRoute allow={["parent"]}>
            <ParentDashboard />
          </ProtectedRoute>
        }
      />

      {/* Fallback */}
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
