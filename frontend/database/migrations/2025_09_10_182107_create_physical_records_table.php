<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        if (!Schema::hasTable('physical_records')) {
            Schema::create('physical_records', function (Blueprint $table) {
                $table->id();
                $table->unsignedBigInteger('student_id')->index();
                $table->date('observed_at')->index(); // วันบันทึก (จะใช้เป็น 1 มิ.ย./ 1 ก.ย./ 1 ธ.ค./ 1 ก.พ. ได้)
                $table->decimal('weight_kg', 5, 2)->nullable();
                $table->decimal('height_cm', 5, 2)->nullable();
                $table->decimal('head_circum_cm', 5, 2)->nullable(); // เส้นรอบศีรษะ
                $table->timestamps();

                $table->unique(['student_id','observed_at']);
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('physical_records');
    }
};
