<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use App\Models\Attendance;
use Carbon\Carbon;

class AttendanceController extends Controller
{
    /**
     * POST /api/attendance
     * Body: { "date": "YYYY-MM-DD", "present_students": [...], "leave_students": [...] }
     */
    public function store(Request $request)
    {
        $data = $request->validate([
            'date'               => ['required','date'],
            'present_students'   => ['array'],
            'present_students.*' => ['integer','exists:students,id'],
            'leave_students'     => ['array'],
            'leave_students.*'   => ['integer','exists:students,id'],
        ]);

        $date = $data['date'];
        $presentIds = collect($data['present_students'] ?? [])->map(fn($v)=>(int)$v)->unique();
        $leaveIds   = collect($data['leave_students']   ?? [])->map(fn($v)=>(int)$v)->unique();

        DB::transaction(function () use ($date, $presentIds, $leaveIds) {
            // ลบของวันนั้นก่อน แล้วค่อยแทรกเฉพาะ present/leave
            Attendance::whereDate('date', $date)->delete();

            $rows = [];
            foreach ($presentIds as $sid) {
                $rows[] = [
                    'date'       => $date,
                    'student_id' => $sid,
                    'status'     => 'present',
                    'created_at' => now(),
                    'updated_at' => now(),
                ];
            }
            foreach ($leaveIds as $sid) {
                $rows[] = [
                    'date'       => $date,
                    'student_id' => $sid,
                    'status'     => 'leave',
                    'created_at' => now(),
                    'updated_at' => now(),
                ];
            }
            // ไม่ต้อง insert absent → ถ้าวันนี้ไม่มีแถวเลย แปลว่า "ยังไม่บันทึก"
            if ($rows) Attendance::insert($rows);
        });

        return response()->json(['message'=>'บันทึกการเช็คชื่อสำเร็จ'], 200);
    }

    /**
     * GET /api/attendance?date=YYYY-MM-DD
     */
    public function index(Request $request)
    {
        $request->validate([
            'date' => ['required','date']
        ]);
        $date = $request->query('date');

        $records = Attendance::whereDate('date', $date)->get(['student_id','status']);

        $present = $records->where('status','present')->pluck('student_id')->map(fn($v)=>(int)$v)->values();
        $leave   = $records->where('status','leave')->pluck('student_id')->map(fn($v)=>(int)$v)->values();

        return response()->json([
            'date'             => $date,
            'present_students' => $present,
            'leave_students'   => $leave,
            'by_status'        => $records->map(fn($r)=>[
                'student_id'=>(int)$r->student_id,
                'status'=>$r->status
            ])->values(),
        ], 200);
    }

    /**
     * GET /api/attendance/summary?year=YYYY&month=M[&class=...]
     */
    public function monthlySummary(Request $request)
    {
        $data = $request->validate([
            'year'  => ['required','integer','min:2000','max:2100'],
            'month' => ['required','integer','min:1','max:12'],
            'class' => ['nullable','string','max:255'],
        ]);

        $year  = (int)$data['year'];
        $month = (int)$data['month'];
        $class = $data['class'] ?? null;

        $totalDays = \App\Models\Attendance::whereYear('date', $year)
            ->whereMonth('date', $month)
            ->distinct()
            ->count('date');

        $q = \DB::table('students as s')
            ->leftJoin('attendances as a', function ($join) use ($year, $month) {
                $join->on('a.student_id', '=', 's.id')
                    ->whereYear('a.date', $year)
                    ->whereMonth('a.date', $month);
            });

        if ($class !== null && $class !== '') {
            $q->where('s.class_level', $class);
        }

        $rows = $q->select(
                's.id as student_id',
                's.number',
                's.fullname',
                \DB::raw("COALESCE(s.student_id, '') as code"),
                \DB::raw("SUM(CASE WHEN a.status = 'present' THEN 1 ELSE 0 END) as present_days"),
                \DB::raw("SUM(CASE WHEN a.status = 'leave'   THEN 1 ELSE 0 END) as leave_days")
            )
            ->groupBy('s.id','s.number','s.fullname','s.student_id')
            ->orderBy('s.number')
            ->get();

        $summary = $rows->map(function ($r) use ($totalDays) {
            $present = (int) $r->present_days;
            $rate = $totalDays > 0 ? round(($present / $totalDays) * 100, 2) : 0.0;

            return [
                'student_id'   => (int) $r->student_id,
                'number'       => $r->number,
                'fullname'     => $r->fullname,
                'code'         => $r->code,
                'present_days' => $present,
                'leave_days'   => (int) $r->leave_days,
                'rate'         => $rate,
            ];
        })->values();

        return response()->json([
            'total_days' => $totalDays,
            'summary'    => $summary,
        ], 200);
    }

    /**
     * GET /api/attendance/calendar?year=YYYY&month=M[&class=...]
     * (คง logic เดิมไว้)
     */
    public function calendar(Request $request)
    {
        $data = $request->validate([
            'year'  => ['required','integer','min:2000','max:2100'],
            'month' => ['required','integer','min:1','max:12'],
            'class' => ['nullable','string','max:255'],
        ]);

        $year  = (int) $data['year'];
        $month = (int) $data['month'];
        $class = $data['class'] ?? null;

        $studentsQ = \DB::table('students')->select('id','number','fullname','class_level');
        if ($class) $studentsQ->where('class_level', $class);
        $students = $studentsQ->orderBy('number')->get();

        if ($students->isEmpty()) {
            return response()->json([
                'year' => $year, 'month' => $month,
                'days' => [], 'rows' => []
            ], 200);
        }

        $lastDay = (int) date('t', strtotime("{$year}-{$month}-01"));
        $first   = "{$year}-".str_pad((string)$month,2,'0',STR_PAD_LEFT)."-01";
        $last    = "{$year}-".str_pad((string)$month,2,'0',STR_PAD_LEFT)."-".str_pad((string)$lastDay,2,'0',STR_PAD_LEFT);

        $studentIds = $students->pluck('id')->all();

        $atts = \DB::table('attendances')
            ->whereBetween('date', [$first, $last])
            ->whereIn('student_id', $studentIds)
            ->get(['student_id','date', \DB::raw('IFNULL(status, IF(present=1,"present", "absent")) as status')]);

        $byStu = [];
        foreach ($atts as $a) {
            $d = (int) date('j', strtotime($a->date));
            $byStu[$a->student_id][$d] = $a->status;
        }

        $rows = [];
        foreach ($students as $s) {
            $days = [];
            $cntPresent = $cntLeave = $cntAbsent = 0;

            for ($d=1; $d <= $lastDay; $d++) {
                $v = $byStu[$s->id][$d] ?? 'absent';
                $days[] = $v;
                if ($v === 'present') $cntPresent++;
                elseif ($v === 'leave') $cntLeave++;
                else $cntAbsent++;
            }

            $rate = $lastDay ? round(($cntPresent / $lastDay) * 100, 2) : 0.0;

            $rows[] = [
                'student_id'  => (int)$s->id,
                'number'      => $s->number,
                'fullname'    => $s->fullname,
                'class_level' => $s->class_level,
                'days'        => $days,
                'present'     => $cntPresent,
                'leave'       => $cntLeave,
                'absent'      => $cntAbsent,
                'rate'        => $rate,
            ];
        }

        return response()->json([
            'year'  => $year,
            'month' => $month,
            'days'  => range(1, $lastDay),
            'rows'  => $rows,
        ], 200);
    }

    /**
     * GET /api/attendance/monthly-grid?year=YYYY&month=M&class=บริบาล%201
     * → แก้สำคัญ: วันยังไม่บันทึก = ส่ง "" ใน statuses และไม่ใส่ totals ของวันนั้น
     */
    public function monthlyGrid(Request $request)
    {
        $data = $request->validate([
            'year'  => ['required','integer','min:2000','max:2100'],
            'month' => ['required','integer','min:1','max:12'],
            'class' => ['required','string','max:255'],
        ]);

        $year  = (int) $data['year'];
        $month = (int) $data['month'];
        $class = $data['class'];

        $firstDay = Carbon::create($year, $month, 1)->startOfDay();
        $lastDay  = (clone $firstDay)->endOfMonth()->endOfDay();
        $daysInMonth = $firstDay->daysInMonth;

        // 1) รายชื่อนักเรียน
        $students = DB::table('students')
            ->where('class_level', $class)
            ->orderBy('number')
            ->get(['id','number','fullname']);

        if ($students->isEmpty()) {
            return response()->json([
                'year' => $year, 'month' => $month, 'class' => $class,
                'days' => range(1, $daysInMonth),
                'totals' => [],             // ไม่มีวันบันทึก
                'recorded_days' => [],
                'students' => [],
            ], 200);
        }

        $ids = $students->pluck('id')->all();

        // 2) ดึง attendance ของเดือนนี้
        $rows = DB::table('attendances')
            ->whereBetween('date', [$firstDay->toDateString(), $lastDay->toDateString()])
            ->whereIn('student_id', $ids)
            ->get(['student_id','date','status','present']); // รองรับโครงเดิม

        // 3) set วันบันทึกจริง + map มา/ลา ต่อวัน
        $presentIdsByDay = [];
        $leaveIdsByDay   = [];
        $recordedDaysSet = [];

        foreach ($rows as $r) {
            $day = (int) date('j', strtotime($r->date)); // 1..31
            $recordedDaysSet[$day] = true;

            // แปลงสถานะจากคอลัมน์เก่า (present bool) ถ้ายังมี
            $st = $r->status ?? (($r->present ?? 0) ? 'present' : null);

            if ($st === 'present') {
                $presentIdsByDay[$day][(int)$r->student_id] = true;
            } elseif ($st === 'leave') {
                $leaveIdsByDay[$day][(int)$r->student_id] = true;
            } elseif ($st === 'absent') {
                // ไม่ต้องเก็บก็ได้ เพราะเราจะเติม absent ให้ทีหลังเฉพาะ "วันบันทึกแล้ว"
            }
        }

        // 4) เตรียม matrix เริ่มที่ "" (ยังไม่บันทึก/ยังไม่เลือก)
        $indexById = [];
        $matrix = [];
        foreach ($students as $s) {
            $indexById[$s->id] = count($matrix);
            $matrix[] = [
                'student_id' => (int)$s->id,
                'number'     => $s->number,
                'fullname'   => $s->fullname,
                'statuses'   => array_fill(0, $daysInMonth, ''), // << ค่าเริ่มต้น = ว่าง
            ];
        }

        // 5) ใส่ present/leave ที่มีบันทึก
        foreach ($presentIdsByDay as $d => $set) {
            foreach ($set as $sid => $_) {
                if (!isset($indexById[$sid])) continue;
                $matrix[$indexById[$sid]]['statuses'][$d-1] = 'present';
            }
        }
        foreach ($leaveIdsByDay as $d => $set) {
            foreach ($set as $sid => $_) {
                if (!isset($indexById[$sid])) continue;
                $matrix[$indexById[$sid]]['statuses'][$d-1] = 'leave';
            }
        }

        // 6) สำหรับ "วันบันทึกแล้ว" ถ้าใครยังเป็น "" ให้เติมเป็น 'absent'
        foreach ($recordedDaysSet as $d => $_) {
            $col = $d - 1;
            foreach ($matrix as &$row) {
                if ($row['statuses'][$col] === '') {
                    $row['statuses'][$col] = 'absent';
                }
            }
            unset($row);
        }

        // 7) รวมยอดต่อวัน (เฉพาะวันบันทึกแล้วเท่านั้น)
        $totals = [];
        foreach ($recordedDaysSet as $d => $_) {
            $p = $l = $a = 0;
            foreach ($matrix as $row) {
                $v = $row['statuses'][$d-1] ?? '';
                if     ($v === 'present') $p++;
                elseif ($v === 'leave')   $l++;
                elseif ($v === 'absent')  $a++;
            }
            $totals[] = ['day'=>$d,'present'=>$p,'leave'=>$l,'absent'=>$a];
        }

        return response()->json([
            'year'          => $year,
            'month'         => $month,
            'class'         => $class,
            'days'          => range(1, $daysInMonth),
            'totals'        => $totals,                     // มีเฉพาะวันบันทึกแล้ว
            'recorded_days' => array_keys($recordedDaysSet),// เผื่อ FE ใช้ง่าย ๆ
            'students'      => $matrix,
        ], 200);
    }
}
