<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void {
        Schema::create('body_checks', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('student_id')->index();
            $table->date('date')->index();              // YYYY-MM-DD
            // parts JSON: เก็บผลตรวจแต่ละอวัยวะ เช่น hair, eyes, ears, mouth, teeth, nose, throat, nails, skin, clothes ฯลฯ
            // โครง: { hair:{status:"ok|bad|absent", note:""}, eyes:{status:"ok"...}, ... }
            $table->json('parts')->nullable();
            $table->timestamps();

            $table->unique(['student_id','date']);     // กันซ้ำวันเดียวกัน
        });
    }
    public function down(): void { Schema::dropIfExists('body_checks'); }
};
