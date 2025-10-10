<?php
// database/migrations/2025_09_15_000001_make_student_number_nullable.php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('students', function (Blueprint $table) {
            // เปลี่ยนคอลัมน์ number ให้เป็น nullable
            $table->integer('number')->nullable()->change();
        });
    }

    public function down(): void
    {
        Schema::table('students', function (Blueprint $table) {
            // กลับเป็น not null (ถ้าจำเป็น)
            $table->integer('number')->nullable(false)->change();
        });
    }
};
