<?php

// database/migrations/2025_09_08_000000_create_freeplay_records_table.php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void {
        Schema::create('freeplay_records', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('student_id');
            $table->date('observed_at');              // วันที่บันทึก (รายวัน)
            $table->enum('adaptation', ['1','2','3'])->nullable();        // ปรับตัวในการเล่น
            $table->enum('communication', ['1','2','3'])->nullable();     // สื่อสาร/แสดงออกกับเพื่อน
            $table->enum('attention_span', ['1','2','3'])->nullable();    // ระยะเวลาสนใจการเล่น
            $table->text('notes')->nullable();
            $table->timestamps();

            $table->foreign('student_id')->references('id')->on('students')->cascadeOnDelete();
            $table->unique(['student_id','observed_at']); // upsert รายคน/รายวัน
        });
    }
    public function down(): void {
        Schema::dropIfExists('freeplay_records');
    }
};
