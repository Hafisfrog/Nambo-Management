<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\CreativeRecord;
use App\Models\Student;

class CreativeRecordController extends Controller
{
    // GET /api/creative?class=บริบาล 1&date=YYYY-MM-DD
    public function index(Request $request)
    {
        $class = $request->query('class');
        $date  = $request->query('date');

        $students = Student::when($class, fn($q)=>$q->where('class_level',$class))
            ->orderBy('number')
            ->get(['id','number','fullname','class_level']);

        $logs = CreativeRecord::query()
            ->whereIn('student_id', $students->pluck('id'))
            ->when($date, fn($q)=>$q->whereDate('observed_at',$date))
            ->get()
            ->keyBy('student_id');

        // map คืนให้โชว์บนฟอร์มได้เลย
        $rows = [];
        foreach ($students as $s) {
            $r = $logs->get($s->id);
            $rows[] = [
                'student_id'  => $s->id,
                'number'      => $s->number,
                'fullname'    => $s->fullname,
                'class_level' => $s->class_level,
                'coordination'=> optional($r)->coordination,
                'originality' => optional($r)->originality,
                'expression'  => optional($r)->expression,
                'notes'       => optional($r)->notes,
            ];
        }
        return response()->json(['records'=>$rows]);
    }

    // POST /api/creative  (บันทึกทีละคน)
    // body: { observed_at, student_id, coordination?, originality?, expression?, notes? }
    public function store(Request $request)
    {
        $data = $request->validate([
            'observed_at'  => ['required','date'],
            'student_id'   => ['required','integer','exists:students,id'],
            'coordination' => ['nullable','in:1,2,3'],
            'originality'  => ['nullable','in:1,2,3'],
            'expression'   => ['nullable','in:1,2,3'],
            'notes'        => ['nullable','string'],
        ]);

        $rec = CreativeRecord::updateOrCreate(
            ['student_id'=>$data['student_id'], 'observed_at'=>$data['observed_at']],
            $data
        );
        return response()->json(['message'=>'saved','data'=>$rec],200);
    }

    // POST /api/creative/bulk  (บันทึกทั้งชั้นรวดเดียว)
    // body: { observed_at, items:[{student_id, coordination?, originality?, expression?, notes?}, ...] }
    public function bulk(Request $request)
    {
        $data = $request->validate([
            'observed_at' => ['required','date'],
            'items'       => ['required','array','min:1'],
            'items.*.student_id'   => ['required','integer','exists:students,id'],
            'items.*.coordination' => ['nullable','in:1,2,3'],
            'items.*.originality'  => ['nullable','in:1,2,3'],
            'items.*.expression'   => ['nullable','in:1,2,3'],
            'items.*.notes'        => ['nullable','string'],
        ]);

        foreach ($data['items'] as $it) {
            CreativeRecord::updateOrCreate(
                ['student_id'=>$it['student_id'], 'observed_at'=>$data['observed_at']],
                [
                    'coordination' => $it['coordination'] ?? null,
                    'originality'  => $it['originality']  ?? null,
                    'expression'   => $it['expression']   ?? null,
                    'notes'        => $it['notes']        ?? null,
                ]
            );
        }
        return response()->json(['message'=>'saved'],200);
    }

    // GET /api/creative/summary?year=YYYY&month=MM&class=บริบาล 1
    // ส่งค่าเฉลี่ยรายหัวข้อ + ค่าเฉลี่ยรวม ต่อคน ในเดือนนั้น
    public function summary(Request $request)
    {
        $y    = (int)$request->query('year');
        $m    = (int)$request->query('month');
        $class= $request->query('class');

        $start = \Carbon\Carbon::create($y,$m,1)->startOfMonth();
        $end   = (clone $start)->endOfMonth();

        $students = Student::when($class, fn($q)=>$q->where('class_level',$class))
            ->orderBy('number')
            ->get(['id','number','fullname','class_level']);

        $logs = CreativeRecord::whereBetween('observed_at', [$start,$end])
            ->whereIn('student_id', $students->pluck('id'))
            ->get()
            ->groupBy('student_id');

        $summary = [];
        foreach ($students as $s) {
            $rows = $logs->get($s->id) ?? collect();
            $days = $rows->count();
            $avgCoord = $days ? round($rows->avg(fn($r)=>(int)$r->coordination), 2) : 0;
            $avgOrig  = $days ? round($rows->avg(fn($r)=>(int)$r->originality), 2) : 0;
            $avgExpr  = $days ? round($rows->avg(fn($r)=>(int)$r->expression), 2) : 0;
            $avgTotal = $days ? round(($avgCoord + $avgOrig + $avgExpr)/3, 2) : 0;

            $summary[] = [
                'student_id' => $s->id,
                'number'     => $s->number,
                'fullname'   => $s->fullname,
                'avg_coordination' => $avgCoord,
                'avg_originality'  => $avgOrig,
                'avg_expression'   => $avgExpr,
                'avg_total'        => $avgTotal,
                'days'             => $days,
            ];
        }

        return response()->json([
            'total_days' => $start->daysInMonth,
            'summary'    => $summary,
        ]);
    }
}

