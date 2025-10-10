<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void {
        Schema::create('creative_records', function (Blueprint $table) {
            $table->id();
            $table->foreignId('student_id')->constrained('students')->cascadeOnDelete();
            $table->date('observed_at'); // วันที่สังเกต
            // 1=พอใช้, 2=ดี, 3=ดีมาก (nullable เพื่อให้บันทึกทีละหัวข้อได้)
            $table->enum('coordination', ['1','2','3'])->nullable(); // มีกิจตามีความประสานสัมพันธ์กัน
            $table->enum('originality', ['1','2','3'])->nullable();  // ผลงานมีความแปลกใหม่
            $table->enum('expression', ['1','2','3'])->nullable();   // การใช้ภาษาอธิบายผลงาน
            $table->text('notes')->nullable();
            $table->timestamps();

            $table->unique(['student_id','observed_at']); // 1 วัน ต่อ 1 เรคอร์ด
        });
    }
    public function down(): void {
        Schema::dropIfExists('creative_records');
    }
};
