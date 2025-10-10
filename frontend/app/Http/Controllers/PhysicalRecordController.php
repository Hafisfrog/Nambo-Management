<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\Student;
use App\Models\PhysicalRecord;

class PhysicalRecordController extends Controller
{
    // GET /api/physical?class=บริบาล 1&month=YYYY-MM
    public function index(Request $req)
    {
        $cls   = $req->query('class');       // optional
        $ym    = $req->query('month');       // YYYY-MM (optional)

        $students = Student::when($cls, fn($q)=>$q->where('class_level',$cls))
            ->orderBy('number')
            ->get(['id','number','fullname','class_level']);

        $recQ = PhysicalRecord::query()->whereIn('student_id',$students->pluck('id'));
        if ($ym) $recQ->whereRaw("DATE_FORMAT(observed_at, '%Y-%m') = ?", [$ym]);

        $records = $recQ->get()->keyBy('student_id');

        $rows = [];
        foreach ($students as $s) {
            $r = $records->get($s->id);
            $rows[] = [
                'student_id'     => $s->id,
                'number'         => $s->number,
                'fullname'       => $s->fullname,
                'class_level'    => $s->class_level,
                'weight_kg'      => optional($r)->weight_kg,
                'height_cm'      => optional($r)->height_cm,
                'head_circum_cm' => optional($r)->head_circum_cm,
                'observed_at'    => optional($r)->observed_at?->toDateString(),
            ];
        }
        return response()->json(['records'=>$rows]);
    }

    // POST /api/physical  (บันทึกรายคน)
    public function store(Request $req)
    {
        $data = $req->validate([
            'student_id'     => ['required','integer','exists:students,id'],
            'observed_at'    => ['required','date'],
            'weight_kg'      => ['nullable','numeric','min:0','max:200'],
            'height_cm'      => ['nullable','numeric','min:0','max:250'],
            'head_circum_cm' => ['nullable','numeric','min:0','max:80'],
        ]);

        $rec = PhysicalRecord::updateOrCreate(
            ['student_id'=>$data['student_id'], 'observed_at'=>$data['observed_at']],
            [
                'weight_kg'      => $data['weight_kg']      ?? null,
                'height_cm'      => $data['height_cm']      ?? null,
                'head_circum_cm' => $data['head_circum_cm'] ?? null,
            ]
        );
        return response()->json(['message'=>'saved','data'=>$rec], 200);
    }

    // POST /api/physical/bulk  (บันทึกทั้งชั้นในครั้งเดียว ถ้าจำเป็น)
    public function bulk(Request $req)
    {
        $data = $req->validate([
            'observed_at' => ['required','date'],
            'items'       => ['required','array'],
            'items.*.student_id'     => ['required','integer','exists:students,id'],
            'items.*.weight_kg'      => ['nullable','numeric','min:0','max:200'],
            'items.*.height_cm'      => ['nullable','numeric','min:0','max:250'],
            'items.*.head_circum_cm' => ['nullable','numeric','min:0','max:80'],
        ]);

        foreach ($data['items'] as $it) {
            PhysicalRecord::updateOrCreate(
                ['student_id'=>$it['student_id'], 'observed_at'=>$data['observed_at']],
                [
                    'weight_kg'      => $it['weight_kg']      ?? null,
                    'height_cm'      => $it['height_cm']      ?? null,
                    'head_circum_cm' => $it['head_circum_cm'] ?? null,
                ]
            );
        }
        return response()->json(['message'=>'saved'], 200);
    }
}
