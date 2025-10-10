<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('body_checks_monthly', function (Blueprint $table) {
            $table->id();
            $table->string('month', 7)->index(); // YYYY-MM
            $table->unsignedBigInteger('student_id')->index();
            $table->json('parts')->nullable();   // JSON: { hair_face:{status,note}, ... }
            $table->timestamps();

            $table->unique(['student_id','month'], 'ux_bodychecks_monthly_student_month');
            // ถ้าต้องการ FK:
            // $table->foreign('student_id')->references('id')->on('students')->onDelete('cascade');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('body_checks_monthly');
    }
};
