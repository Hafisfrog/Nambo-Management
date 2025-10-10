<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('students', function (Blueprint $table) {
            if (!Schema::hasColumn('students','status')) {
                $table->string('status', 20)->default('active')->after('class_level'); // active|alumni
            }
            if (!Schema::hasColumn('students','graduated_at')) {
                $table->timestamp('graduated_at')->nullable()->after('status');
            }
            $table->index(['status','class_level']);
        });

        DB::table('students')->whereNull('status')->update(['status' => 'active']);
    }

    public function down(): void
    {
        Schema::table('students', function (Blueprint $table) {
            if (Schema::hasColumn('students','graduated_at')) $table->dropColumn('graduated_at');
            if (Schema::hasColumn('students','status')) $table->dropColumn('status');
        });
    }
};
