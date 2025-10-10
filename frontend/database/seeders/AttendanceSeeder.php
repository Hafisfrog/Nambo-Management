<?php

namespace Database\Seeders;

use App\Models\Attendance;
use App\Models\Student;
use Illuminate\Database\Seeder;
use Illuminate\Support\Carbon;

class AttendanceSeeder extends Seeder
{
    public function run(): void
    {
        $students = Student::limit(5)->get();
        $start = Carbon::create(2025, 8, 1);
        $end   = Carbon::create(2025, 8, 31);

        foreach ($students as $s) {
            $d = $start->copy();
            while ($d->lte($end)) {
                if ($d->isWeekday()) {
                    Attendance::updateOrCreate(
                        ['student_id' => $s->id, 'date' => $d->toDateString()],
                        ['present' => (bool)random_int(0,1)]
                    );
                }
                $d->addDay();
            }
        }
    }
}
