<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('attendances', function (Blueprint $table) {
            // ถ้ายังไม่มีคอลัมน์ status ให้เพิ่ม (string สั้น ๆ ก็พอ)
            if (!Schema::hasColumn('attendances', 'status')) {
                $table->string('status', 10)->default('absent')->after('student_id'); // present|leave|absent
            }

            // (ทางเลือก) ถ้ามีคอลัมน์ present แบบ boolean เดิมอยู่ และอยาก “map” ค่าเดิมเป็น status
            // ทำใน seeder/command หรือจะทำ SQL คร่าว ๆ ก็ได้:
            // UPDATE attendances SET status = 'present' WHERE present = 1;
            // UPDATE attendances SET status = 'absent'  WHERE present = 0 OR present IS NULL;
        });
    }

    public function down(): void
    {
        Schema::table('attendances', function (Blueprint $table) {
            if (Schema::hasColumn('attendances', 'status')) {
                $table->dropColumn('status');
            }
        });
    }
};

