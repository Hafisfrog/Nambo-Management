<?php
// database/migrations/2025_01_01_000000_create_milk_records_table.php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void {
        Schema::create('milk_records', function (Blueprint $table) {
            $table->id();
            $table->date('date');                 // YYYY-MM-DD
            $table->unsignedBigInteger('student_id');
            $table->boolean('drank')->default(false);
            $table->timestamps();

            $table->index(['date']);
            $table->foreign('student_id')->references('id')->on('students')->onDelete('cascade');
            // ถ้าอยากกันซ้ำในวันเดียวกันต่อคนเดียวกัน:
            // $table->unique(['date','student_id']);
        });
    }
    public function down(): void {
        Schema::dropIfExists('milk_records');
    }
};
