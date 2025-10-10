<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
  public function up()
{
    Schema::create('students', function (Blueprint $table) {
        $table->id();
        $table->string('number');
        $table->string('fullname');
        $table->string('student_id')->unique();
        $table->string('citizen_id')->unique();
        $table->date('birthday');
        $table->string('father_name')->nullable();
        $table->string('father_job')->nullable();
        $table->string('mother_name')->nullable();
        $table->string('mother_job')->nullable();
        $table->string('phone')->nullable();
        $table->timestamps();
    });
}


    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('students');
    }
};
