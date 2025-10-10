<?php

// database/migrations/2025_09_08_000000_create_experience_observations_table.php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void {
        Schema::create('experience_observations', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('student_id')->index();
            $table->string('month', 7)->index(); // 'YYYY-MM'
            // เกณฑ์ 3 หัวข้อ: A=ดีมาก, B=ดี, C=พอใช้  (จะเก็บเป็น 'A'|'B'|'C')
            $table->enum('talk_opinion', ['A','B','C'])->nullable();   // การสนทนาและแสดงความคิดเห็น
            $table->enum('answering',    ['A','B','C'])->nullable();   // การตอบคำถาม
            $table->enum('express',      ['A','B','C'])->nullable();   // ความกล้าแสดงออก
            $table->text('summary')->nullable();  // ช่อง “สรุป” ถ้าต้องการ
            $table->timestamps();

            $table->unique(['student_id','month']); // upsert รายเดือน/คน
            $table->foreign('student_id')->references('id')->on('students')->cascadeOnDelete();
        });
    }
    public function down(): void {
        Schema::dropIfExists('experience_observations');
    }
};
