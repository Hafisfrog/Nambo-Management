<?php

// database/migrations/2025_08_26_000101_create_milk_month_metrics_table.php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
  public function up(): void {
    Schema::create('milk_month_metrics', function (Blueprint $t) {
      $t->id();
      $t->unsignedBigInteger('student_id');
      $t->date('month'); // เก็บเป็นวันที่ 1 ของเดือน เช่น 2025-08-01
      $t->decimal('weight_kg', 6, 2)->nullable();
      $t->decimal('height_cm', 6, 2)->nullable();
      $t->timestamps();

      $t->unique(['student_id','month']);
      $t->index(['month']);
      $t->foreign('student_id')->references('id')->on('students')->cascadeOnDelete();
    });
  }
  public function down(): void { Schema::dropIfExists('milk_month_metrics'); }
};

