<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration {
    public function up(): void {
        Schema::table('attendances', function (Blueprint $table) {
            $table->unsignedTinyInteger('month')->nullable()->after('date');
            $table->index('month');
        });

        // เติมค่า month จาก date เดิม
        DB::statement("UPDATE attendances SET month = MONTH(`date`) WHERE month IS NULL");
    }

    public function down(): void {
        Schema::table('attendances', function (Blueprint $table) {
            $table->dropIndex(['month']);
            $table->dropColumn('month');
        });
    }
};
