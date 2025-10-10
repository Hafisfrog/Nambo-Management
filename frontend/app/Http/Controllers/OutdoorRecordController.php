<?php

// app/Http/Controllers/OutdoorRecordController.php
namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\OutdoorRecord;
use App\Models\Student;
use Illuminate\Support\Facades\DB;

class OutdoorRecordController extends Controller
{
    // GET /api/outdoor?class=บริบาล 1&date=YYYY-MM-DD
    public function index(Request $req) {
        $class = $req->query('class');
        $date  = $req->query('date');

        $students = Student::when($class, fn($q)=>$q->where('class_level',$class))
            ->orderBy('number')->get(['id','number','fullname','class_level']);

        $map = OutdoorRecord::query()
            ->when($date, fn($q)=>$q->whereDate('observed_at',$date))
            ->whereIn('student_id', $students->pluck('id'))
            ->get()->keyBy('student_id');

        $rows = [];
        foreach ($students as $s) {
            $r = $map->get($s->id);
            $rows[] = [
                'student_id' => $s->id,
                'number'     => $s->number,
                'fullname'   => $s->fullname,
                'class_level'=> $s->class_level,
                'rule_understanding' => optional($r)->rule_understanding,
                'interest_play'      => optional($r)->interest_play,
                'motor_skill'        => optional($r)->motor_skill,
                'notes'              => optional($r)->notes,
            ];
        }
        return response()->json(['records'=>$rows]);
    }

    // POST /api/outdoor (บันทึกรายคน - upsert)
    public function store(Request $req) {
        $data = $req->validate([
            'student_id'         => ['required','integer','exists:students,id'],
            'observed_at'        => ['required','date'],
            'rule_understanding' => ['nullable','in:1,2,3'],
            'interest_play'      => ['nullable','in:1,2,3'],
            'motor_skill'        => ['nullable','in:1,2,3'],
            'notes'              => ['nullable','string','max:2000'],
        ]);

        $rec = OutdoorRecord::updateOrCreate(
            ['student_id'=>$data['student_id'],'observed_at'=>$data['observed_at']],
            [
                'rule_understanding'=>$data['rule_understanding'] ?? null,
                'interest_play'     =>$data['interest_play'] ?? null,
                'motor_skill'       =>$data['motor_skill'] ?? null,
                'notes'             =>$data['notes'] ?? null,
            ]
        );
        return response()->json(['message'=>'saved','data'=>$rec]);
    }

    // POST /api/outdoor/bulk  { observed_at, items:[{student_id, ...}] }
    public function bulk(Request $req) {
        $v = $req->validate([
            'observed_at' => ['required','date'],
            'items'       => ['required','array'],
            'items.*.student_id'         => ['required','integer','exists:students,id'],
            'items.*.rule_understanding' => ['nullable','in:1,2,3'],
            'items.*.interest_play'      => ['nullable','in:1,2,3'],
            'items.*.motor_skill'        => ['nullable','in:1,2,3'],
            'items.*.notes'              => ['nullable','string','max:2000'],
        ]);
        $d = $v['observed_at'];
        DB::transaction(function() use ($d, $v) {
            foreach ($v['items'] as $it) {
                OutdoorRecord::updateOrCreate(
                    ['student_id'=>$it['student_id'],'observed_at'=>$d],
                    [
                        'rule_understanding'=>$it['rule_understanding'] ?? null,
                        'interest_play'     =>$it['interest_play'] ?? null,
                        'motor_skill'       =>$it['motor_skill'] ?? null,
                        'notes'             =>$it['notes'] ?? null,
                    ]
                );
            }
        });
        return response()->json(['message'=>'saved']);
    }

    // GET /api/outdoor/summary?year=YYYY&month=M&class=บริบาล 1
    public function monthly(Request $req) {
        $y = (int)$req->query('year'); $m = (int)$req->query('month');
        $class = $req->query('class');

        $students = Student::when($class, fn($q)=>$q->where('class_level',$class))
            ->orderBy('number')->get(['id','number','fullname','class_level']);

        // จำนวนวันในเดือนนั้น ที่มีการประเมิน (ต่อทั้งชั้น)
        $days = OutdoorRecord::whereYear('observed_at',$y)->whereMonth('observed_at',$m)
            ->whereIn('student_id',$students->pluck('id'))
            ->distinct()->count('observed_at');

        // นับค่าคะแนนต่อหัว (สะสมเป็นวัน)
        $summary = [];
        foreach ($students as $s) {
            $recs = OutdoorRecord::where('student_id',$s->id)
                ->whereYear('observed_at',$y)->whereMonth('observed_at',$m)->get();

            $summary[] = [
                'student_id' => $s->id,
                'number'     => $s->number,
                'fullname'   => $s->fullname,
                'days'       => $recs->count(),
                // ค่าเฉลี่ย (ถ้าต้องการ)
                'avg_rule'   => $recs->avg(fn($r)=>$r->rule_understanding ? (int)$r->rule_understanding : null) ?: 0,
                'avg_interest'=> $recs->avg(fn($r)=>$r->interest_play ? (int)$r->interest_play : null) ?: 0,
                'avg_motor'  => $recs->avg(fn($r)=>$r->motor_skill ? (int)$r->motor_skill : null) ?: 0,
            ];
        }
        return response()->json(['total_days'=>$days,'summary'=>$summary]);
    }
}
