<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('attendances', function (Blueprint $table) {
            $table->id();

            // FK ไปยัง students.id
            $table->unsignedBigInteger('student_id');
            $table->date('date');                 // วันที่เช็คชื่อ
            $table->boolean('present')->default(false); // มาเรียนหรือไม่

            $table->timestamps();

            // ความสัมพันธ์ + ลบตาม (ถ้าลบนักเรียนให้ลบ attendance ด้วย)
            $table->foreign('student_id')
                  ->references('id')->on('students')
                  ->onDelete('cascade');

            // ไม่ให้ซ้ำในวันเดียวกัน: นักเรียน 1 คนมีได้แค่ 1 แถวต่อวัน
            $table->unique(['student_id', 'date']);

            // ดัชนีช่วย query รายเดือน/รายวัน
            $table->index(['date']);
            $table->index(['student_id', 'date']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('attendances');
    }
};
