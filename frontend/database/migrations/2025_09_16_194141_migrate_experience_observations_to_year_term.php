<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /** แปลง YYYY-MM → ปี/เทอมการศึกษา (เทอม1: พ.ค.–ต.ค., เทอม2: พ.ย.–เม.ย.) */
    private function monthToAcademic(?string $ym): array
    {
        if (!$ym || !preg_match('/^\d{4}-(0[1-9]|1[0-2])$/', $ym)) {
            $y = (int) date('Y');
            return [$y, 1];
        }
        [$y, $m] = array_map('intval', explode('-', $ym));
        if ($m >= 5 && $m <= 10) return [$y, 1];       // พ.ค.–ต.ค. = เทอม 1
        if ($m === 4)             return [$y - 1, 2];  // เม.ย. = เทอม 2 ของปีก่อน
        return [($m >= 11 ? $y : $y - 1), 2];          // พ.ย.–มี.ค. = เทอม 2
    }

    public function up(): void
    {
        // 0) กันเคสมี unique key เก่าอ้าง year/term ค้างอยู่
        try {
            DB::statement('ALTER TABLE experience_observations DROP INDEX ux_expobs_student_year_term');
        } catch (\Throwable $e) {
            // ไม่มี index เดิมก็ข้าม
        }

        // 1) สร้างคอลัมน์ year/term (nullable) ถ้ายังไม่มี
        Schema::table('experience_observations', function (Blueprint $table) {
            if (!Schema::hasColumn('experience_observations', 'year')) {
                $table->integer('year')->nullable()->after('id');
            }
            if (!Schema::hasColumn('experience_observations', 'term')) {
                $table->unsignedSmallInteger('term')->nullable()->after('year');
            }
        });

        // 2) เติมค่า year/term จาก month เดิม (ถ้ามี)
        if (Schema::hasColumn('experience_observations', 'month')) {
            DB::table('experience_observations')
                ->select('id', 'month')
                ->orderBy('id')
                ->chunkById(1000, function ($rows) {
                    foreach ($rows as $r) {
                        [$yy, $tt] = $this->monthToAcademic($r->month ?? null);
                        DB::table('experience_observations')
                            ->where('id', $r->id)
                            ->update(['year' => $yy, 'term' => $tt]);
                    }
                });
        }

        // 3) ทำให้ year/term NOT NULL โดย “ไม่ใช้ change()”
        //    ใช้คอลัมน์ชั่วคราว (idempotent: เช็คก่อนสร้าง/ลบ/รีเนม)
        Schema::table('experience_observations', function (Blueprint $table) {
            if (!Schema::hasColumn('experience_observations', 'year_nn')) {
                $table->integer('year_nn')->default(2000)->after('term');
            }
            if (!Schema::hasColumn('experience_observations', 'term_nn')) {
                $table->unsignedSmallInteger('term_nn')->default(1)->after('year_nn');
            }
        });

        // คัดลอกค่าเดิมลงคอลัมน์ใหม่ (ถ้าต้นทางมีอยู่)
        if (Schema::hasColumn('experience_observations', 'year')) {
            DB::statement('UPDATE experience_observations SET year_nn = COALESCE(year, 2000)');
        }
        if (Schema::hasColumn('experience_observations', 'term')) {
            DB::statement('UPDATE experience_observations SET term_nn = COALESCE(term, 1)');
        }

        // ลบคอลัมน์ year/term เก่า ถ้ายังมีอยู่ (กัน error term ไม่มี)
        Schema::table('experience_observations', function (Blueprint $table) {
            if (Schema::hasColumn('experience_observations', 'year')) {
                $table->dropColumn('year');
            }
            if (Schema::hasColumn('experience_observations', 'term')) {
                $table->dropColumn('term');
            }
        });

        // รีเนม nn → ของจริง (ถ้า year/term ยังไม่มี)
        Schema::table('experience_observations', function (Blueprint $table) {
            if (Schema::hasColumn('experience_observations', 'year_nn') &&
                !Schema::hasColumn('experience_observations', 'year')) {
                $table->renameColumn('year_nn', 'year');
            }
            if (Schema::hasColumn('experience_observations', 'term_nn') &&
                !Schema::hasColumn('experience_observations', 'term')) {
                $table->renameColumn('term_nn', 'term');
            }
        });

        // 4) unique key ใหม่ (สร้างเมื่อคอลัมน์พร้อมแล้ว)
        try {
            DB::statement('ALTER TABLE experience_observations ADD UNIQUE KEY ux_expobs_student_year_term (student_id, year, term)');
        } catch (\Throwable $e) {
            // ถ้ามีอยู่แล้วก็ข้าม
        }

        // 5) ลบ month ออก ถ้ามี
        Schema::table('experience_observations', function (Blueprint $table) {
            if (Schema::hasColumn('experience_observations', 'month')) {
                $table->dropColumn('month');
            }
        });
    }

    public function down(): void
    {
        // เพิ่ม month กลับ (nullable)
        Schema::table('experience_observations', function (Blueprint $table) {
            if (!Schema::hasColumn('experience_observations', 'month')) {
                $table->string('month', 7)->nullable()->after('term');
            }
        });

        // เติม month จาก year/term (approx: เทอม1→05, เทอม2→11)
        if (Schema::hasColumn('experience_observations', 'year') &&
            Schema::hasColumn('experience_observations', 'term')) {
            DB::table('experience_observations')
                ->select('id', 'year', 'term')
                ->orderBy('id')
                ->chunkById(1000, function ($rows) {
                    foreach ($rows as $r) {
                        $mm = ((int)$r->term === 1) ? '05' : '11';
                        $ym = sprintf('%d-%s', (int)$r->year, $mm);
                        DB::table('experience_observations')
                            ->where('id', $r->id)
                            ->update(['month' => $ym]);
                    }
                });
        }

        // เอา unique ออก (ถ้ามี)
        try {
            DB::statement('ALTER TABLE experience_observations DROP INDEX ux_expobs_student_year_term');
        } catch (\Throwable $e) {}

        // ไม่ย้อน year/term เป็น nullable ด้วย change() เพื่อเลี่ยง DBAL
        // (ถ้าจำเป็น ให้ทำวิธีคอลัมน์ชั่วคราวแบบเดียวกับ up() ย้อนกลับเอง)
    }
};
