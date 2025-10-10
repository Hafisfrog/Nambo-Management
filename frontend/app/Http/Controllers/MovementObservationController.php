<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\MovementObservation;
use App\Models\Student;

class MovementObservationController extends Controller
{
    // GET /api/movement?month=YYYY-MM&class=บริบาล 1
    public function index(Request $req)
    {
        $ym  = $req->query('month');
        $cls = $req->query('class'); // optional

        // รายชื่อนักเรียน (กรองชั้นถ้ามี)
        $students = Student::when($cls, fn($q)=>$q->where('class_level',$cls))
            ->orderBy('number')
            ->get(['id','number','fullname','class_level']);

        // ดึงบันทึกของเดือนนั้น
        $recs = MovementObservation::where('month', $ym)
            ->whereIn('student_id', $students->pluck('id'))
            ->get()
            ->keyBy('student_id');

        // map รวมเพื่อให้ frontend แสดงแถวครบทุกคน
        $rows = [];
        foreach ($students as $s) {
            $r = $recs->get($s->id);
            $rows[] = [
                'student_id'     => $s->id,
                'number'         => $s->number,
                'fullname'       => $s->fullname,
                'class_level'    => $s->class_level,
                'body_movement'  => optional($r)->body_movement,
                'gesture_follow' => optional($r)->gesture_follow,
                'fun_expression' => optional($r)->fun_expression,
                'summary'        => optional($r)->summary,
            ];
        }
        return response()->json(['records'=>$rows]);
    }

    // POST /api/movement
    // { month, student_id, body_movement?, gesture_follow?, fun_expression?, summary? }
    public function store(Request $req)
    {
        $data = $req->validate([
            'month'           => ['required','regex:/^\d{4}-(0[1-9]|1[0-2])$/'],
            'student_id'      => ['required','integer','exists:students,id'],
            'body_movement'   => ['nullable','in:A,B,C'],
            'gesture_follow'  => ['nullable','in:A,B,C'],
            'fun_expression'  => ['nullable','in:A,B,C'],
            'summary'         => ['nullable','string'],
        ]);

        $rec = MovementObservation::updateOrCreate(
            ['student_id'=>$data['student_id'], 'month'=>$data['month']],
            [
                'body_movement'  => $data['body_movement']  ?? null,
                'gesture_follow' => $data['gesture_follow'] ?? null,
                'fun_expression' => $data['fun_expression'] ?? null,
                'summary'        => $data['summary']        ?? null,
            ]
        );
        return response()->json(['message'=>'saved','data'=>$rec], 200);
    }

    // GET /api/movement/summary?year=2025&month=9&class=บริบาล 1
    // สรุป: นับจำนวนคนที่มี A/B/C ต่อหัวข้อ + จำนวนที่บันทึกอย่างน้อย 1 ช่อง
    public function summary(Request $req)
    {
        $y = (int)$req->query('year');
        $m = (int)$req->query('month');
        $cls = $req->query('class');

        $ym = sprintf('%04d-%02d', $y, $m);

        $students = Student::when($cls, fn($q)=>$q->where('class_level',$cls))
            ->orderBy('number')
            ->get(['id','number','fullname','class_level']);

        $recs = MovementObservation::where('month',$ym)
            ->whereIn('student_id',$students->pluck('id'))
            ->get();

        $totalStudents = $students->count();
        $countRecorded = $recs->count(); // แถวที่มีการบันทึก (อย่างน้อย 1 ค่า)

        // นับ A/B/C ต่อแต่ละหัวข้อ
        $count = [
            'body_movement'  => ['A'=>0,'B'=>0,'C'=>0],
            'gesture_follow' => ['A'=>0,'B'=>0,'C'=>0],
            'fun_expression' => ['A'=>0,'B'=>0,'C'=>0],
        ];
        foreach ($recs as $r) {
            foreach (['body_movement','gesture_follow','fun_expression'] as $k) {
                if ($r->$k) $count[$k][$r->$k] = ($count[$k][$r->$k] ?? 0) + 1;
            }
        }

        return response()->json([
            'month'          => $ym,
            'total_students' => $totalStudents,
            'recorded'       => $countRecorded,
            'counts'         => $count,
        ]);
    }
}

