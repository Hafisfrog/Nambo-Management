<?php
// app/Http/Controllers/FreeplayController.php
namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\FreeplayRecord;
use App\Models\Student;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class FreeplayController extends Controller
{
    // GET /api/freeplay?class=บริบาล 1&date=YYYY-MM-DD
    public function index(Request $request) {
        $cls  = $request->query('class');
        $date = $request->query('date');

        $students = Student::when($cls, fn($q)=>$q->where('class_level',$cls))
            ->orderBy('number')
            ->get(['id','number','fullname','class_level']);

        $records = FreeplayRecord::query()
            ->when($date, fn($q)=>$q->whereDate('observed_at',$date))
            ->whereIn('student_id', $students->pluck('id'))
            ->get();

        return response()->json([
            'students' => $students,
            'records'  => $records,
        ]);
    }

    // POST /api/freeplay  (บันทึกรายคน)
    public function store(Request $request) {
        $data = $request->validate([
            'student_id'     => ['required','integer','exists:students,id'],
            'observed_at'    => ['required','date'],
            'adaptation'     => ['nullable', Rule::in(['1','2','3'])],
            'communication'  => ['nullable', Rule::in(['1','2','3'])],
            'attention_span' => ['nullable', Rule::in(['1','2','3'])],
            'notes'          => ['nullable','string'],
        ]);

        $rec = FreeplayRecord::updateOrCreate(
            ['student_id'=>$data['student_id'], 'observed_at'=>$data['observed_at']],
            [
                'adaptation'     => $data['adaptation'] ?? null,
                'communication'  => $data['communication'] ?? null,
                'attention_span' => $data['attention_span'] ?? null,
                'notes'          => $data['notes'] ?? null,
            ]
        );

        return response()->json(['message'=>'saved','data'=>$rec], 200);
    }

    // POST /api/freeplay/bulk  { observed_at, items:[{student_id, adaptation, ...}] }
    public function bulk(Request $request) {
        $request->validate([
            'observed_at' => ['required','date'],
            'items'       => ['required','array','min:1'],
            'items.*.student_id'     => ['required','integer','exists:students,id'],
            'items.*.adaptation'     => ['nullable', Rule::in(['1','2','3'])],
            'items.*.communication'  => ['nullable', Rule::in(['1','2','3'])],
            'items.*.attention_span' => ['nullable', Rule::in(['1','2','3'])],
            'items.*.notes'          => ['nullable','string'],
        ]);

        DB::transaction(function () use ($request) {
            foreach ($request->items as $it) {
                FreeplayRecord::updateOrCreate(
                    ['student_id'=>$it['student_id'], 'observed_at'=>$request->observed_at],
                    [
                        'adaptation'     => $it['adaptation'] ?? null,
                        'communication'  => $it['communication'] ?? null,
                        'attention_span' => $it['attention_span'] ?? null,
                        'notes'          => $it['notes'] ?? null,
                    ]
                );
            }
        });

        return response()->json(['message'=>'saved'], 200);
    }

    // GET /api/freeplay/summary?year=2025&month=9&class=บริบาล 1
    public function summary(Request $request) {
        $y   = (int)$request->query('year');
        $m   = (int)$request->query('month');
        $cls = $request->query('class');

        $students = Student::when($cls, fn($q)=>$q->where('class_level',$cls))
            ->orderBy('number')
            ->get(['id','number','fullname','class_level']);

        // วันที่มีบันทึกในเดือนนั้น
        $totalDays = FreeplayRecord::whereYear('observed_at',$y)
            ->whereMonth('observed_at',$m)
            ->when($students->count(), fn($q)=>$q->whereIn('student_id',$students->pluck('id')))
            ->distinct()->count('observed_at');

        // รวมต่อคน
        $rows = FreeplayRecord::selectRaw(
                'student_id,
                 COUNT(*) as days,
                 AVG(CASE WHEN adaptation IS NULL THEN NULL ELSE adaptation END) as avg_adapt,
                 AVG(CASE WHEN communication IS NULL THEN NULL ELSE communication END) as avg_comm,
                 AVG(CASE WHEN attention_span IS NULL THEN NULL ELSE attention_span END) as avg_span'
            )
            ->whereYear('observed_at',$y)
            ->whereMonth('observed_at',$m)
            ->when($students->count(), fn($q)=>$q->whereIn('student_id',$students->pluck('id')))
            ->groupBy('student_id')
            ->get()
            ->keyBy('student_id');

        $summary = [];
        foreach ($students as $s) {
            $r = $rows->get($s->id);
            $summary[] = [
                'student_id' => $s->id,
                'number'     => $s->number,
                'fullname'   => $s->fullname,
                'days'       => (int)($r->days ?? 0),
                'avg_adapt'  => (float)($r->avg_adapt ?? 0),
                'avg_comm'   => (float)($r->avg_comm ?? 0),
                'avg_span'   => (float)($r->avg_span ?? 0),
            ];
        }

        return response()->json([
            'total_days' => $totalDays,
            'summary'    => $summary,
        ]);
    }
}
