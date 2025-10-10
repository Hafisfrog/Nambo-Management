<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use App\Models\Student;
use App\Models\HealthRecord;

class HealthRecordController extends Controller
{
    // GET /api/health?month=YYYY-MM&class=บริบาล 1 (class ไม่บังคับ)
   // HealthRecordController.php
public function index(Request $request) {
    // month: YYYY-MM (ถ้าไม่ส่งมา จะ default เป็นเดือนปัจจุบัน)
    $ym = $request->query('month');
    if (!$ym) {
        $ym = date('Y-m'); // default: เดือนนี้
    }
    $cls = $request->query('class'); // optional

    // ดึงรายชื่อนักเรียน (กรองชั้นถ้ามี)
    $students = \App\Models\Student::when($cls, fn($q) => $q->where('class_level', $cls))
        ->orderBy('number')
        ->get(['id','number','fullname','class_level']);

    if ($students->isEmpty()) {
        return response()->json(['records' => []], 200);
    }

    // ดึง health records ของเดือนนั้น แล้ว keyBy student_id
    $records = \App\Models\HealthRecord::where('month', $ym)
        ->whereIn('student_id', $students->pluck('id'))
        ->get()
        ->keyBy('student_id');

    // map รวม
    $rows = [];
    foreach ($students as $s) {
        $r = $records->get($s->id);
        $rows[] = [
            'student_id' => $s->id,
            'number'     => $s->number,
            'fullname'   => $s->fullname,
            'class_level'=> $s->class_level,
            'weight_kg'  => optional($r)->weight_kg,
            'height_cm'  => optional($r)->height_cm,
            'hair'       => optional($r)->hair,
            'ear'        => optional($r)->ear,
            'hand'       => optional($r)->hand,
            'foot'       => optional($r)->foot,
            'mouth'      => optional($r)->mouth,
            'nose'       => optional($r)->nose,
            'eat'        => optional($r)->eat,
            'eye'        => optional($r)->eye,
            'skin'       => optional($r)->skin,
            'clothes'    => optional($r)->clothes,
            'notes'      => optional($r)->notes,
        ];
    }

    return response()->json(['records' => $rows], 200);
}



    // POST /api/health
    // Body: { month:"YYYY-MM", student_id, weight_kg?, height_cm?, hair/ear/.../clothes? (A|B|C), notes? }
    public function store(Request $request)
    {
        $v = Validator::make($request->all(), [
            'month'      => ['required','regex:/^\d{4}-(0[1-9]|1[0-2])$/'],
            'student_id' => ['required','integer','exists:students,id'],
            'weight_kg'  => ['nullable','numeric','min:0','max:200'],
            'height_cm'  => ['nullable','numeric','min:0','max:250'],
            'hair'       => ['nullable','in:A,B,C'],
            'ear'        => ['nullable','in:A,B,C'],
            'hand'       => ['nullable','in:A,B,C'],
            'foot'       => ['nullable','in:A,B,C'],
            'mouth'      => ['nullable','in:A,B,C'],
            'nose'       => ['nullable','in:A,B,C'],
            'eat'        => ['nullable','in:A,B,C'],
            'eye'        => ['nullable','in:A,B,C'],
            'skin'       => ['nullable','in:A,B,C'],
            'clothes'    => ['nullable','in:A,B,C'],
            'notes'      => ['nullable','string'],
        ]);
        if ($v->fails()) {
            return response()->json(['message'=>'Validation failed','errors'=>$v->errors()], 422);
        }

        $data = $v->validated();

        // upsert ตาม unique (student_id, month)
        $rec = HealthRecord::updateOrCreate(
            ['student_id' => $data['student_id'], 'month' => $data['month']],
            [
                'weight_kg' => $data['weight_kg'] ?? null,
                'height_cm' => $data['height_cm'] ?? null,
                'hair'      => $data['hair'] ?? null,
                'ear'       => $data['ear'] ?? null,
                'hand'      => $data['hand'] ?? null,
                'foot'      => $data['foot'] ?? null,
                'mouth'     => $data['mouth'] ?? null,
                'nose'      => $data['nose'] ?? null,
                'eat'       => $data['eat'] ?? null,
                'eye'       => $data['eye'] ?? null,
                'skin'      => $data['skin'] ?? null,
                'clothes'   => $data['clothes'] ?? null,
                'notes'     => $data['notes'] ?? null,
            ]
        );

        return response()->json(['message'=>'saved','data'=>$rec], 200);
    }
}
