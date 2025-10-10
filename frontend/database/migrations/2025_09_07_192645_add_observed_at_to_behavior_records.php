<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        // 1) เพิ่ม observed_at (nullable ชั่วคราว)
        Schema::table('behavior_records', function (Blueprint $table) {
            if (!Schema::hasColumn('behavior_records', 'observed_at')) {
                $table->date('observed_at')->nullable()->after('student_id');
            }
        });

        // 2) ย้ายค่าจาก date -> observed_at (ถ้ามี)
        DB::table('behavior_records')
            ->whereNull('observed_at')
            ->update(['observed_at' => DB::raw('`date`')]);

        // 3) บังคับ NOT NULL และลบคอลัมน์ date (ถ้ามี)
        // หมายเหตุ: การใช้ ->change() บางครั้งต้องติดตั้ง doctrine/dbal
        // ถ้าเครื่องคุณยังไม่มี ให้ใช้ raw SQL ด้านล่างแทน
        try {
            Schema::table('behavior_records', function (Blueprint $table) {
                $table->date('observed_at')->nullable(false)->change();
            });
        } catch (\Throwable $e) {
            // Fallback สำหรับ MySQL ถ้าไม่ได้ติดตั้ง doctrine/dbal
            DB::statement('ALTER TABLE behavior_records MODIFY observed_at DATE NOT NULL');
        }

        if (Schema::hasColumn('behavior_records', 'date')) {
            Schema::table('behavior_records', function (Blueprint $table) {
                $table->dropColumn('date');
            });
        }
    }

    public function down(): void
    {
        // กลับทาง: สร้าง date ชั่วคราว เอาค่ากลับ แล้วลบ observed_at
        if (!Schema::hasColumn('behavior_records', 'date')) {
            Schema::table('behavior_records', function (Blueprint $table) {
                $table->date('date')->nullable()->after('student_id');
            });
        }

        // ย้ายค่ากลับ observed_at -> date
        DB::table('behavior_records')
            ->whereNull('date')
            ->update(['date' => DB::raw('`observed_at`')]);

        if (Schema::hasColumn('behavior_records', 'observed_at')) {
            Schema::table('behavior_records', function (Blueprint $table) {
                $table->dropColumn('observed_at');
            });
        }
    }
};
