<?php

// database/migrations/2025_08_23_000000_create_health_records_table.php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void {
        Schema::create('health_records', function (Blueprint $t) {
            $t->id();
            $t->unsignedBigInteger('student_id');
            // ใช้วันแรกของเดือนเป็นตัวแทน “เดือน” เพื่อคิวรีง่าย
            $t->date('record_month'); // YYYY-MM-01
            $t->decimal('weight_kg', 5, 2)->nullable();
            $t->decimal('height_cm', 5, 2)->nullable();

            // เกรด A/B/C ต่อหัวข้อ
            $t->char('hair', 1)->nullable();
            $t->char('ear', 1)->nullable();
            $t->char('hand', 1)->nullable();
            $t->char('foot', 1)->nullable();
            $t->char('mouth', 1)->nullable();
            $t->char('nose', 1)->nullable();
            $t->char('eat', 1)->nullable();
            $t->char('eye', 1)->nullable();
            $t->char('skin', 1)->nullable();
            $t->char('clothes', 1)->nullable();

            $t->text('notes')->nullable();

            $t->timestamps();

            $t->foreign('student_id')->references('id')->on('students')->cascadeOnDelete();
            $t->unique(['student_id', 'record_month']); // 1 คน 1 รายการ/เดือน
            $t->index(['record_month']);
        });
    }
    public function down(): void {
        Schema::dropIfExists('health_records');
    }
};
