<?php

// database/migrations/2025_08_27_000000_create_behavior_observations_table.php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
  public function up(): void {
    Schema::create('behavior_observations', function (Blueprint $t) {
      $t->id();
      $t->unsignedBigInteger('student_id');
      $t->date('observed_at');              // ว/ด/ป
      $t->text('behavior');                 // พฤติกรรมที่แสดงออก
      $t->text('guidance')->nullable();     // แนวทางอบรมแก้ไข
      $t->timestamps();

      $t->index(['observed_at']);
      $t->foreign('student_id')->references('id')->on('students')->cascadeOnDelete();
    });
  }
  public function down(): void {
    Schema::dropIfExists('behavior_observations');
  }
};

