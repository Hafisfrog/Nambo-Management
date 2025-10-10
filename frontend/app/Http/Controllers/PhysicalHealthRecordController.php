<?php

namespace App\Http\Controllers;

use App\Models\PhysicalHealthRecord;
use App\Models\Student;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class PhysicalHealthRecordController extends Controller
{
    // GET /api/physical-health?class=บริบาล 1&year=2025&term=1
    public function index(Request $request)
    {
        $year = (int) $request->query('year', date('Y'));
        $term = (int) $request->query('term', 1);
        $class = $request->query('class');

        $students = Student::when($class, fn($q) => $q->where('class_level', $class))
            ->orderBy('number')->get(['id','number','fullname','class_level']);

        $map = PhysicalHealthRecord::where('year', $year)
            ->where('term', $term)
            ->whereIn('student_id', $students->pluck('id'))
            ->get()->keyBy('student_id');

        $records = [];
        foreach ($students as $s) {
            $r = $map->get($s->id);
            $records[] = [
                'student_id'      => $s->id,
                'number'          => $s->number,
                'fullname'        => $s->fullname,
                'class_level'     => $s->class_level,
                'dental_jun'      => optional($r)->dental_jun,
                'dental_sep'      => optional($r)->dental_sep,
                'dental_sum_t1'   => optional($r)->dental_sum_t1,
                'dental_dec'      => optional($r)->dental_dec,
                'dental_feb'      => optional($r)->dental_feb,
                'dental_sum_t2'   => optional($r)->dental_sum_t2,
                'immunization_t1' => optional($r)->immunization_t1,
                'immunization_t2' => optional($r)->immunization_t2,
                'immunization_note'=> optional($r)->immunization_note,
                'healthcheck_t1'  => optional($r)->healthcheck_t1,
                'healthcheck_t2'  => optional($r)->healthcheck_t2,
                'healthcheck_note'=> optional($r)->healthcheck_note,
            ];
        }

        return response()->json([
            'year'    => $year,
            'term'    => $term,
            'records' => $records,
        ]);
    }

    // POST /api/physical-health  (บันทึกรายคน / upsert)
    public function store(Request $request)
    {
        $v = Validator::make($request->all(), [
            'student_id'       => ['required','integer','exists:students,id'],
            'year'             => ['required','integer','min:2000','max:3000'],
            'term'             => ['required','integer','in:1,2'],

            'dental_jun'       => ['nullable','boolean'],
            'dental_sep'       => ['nullable','boolean'],
            'dental_sum_t1'    => ['nullable','string','max:255'],

            'dental_dec'       => ['nullable','boolean'],
            'dental_feb'       => ['nullable','boolean'],
            'dental_sum_t2'    => ['nullable','string','max:255'],

            'immunization_t1'  => ['nullable','boolean'],
            'immunization_t2'  => ['nullable','boolean'],
            'immunization_note'=> ['nullable','string','max:255'],

            'healthcheck_t1'   => ['nullable','boolean'],
            'healthcheck_t2'   => ['nullable','boolean'],
            'healthcheck_note' => ['nullable','string','max:255'],
        ]);

        if ($v->fails()) {
            return response()->json(['message'=>'Validation failed','errors'=>$v->errors()], 422);
        }

        $data = $v->validated();

        $rec = PhysicalHealthRecord::updateOrCreate(
            [
                'student_id' => $data['student_id'],
                'year'       => $data['year'],
                'term'       => $data['term'],
            ],
            $data
        );

        return response()->json(['message'=>'saved','data'=>$rec], 200);
    }
}
