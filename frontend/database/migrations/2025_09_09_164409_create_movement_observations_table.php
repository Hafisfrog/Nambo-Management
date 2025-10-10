<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('movement_observations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('student_id')->constrained('students')->cascadeOnDelete();
            $table->string('month', 7)->index(); // YYYY-MM

            // 3 หัวข้อ (A/B/C) - ดีมาก/ดี/พอใช้
            $table->enum('body_movement',  ['A','B','C'])->nullable();  // เคลื่อนไหวส่วนต่างๆ ของร่างกาย
            $table->enum('gesture_follow', ['A','B','C'])->nullable();  // ทำท่าทางตามคำสั่งข้อตกลง
            $table->enum('fun_expression',['A','B','C'])->nullable();   // กล้าแสดงออกอย่างสนุกสนาน

            $table->text('summary')->nullable(); // ช่องสรุป (ถ้าต้องการ)
            $table->timestamps();

            $table->unique(['student_id','month']); // 1 คน/1 เดือน มี 1 แถว
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('movement_observations');
    }
};
