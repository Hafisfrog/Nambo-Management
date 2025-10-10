<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('behavior_records', function (Blueprint $table) {
            if (!Schema::hasColumn('behavior_records', 'intervention')) {
                // ใช้ text ถ้าข้อความยาว ๆ, ถ้าสั้นพอ string(1000) ก็ได้
                $table->text('intervention')->nullable()->after('behavior');
            }
        });
    }

    public function down(): void
    {
        Schema::table('behavior_records', function (Blueprint $table) {
            if (Schema::hasColumn('behavior_records', 'intervention')) {
                $table->dropColumn('intervention');
            }
        });
    }
};
