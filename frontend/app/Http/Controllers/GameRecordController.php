<?php

// app/Http/Controllers/GameRecordController.php
namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\GameRecord;
use App\Models\Student;
use Illuminate\Support\Facades\DB;

class GameRecordController extends Controller
{
    // GET /api/games?class=บริบาล 1&date=YYYY-MM-DD
    public function index(Request $req) {
        $class = $req->query('class');
        $date  = $req->query('date');

        $students = Student::when($class, fn($q)=>$q->where('class_level',$class))
            ->orderBy('number')->get(['id','number','fullname','class_level']);

        $map = GameRecord::query()
            ->when($date, fn($q)=>$q->whereDate('observed_at',$date))
            ->whereIn('student_id',$students->pluck('id'))
            ->get()->keyBy('student_id');

        $rows = [];
        foreach ($students as $s) {
            $r = $map->get($s->id);
            $rows[] = [
                'student_id'   => $s->id,
                'number'       => $s->number,
                'fullname'     => $s->fullname,
                'class_level'  => $s->class_level,
                'understanding'=> optional($r)->understanding,
                'correctness'  => optional($r)->correctness,
                'waiting_tidy' => optional($r)->waiting_tidy,
                'notes'        => optional($r)->notes,
            ];
        }
        return response()->json(['records'=>$rows]);
    }

    // POST /api/games  (บันทึกรายคน – upsert)
    public function store(Request $req) {
        $data = $req->validate([
            'student_id'   => ['required','integer','exists:students,id'],
            'observed_at'  => ['required','date'],
            'understanding'=> ['nullable','in:1,2,3'],
            'correctness'  => ['nullable','in:1,2,3'],
            'waiting_tidy' => ['nullable','in:1,2,3'],
            'notes'        => ['nullable','string','max:2000'],
        ]);
        $rec = GameRecord::updateOrCreate(
            ['student_id'=>$data['student_id'],'observed_at'=>$data['observed_at']],
            [
                'understanding'=>$data['understanding'] ?? null,
                'correctness'  =>$data['correctness'] ?? null,
                'waiting_tidy' =>$data['waiting_tidy'] ?? null,
                'notes'        =>$data['notes'] ?? null,
            ]
        );
        return response()->json(['message'=>'saved','data'=>$rec]);
    }

    // POST /api/games/bulk  { observed_at, items:[{student_id, ...}] }
    public function bulk(Request $req) {
        $v = $req->validate([
            'observed_at' => ['required','date'],
            'items'       => ['required','array'],
            'items.*.student_id'   => ['required','integer','exists:students,id'],
            'items.*.understanding'=> ['nullable','in:1,2,3'],
            'items.*.correctness'  => ['nullable','in:1,2,3'],
            'items.*.waiting_tidy' => ['nullable','in:1,2,3'],
            'items.*.notes'        => ['nullable','string','max:2000'],
        ]);
        $d = $v['observed_at'];
        DB::transaction(function() use ($d, $v) {
            foreach ($v['items'] as $it) {
                GameRecord::updateOrCreate(
                    ['student_id'=>$it['student_id'],'observed_at'=>$d],
                    [
                        'understanding'=>$it['understanding'] ?? null,
                        'correctness'  =>$it['correctness'] ?? null,
                        'waiting_tidy' =>$it['waiting_tidy'] ?? null,
                        'notes'        =>$it['notes'] ?? null,
                    ]
                );
            }
        });
        return response()->json(['message'=>'saved']);
    }

    // GET /api/games/summary?year=YYYY&month=M&class=บริบาล 1
    public function monthly(Request $req) {
        $y = (int)$req->query('year'); $m = (int)$req->query('month');
        $class = $req->query('class');

        $students = Student::when($class, fn($q)=>$q->where('class_level',$class))
            ->orderBy('number')->get(['id','number','fullname','class_level']);

        $days = GameRecord::whereYear('observed_at',$y)->whereMonth('observed_at',$m)
            ->whereIn('student_id',$students->pluck('id'))
            ->distinct()->count('observed_at');

        $summary = [];
        foreach ($students as $s) {
            $recs = GameRecord::where('student_id',$s->id)
              ->whereYear('observed_at',$y)->whereMonth('observed_at',$m)->get();
            $summary[] = [
              'student_id' => $s->id,
              'number'     => $s->number,
              'fullname'   => $s->fullname,
              'days'       => $recs->count(),
              'avg_under'  => $recs->avg(fn($r)=>$r->understanding?(int)$r->understanding:null) ?: 0,
              'avg_correct'=> $recs->avg(fn($r)=>$r->correctness?(int)$r->correctness:null) ?: 0,
              'avg_tidy'   => $recs->avg(fn($r)=>$r->waiting_tidy?(int)$r->waiting_tidy:null) ?: 0,
            ];
        }
        return response()->json(['total_days'=>$days,'summary'=>$summary]);
    }
}
