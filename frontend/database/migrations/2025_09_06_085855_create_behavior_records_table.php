<?php
// database/migrations/2025_09_07_000000_create_behavior_records_table.php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void {
       Schema::create('behavior_records', function (Blueprint $table) {
    $table->id();
    $table->unsignedBigInteger('student_id');
    $table->date('observed_at');               // ✅ ใช้ observed_at
    $table->text('behavior');                  // พฤติกรรมที่แสดงออก
    $table->text('intervention')->nullable();  // แนวทางอบรมแก้ไข
    $table->timestamps();

    $table->foreign('student_id')->references('id')->on('students')->onDelete('cascade');
    $table->index(['student_id','observed_at']);
});
    }

    public function down(): void {
        Schema::dropIfExists('behavior_records');
    }
};
