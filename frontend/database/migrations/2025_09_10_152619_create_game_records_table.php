<?php

// database/migrations/2025_09_XX_000000_create_game_records_table.php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void {
        Schema::create('game_records', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('student_id')->index();
            $table->date('observed_at')->index(); // ว/ด/ป ประเมิน
            // 3=ดีมาก, 2=ดี, 1=พอใช้
            $table->enum('understanding', ['1','2','3'])->nullable(); // ความเข้าใจในการเล่นเกม
            $table->enum('correctness',   ['1','2','3'])->nullable(); // ความถูกต้องในการเล่นเกม
            $table->enum('waiting_tidy',  ['1','2','3'])->nullable(); // การรอคอยและเก็บของเข้าที่
            $table->string('notes', 2000)->nullable();
            $table->timestamps();

            $table->unique(['student_id','observed_at']);
        });
    }
    public function down(): void {
        Schema::dropIfExists('game_records');
    }
};

