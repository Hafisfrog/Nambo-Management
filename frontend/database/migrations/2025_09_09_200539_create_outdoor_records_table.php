<?php

// database/migrations/2025_09_XX_000000_create_outdoor_records_table.php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void {
        Schema::create('outdoor_records', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('student_id')->index();
            $table->date('observed_at')->index(); // ว/ด/ป
            // ค่าประเมิน 3 ระดับ: 3=ดีมาก, 2=ดี, 1=พอใช้
            $table->enum('rule_understanding', ['1','2','3'])->nullable(); // เข้าใจในกติกาและข้อตกลง
            $table->enum('interest_play',     ['1','2','3'])->nullable(); // ความสนใจในการเล่น
            $table->enum('motor_skill',       ['1','2','3'])->nullable(); // กล้ามเนื้อเล็ก-ใหญ่ใช้งานคล่องแคล่ว
            $table->string('notes', 2000)->nullable();
            $table->timestamps();

            $table->unique(['student_id','observed_at']);
        });
    }
    public function down(): void {
        Schema::dropIfExists('outdoor_records');
    }
};

