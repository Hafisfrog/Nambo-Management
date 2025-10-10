<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void {
        Schema::create('physical_health_records', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('student_id')->index();
            $table->unsignedSmallInteger('year')->index();     // ปีการศึกษา เช่น 2025
            $table->unsignedTinyInteger('term')->index();      // ภาคเรียน 1|2

            // การตรวจสุขภาพปากและฟัน (ป) — ภาคเรียน 1
            $table->boolean('dental_jun')->nullable();         // มิ.ย.
            $table->boolean('dental_sep')->nullable();         // ก.ย.
            $table->string('dental_sum_t1')->nullable();       // สรุป ภาคเรียน 1 (ข้อความสั้น ๆ)

            // ภาคเรียน 2
            $table->boolean('dental_dec')->nullable();         // ธ.ค.
            $table->boolean('dental_feb')->nullable();         // ก.พ.
            $table->string('dental_sum_t2')->nullable();       // สรุป ภาคเรียน 2

            // บันทึกการรับบริการทางสุขภาพ — การให้ภูมิคุ้มกัน / การตรวจสุขภาพ
            $table->boolean('immunization_t1')->nullable();    // ได้รับในภาคเรียน 1 ?
            $table->boolean('immunization_t2')->nullable();    // ได้รับในภาคเรียน 2 ?
            $table->string('immunization_note')->nullable();   // หมายเหตุ

            $table->boolean('healthcheck_t1')->nullable();     // ตรวจสุขภาพ ภาคเรียน 1 ?
            $table->boolean('healthcheck_t2')->nullable();     // ตรวจสุขภาพ ภาคเรียน 2 ?
            $table->string('healthcheck_note')->nullable();    // หมายเหตุ

            $table->timestamps();

            $table->unique(['student_id','year','term']);      // upsert ตามคีย์นี้
        });
    }

    public function down(): void {
        Schema::dropIfExists('physical_health_records');
    }
};
