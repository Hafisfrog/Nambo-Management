<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('attendances', function (Blueprint $table) {
            if (Schema::hasColumn('attendances', 'month')) {
                $table->dropColumn('month');
            }
        });
    }

    public function down(): void
    {
        Schema::table('attendances', function (Blueprint $table) {
            // rollback = เพิ่ม column กลับมา
            if (!Schema::hasColumn('attendances', 'month')) {
                $table->unsignedTinyInteger('month')->nullable()->after('date');
            }
        });
    }
};
