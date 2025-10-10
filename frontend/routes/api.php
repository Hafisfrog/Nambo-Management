<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\StudentController;
use App\Http\Controllers\AdminUserController;
use App\Http\Controllers\AttendanceController;
use App\Http\Controllers\HealthRecordController;
use App\Http\Controllers\BrushingController;
use App\Http\Controllers\MilkController;
use App\Http\Controllers\BehaviorRecordController;
use App\Http\Controllers\ExperienceObservationController;
use App\Http\Controllers\MovementObservationController;
use App\Http\Controllers\CreativeRecordController;
use App\Http\Controllers\OutdoorRecordController;
use App\Http\Controllers\GameRecordController;
use App\Http\Controllers\FreeplayController;
use App\Http\Controllers\PhysicalRecordController;
// use App\Http\Controllers\PhysicalHealthRecordController;
use App\Http\Controllers\BodyCheckMonthlyController;


// ========== Public Auth ==========
Route::post('/register', [AuthController::class,'register']);
Route::post('/login',    [AuthController::class,'login']);

// ========== Protected (ต้องมี token) ==========
Route::middleware('auth:sanctum')->group(function () {

    // current user
    Route::get('/user', function (Request $request) {
        return $request->user();
    });

    // ===== ทุก role ที่ล็อกอินแล้วใช้งานได้ =====
    // Students - อ่านรายการ/ดูรายคน
    Route::get('/students', [StudentController::class, 'index']);
    Route::post('/students', [StudentController::class, 'store']);
    Route::get('/students/{student}', [StudentController::class, 'show']);
    Route::patch('/students/{student}', [StudentController::class, 'update']);
    Route::delete('/students/{student}', [StudentController::class, 'destroy']);

    Route::patch('/students/{student}/class', [StudentController::class, 'updateClass']);

    Route::post('/students/promote', [StudentController::class, 'promote']); // เลื่อนกลุ่ม
    Route::post('/students/rollup',  [StudentController::class, 'rollup']);  // เลื่อนทั้งรุ่น

    // Attendance - เช็คชื่อรายวัน + บันทึก + สรุปรายเดือน
    Route::get('/attendance',            [AttendanceController::class, 'index']);           // fetch by date
    Route::post('/attendance',           [AttendanceController::class, 'store']);           // save day
    Route::get('/attendance/summary',    [AttendanceController::class, 'monthlySummary']);  // monthly summary
    Route::get('/attendance/calendar', [AttendanceController::class, 'calendar']); 
    Route::get('/attendance/monthly-grid', [AttendanceController::class, 'monthlyGrid']);

    // Health Records - อ่านรายเดือน + บันทึกรายแถว + สถิติ
    Route::get('/health', [HealthRecordController::class, 'index']); // มีอยู่แล้ว
    Route::post('/health', [HealthRecordController::class, 'store']); // บันทึกรายแถว
    Route::get('/health/stats',  [HealthRecordController::class, 'stats']); // ⬅️ สถิติหน้า Home

    
    Route::get('/brushing',  [BrushingController::class, 'index']);  // ?month=2025-08
    Route::post('/brushing', [BrushingController::class, 'store']); // {date, present_students[]}
    Route::get('/brushing/summary', [BrushingController::class, 'monthlySummary']); // ?year=2025&month=8&class=บริบาล 1
    Route::get('/brushing/monthly-grid', [BrushingController::class, 'monthlyGrid']);
    
   // routes/api.php
    Route::get('/milk', [MilkController::class,'index']);
    Route::post('/milk', [MilkController::class,'store']);
    Route::get('/milk/summary', [MilkController::class,'summary']);
    Route::get('/milk/monthly-grid', [MilkController::class,'monthlyGrid']);

    // Behavior Records - อ่านรายปี + บันทึกรายแถว พฤติกรรม+การแก้ไข
    Route::get('/behavior',         [BehaviorRecordController::class,'index']);   // ?year=2025&student_id= (optional)
    Route::post('/behavior',        [BehaviorRecordController::class,'store']);
    
    // กิจกรรม/ประสบการณ์
    Route::get('/experience',       [ExperienceObservationController::class,'index']); // ?month=YYYY-MM&class=บริบาล 1
    Route::post('/experience',      [ExperienceObservationController::class,'store']); // upsert รายคน/เดือน

    // การเคลื่อนไหว
   Route::get ('/movement',          [MovementObservationController::class, 'index']);
   Route::post('/movement',          [MovementObservationController::class, 'store']);
   Route::get ('/movement/summary',  [MovementObservationController::class, 'summary']);

   Route::get ('/creative',           [CreativeRecordController::class,'index']);
   Route::post('/creative',           [CreativeRecordController::class,'store']);
   Route::post('/creative/bulk',      [CreativeRecordController::class,'bulk']);
   Route::get ('/creative/summary',   [CreativeRecordController::class,'summary']);

    // กิจกรรมกลางแจ้ง
    Route::get ('/outdoor',           [OutdoorRecordController::class,'index']);
    Route::post('/outdoor',           [OutdoorRecordController::class,'store']);
    Route::post('/outdoor/bulk',      [OutdoorRecordController::class,'bulk']);
    Route::get ('/outdoor/summary',   [OutdoorRecordController::class,'monthly']);

    // กิจกรรมเกมการศึกษา
    Route::get ('/games',           [GameRecordController::class,'index']);
    Route::post('/games',           [GameRecordController::class,'store']);
    Route::post('/games/bulk',      [GameRecordController::class,'bulk']);
    Route::get ('/games/summary',   [GameRecordController::class,'monthly']);

    // กิจกรรมเล่นเสรี
    Route::get ('/freeplay',          [FreeplayController::class,'index']);
    Route::post('/freeplay',          [FreeplayController::class,'store']);
    Route::post('/freeplay/bulk',     [FreeplayController::class,'bulk']);
    Route::get ('/freeplay/summary',  [FreeplayController::class,'summary']);

    // บันทึกข้อมูลร่างกาย
    Route::get ('/physical',          [PhysicalRecordController::class,'index']);
    Route::post('/physical',          [PhysicalRecordController::class,'store']);
    Route::post('/physical/bulk',     [PhysicalRecordController::class,'bulk']);

    // บันทึกข้อมูลสุขภาพ
    Route::get ('/physical-health',          [PhysicalHealthRecordController::class,'index']);
    Route::post('/physical-health',          [PhysicalHealthRecordController::class,'store']);
    // Route::post('/physical-health/bulk',     [PhysicalHealthRecordController::class,'bulk']); 
    
    // ตรวจร่างกาย
    Route::get('/bodycheck/monthly',  [BodyCheckMonthlyController::class, 'index']);
    Route::post('/bodycheck/monthly', [BodyCheckMonthlyController::class, 'store']);




    // ===== Admin only =====
    Route::middleware('is_admin')->group(function () {
    Route::get('/users',               [AdminUserController::class,'index']);
    Route::patch('/users/{user}/role', [AdminUserController::class,'updateRole']);

        // เขียน/แก้/ลบ Students เฉพาะแอดมิน
    Route::post('/students',                 [StudentController::class,'store']);
    Route::put('/students/{student}',        [StudentController::class,'update']);
    Route::patch('/students/{student}',      [StudentController::class,'update']);
    Route::delete('/students/{student}',     [StudentController::class,'destroy']);
    });
});
