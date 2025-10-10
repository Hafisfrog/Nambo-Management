<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('experience_observations', function (Blueprint $table) {
            if (!Schema::hasColumn('experience_observations', 'year')) {
                $table->integer('year')->nullable()->after('id');
            }
            if (!Schema::hasColumn('experience_observations', 'term')) {
                $table->tinyInteger('term')->nullable()->after('year'); // 1 หรือ 2
            }
            // unique ป้องกันซ้ำใน 1 เทอม
            if (!Schema::hasColumn('experience_observations', 'student_id')) {
                // ถ้าเดิมมีอยู่แล้ว ข้ามบรรทัดนี้
                $table->unsignedBigInteger('student_id')->after('term')->index();
            }

            // ใส่ unique แบบมีเงื่อนไขว่าคอลัมน์มีอยู่แล้ว
            $table->unique(['student_id','year','term'], 'ux_expobs_student_year_term');
        });
    }

    public function down(): void
    {
        Schema::table('experience_observations', function (Blueprint $table) {
            $table->dropUnique('ux_expobs_student_year_term');
            if (Schema::hasColumn('experience_observations', 'term')) $table->dropColumn('term');
            if (Schema::hasColumn('experience_observations', 'year')) $table->dropColumn('year');
        });
    }
};

