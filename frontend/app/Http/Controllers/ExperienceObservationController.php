<?php
// app/Http/Controllers/ExperienceObservationController.php
namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\ExperienceObservation;
use App\Models\Student;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;

class ExperienceObservationController extends Controller
{
    /**
     * แปลง month (YYYY-MM) -> [year, term]
     * เทอม 1: พ.ค.–ต.ค. ของปีนั้น, เทอม 2: พ.ย.–มี.ค. (เม.ย. นับเป็นเทอม 2 ของปีก่อน)
     */
    private function monthToAcademic(string $ym): array
    {
        [$y, $m] = array_map('intval', explode('-', $ym));
        if ($m >= 5 && $m <= 10) {
            return [$y, 1]; // เทอม 1
        } elseif ($m === 4) {
            return [$y - 1, 2]; // เม.ย. = เทอม 2 ของปีก่อน
        } else {
            // พ.ย.–มี.ค.
            return [$m >= 11 ? $y : $y - 1, 2];
        }
    }

    /**
     * GET /api/experience?year=YYYY&term=1|2&class=บริบาล 1
     * (รองรับของเก่า: ?month=YYYY-MM)
     * คืน: { records: [{student_id, number, fullname, talk_opinion, answering, express, summary}] }
     */
    public function index(Request $req)
    {
        // รองรับ month แบบเก่า
        $month = $req->query('month');
        if ($month) {
            [$year, $term] = $this->monthToAcademic($month);
        } else {
            $data = $req->validate([
                'year'  => ['required','integer','min:2000','max:2100'],
                'term'  => ['required','in:1,2'],
                'class' => ['nullable','string','max:255'],
            ]);
            $year = (int)$data['year'];
            $term = (int)$data['term'];
        }

        $cls = $req->query('class');

        // รายชื่อนักเรียนตามชั้น (หรือทั้งหมดถ้าไม่ส่ง class)
        $students = Student::when($cls, fn($q)=>$q->where('class_level',$cls))
            ->orderBy('number')
            ->get(['id','number','fullname','class_level']);

        if ($students->isEmpty()) {
            return response()->json(['records' => []], 200);
        }

        // ดึงบันทึกของปี/เทอมนั้น แล้ว map ตาม student_id
        $map = ExperienceObservation::where('year', $year)
            ->where('term', $term)
            ->whereIn('student_id', $students->pluck('id'))
            ->get()
            ->keyBy('student_id');

        $rows = [];
        foreach ($students as $s) {
            $r = $map->get($s->id);
            $rows[] = [
                'student_id'   => $s->id,
                'number'       => $s->number,
                'fullname'     => $s->fullname,
                'class_level'  => $s->class_level,
                'talk_opinion' => optional($r)->talk_opinion,
                'answering'    => optional($r)->answering,
                'express'      => optional($r)->express,
                'summary'      => optional($r)->summary,
            ];
        }

        return response()->json(['records' => $rows], 200);
    }

    /**
     * POST /api/experience
     * Body ใหม่ (แนะนำ):
     *  - year: 2025
     *  - term: 1|2
     *  - student_id: number
     *  - talk_opinion|answering|express: 'A'|'B'|'C'|null
     *  - summary: string|null
     *
     * ยังรองรับ Body เก่า (month=YYYY-MM) โดยจะ map เป็น year/term ให้เอง
     */
    public function store(Request $req)
    {
        if ($req->has('month')) {
            // รองรับแบบเก่า
            $data = $req->validate([
                'month'       => ['required','regex:/^\d{4}-(0[1-9]|1[0-2])$/'],
                'student_id'  => ['required','integer','exists:students,id'],
                'talk_opinion'=> ['nullable','in:A,B,C'],
                'answering'   => ['nullable','in:A,B,C'],
                'express'     => ['nullable','in:A,B,C'],
                'summary'     => ['nullable','string'],
            ]);
            [$year, $term] = $this->monthToAcademic($data['month']);
        } else {
            // แบบใหม่: year/term
            $data = $req->validate([
                'year'        => ['required','integer','min:2000','max:2100'],
                'term'        => ['required','in:1,2'],
                'student_id'  => ['required','integer','exists:students,id'],
                'talk_opinion'=> ['nullable','in:A,B,C'],
                'answering'   => ['nullable','in:A,B,C'],
                'express'     => ['nullable','in:A,B,C'],
                'summary'     => ['nullable','string'],
            ]);
            $year = (int)$data['year'];
            $term = (int)$data['term'];
        }

        // upsert โดยใช้ (year, term, student_id) เป็น unique key
        $rec = ExperienceObservation::updateOrCreate(
            ['student_id' => $data['student_id'], 'year' => $year, 'term' => $term],
            [
                'talk_opinion' => $data['talk_opinion'] ?? null,
                'answering'    => $data['answering'] ?? null,
                'express'      => $data['express'] ?? null,
                'summary'      => $data['summary'] ?? null,
            ]
        );

        return response()->json(['message' => 'saved', 'data' => $rec], 200);
    }
}
