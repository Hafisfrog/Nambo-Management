<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class BodyCheckMonthlyController extends Controller
{
    // GET /api/bodycheck/monthly?class=บริบาล 1&month=YYYY-MM
    public function index(Request $req)
    {
        $data = $req->validate([
            'class' => ['nullable','string','max:255'],
            'month' => ['required','regex:/^\d{4}-(0[1-9]|1[0-2])$/'],
        ]);
        $class = $data['class'] ?? null;
        $month = $data['month'];

        // รายชื่อนักเรียน
        $students = DB::table('students')
            ->when($class, fn($q)=>$q->where('class_level',$class))
            ->orderBy('number')
            ->get(['id','number','fullname','class_level']);

        if ($students->isEmpty()) {
            return response()->json(['records' => []], 200);
        }

        $ids = $students->pluck('id');

        // ดึงหนึ่งแถว/คน/เดือน
        $rows = DB::table('body_checks_monthly')
            ->where('month', $month)
            ->whereIn('student_id', $ids)
            ->get(['student_id','parts']);

        $byStu = [];
        foreach ($rows as $r) {
            $byStu[$r->student_id] = json_decode($r->parts ?? '{}', true) ?: [];
        }

        $out = [];
        foreach ($students as $s) {
            $out[] = [
                'student_id' => (int)$s->id,
                'number'     => $s->number,
                'fullname'   => $s->fullname,
                'parts'      => $byStu[$s->id] ?? (object)[],
            ];
        }

        return response()->json(['records' => $out], 200);
    }

    // POST /api/bodycheck/monthly
    // body: { month:'YYYY-MM', items:[ {student_id, parts:{ hair_face:{status,note}, ... }} ] }
    public function store(Request $req)
    {
        $data = $req->validate([
            'month' => ['required','regex:/^\d{4}-(0[1-9]|1[0-2])$/'],
            'items' => ['required','array'],
            'items.*.student_id' => ['required','integer','exists:students,id'],
            'items.*.parts'      => ['array'],
        ]);

        $month = $data['month'];
        $items = collect($data['items']);

        DB::transaction(function () use ($month, $items) {
            foreach ($items as $it) {
                $sid   = (int)$it['student_id'];
                $parts = $it['parts'] ?? [];

                DB::table('body_checks_monthly')->updateOrInsert(
                    ['student_id' => $sid, 'month' => $month],
                    ['parts' => json_encode($parts, JSON_UNESCAPED_UNICODE), 'updated_at' => now(), 'created_at' => now()]
                );
            }
        });

        return response()->json(['message' => 'saved'], 200);
    }
}
