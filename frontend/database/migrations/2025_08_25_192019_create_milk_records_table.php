// database/migrations/2025_08_26_000100_create_milk_records_table.php
<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
  public function up(): void {
    Schema::create('milk_records', function (Blueprint $t) {
      $t->id();
      $t->unsignedBigInteger('student_id');
      $t->date('date');
      $t->boolean('drank')->default(false);
      $t->timestamps();

      $t->index(['date']);
      $t->index(['student_id','date']);
      $t->foreign('student_id')->references('id')->on('students')->cascadeOnDelete();
    });
  }
  public function down(): void { Schema::dropIfExists('milk_records'); }
};
