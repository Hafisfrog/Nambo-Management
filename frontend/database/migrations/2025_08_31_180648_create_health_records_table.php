<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void {
        Schema::create('health_records', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('student_id');
            // เก็บเป็นข้อความรูปแบบ YYYY-MM เพื่อ query ง่าย ๆ ตรงกับ frontend
            $table->string('month', 7); // e.g. 2025-09

            $table->decimal('weight_kg', 5, 2)->nullable();
            $table->decimal('height_cm', 5, 2)->nullable();

            // เกรด A/B/C
            $table->string('hair', 1)->nullable();
            $table->string('ear', 1)->nullable();
            $table->string('hand', 1)->nullable();
            $table->string('foot', 1)->nullable();
            $table->string('mouth', 1)->nullable();
            $table->string('nose', 1)->nullable();
            $table->string('eat', 1)->nullable();
            $table->string('eye', 1)->nullable();
            $table->string('skin', 1)->nullable();
            $table->string('clothes', 1)->nullable();

            $table->text('notes')->nullable();

            $table->timestamps();

            $table->foreign('student_id')->references('id')->on('students')->onDelete('cascade');
            $table->unique(['student_id','month']); // เดือนละ 1 แถว ต่อคน
        });
    }

    public function down(): void {
        Schema::dropIfExists('health_records');
    }
};
