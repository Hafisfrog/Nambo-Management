<?php
namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;

class BrushingController extends Controller
{
    // GET /api/brushing?date=YYYY-MM-DD
    public function index(Request $request) {
        $request->validate(['date' => ['required','date']]);
        $date = $request->query('date');

        $ids = DB::table('brushing_records')
            ->whereDate('date', $date)
            ->where('brushed', true)
            ->pluck('student_id')
            ->map(fn($v)=>(int)$v)
            ->values();

        return response()->json(['date'=>$date,'present_students'=>$ids], 200);
    }

    // POST /api/brushing  { date, present_students: [1,2,3] }
    public function store(Request $request) {
        $data = $request->validate([
            'date'               => ['required','date'],
            'present_students'   => ['array'],
            'present_students.*' => ['integer','exists:students,id'],
        ]);

        $date = $data['date'];
        $ids  = collect($data['present_students'] ?? [])
                    ->map(fn($v)=>(int)$v)->unique()->values();

        DB::transaction(function () use ($date, $ids) {
            DB::table('brushing_records')->whereDate('date', $date)->delete();

            if ($ids->isNotEmpty()) {
                $rows = $ids->map(fn($sid)=>[
                    'date'       => $date,
                    'student_id' => $sid,
                    'brushed'    => true,
                    'created_at' => now(),
                    'updated_at' => now(),
                ])->all();
                DB::table('brushing_records')->insert($rows);
            }
        });

        return response()->json(['message'=>'saved'], 200);
    }

    /**
     * GET /api/brushing/summary?year=YYYY&month=M[&class=บริบาล%201]
     * สรุปเป็นรายคน (จำนวนวันที่แปรง + อัตรา) โดยนับเฉพาะ "วันที่มีการบันทึกจริง"
     */
    public function monthlySummary(Request $request)
    {
        $data = $request->validate([
            'year'  => ['required','integer','min:2000','max:2100'],
            'month' => ['required','integer','min:1','max:12'],
            'class' => ['nullable','string','max:255'],
        ]);

        $year  = (int) $data['year'];
        $month = (int) $data['month'];
        $class = $data['class'] ?? null;

        // จำกัดกลุ่มนักเรียนตาม class (ถ้าระบุ)
        $studentsQ = DB::table('students')->select('id','number','fullname');
        if ($class !== null && $class !== '') {
            $studentsQ->where('class_level', $class);
        }
        $students = $studentsQ->orderBy('number')->get();
        $studentIds = $students->pluck('id')->all();

        if (empty($studentIds)) {
            return response()->json([
                'total_days' => 0,
                'summary'    => [],
            ], 200);
        }

        // วัน “ที่มีการบันทึกจริง” = มีแถวใน brushing_records สำหรับกลุ่มนักเรียนนี้
        $recordedDays = DB::table('brushing_records')
            ->whereYear('date', $year)
            ->whereMonth('date', $month)
            ->whereIn('student_id', $studentIds)
            ->distinct()
            ->pluck('date')             // ได้เป็นรายการวันที่ (Y-m-d)
            ->map(fn($d)=>Carbon::parse($d)->toDateString())
            ->unique()
            ->values();

        $totalDays = $recordedDays->count();

        // รวมจำนวนวันแปรงต่อคนภายในเดือนนั้น
        $rows = DB::table('students as s')
            ->leftJoin('brushing_records as b', function ($join) use ($year, $month, $studentIds) {
                $join->on('b.student_id', '=', 's.id')
                     ->whereYear('b.date', $year)
                     ->whereMonth('b.date', $month)
                     ->whereIn('b.student_id', $studentIds);
            })
            ->whereIn('s.id', $studentIds)
            ->select(
                's.id as student_id',
                's.number',
                's.fullname',
                DB::raw("SUM(CASE WHEN b.brushed = 1 THEN 1 ELSE 0 END) as brushed_days")
            )
            ->groupBy('s.id','s.number','s.fullname')
            ->orderBy('s.number')
            ->get();

        $summary = $rows->map(function ($r) use ($totalDays) {
            $brushed = (int) $r->brushed_days;
            $rate = $totalDays > 0 ? round(($brushed / $totalDays) * 100, 2) : 0.0;
            return [
                'student_id'   => (int) $r->student_id,
                'number'       => $r->number,
                'fullname'     => $r->fullname,
                'brushed_days' => $brushed,
                'rate'         => $rate,
            ];
        })->values();

        return response()->json([
            'total_days' => $totalDays,
            'summary'    => $summary,
        ], 200);
    }

    /**
     * GET /api/brushing/monthly-grid?year=YYYY&month=M&class=บริบาล%201
     * สำหรับหน้า “ตารางรายวันเหมือนเช็คชื่อ”
     * - days: 1..N ของเดือน
     * - totals: เฉพาะวัน “บันทึกแล้ว” [{day,present,absent}]
     * - students: statuses ต่อคน โดย:
     *      วันยังไม่บันทึก → "" (ว่าง)
     *      วันบันทึกแล้ว  → present (แปรง) / absent (ไม่แปรง)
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

        $firstDay    = Carbon::create($year, $month, 1)->startOfDay();
        $lastDay     = (clone $firstDay)->endOfMonth()->endOfDay();
        $daysInMonth = $firstDay->daysInMonth;

        // รายชื่อนักเรียนในชั้น
        $students = DB::table('students')
            ->where('class_level', $class)
            ->orderBy('number')
            ->get(['id','number','fullname']);

        if ($students->isEmpty()) {
            return response()->json([
                'days'          => range(1, $daysInMonth),
                'totals'        => [],
                'recorded_days' => [],
                'students'      => [],
            ], 200);
        }

        $ids = $students->pluck('id')->all();

        // แถวของเดือนนั้น (เฉพาะนักเรียนในชั้น)
        $rows = DB::table('brushing_records')
            ->whereBetween('date', [$firstDay->toDateString(), $lastDay->toDateString()])
            ->whereIn('student_id', $ids)
            ->get(['student_id','date','brushed']);

        // คำนวณวัน “บันทึกแล้ว” และชุด present ต่อวัน
        $presentIdsByDay = [];
        $recordedDaysSet = [];

        foreach ($rows as $r) {
            $day = (int) date('j', strtotime($r->date)); // 1..31
            $recordedDaysSet[$day] = true;
            if ((int)$r->brushed === 1) {
                $presentIdsByDay[$day][(int)$r->student_id] = true;
            }
        }

        // เตรียม matrix เริ่มด้วย "" = วันยังไม่บันทึก
        $indexById = [];
        $matrix = [];
        foreach ($students as $s) {
            $indexById[$s->id] = count($matrix);
            $matrix[] = [
                'student_id' => (int)$s->id,
                'number'     => $s->number,
                'fullname'   => $s->fullname,
                'statuses'   => array_fill(0, $daysInMonth, ''), // default: ว่าง
            ];
        }

        // เติม present
        foreach ($presentIdsByDay as $d => $set) {
            foreach ($set as $sid => $_) {
                if (!isset($indexById[$sid])) continue;
                $matrix[$indexById[$sid]]['statuses'][$d-1] = 'present';
            }
        }

        // วันบันทึกแล้ว: ถ้าใครยังเป็น "" ให้เป็น absent
        foreach ($recordedDaysSet as $d => $_) {
            $col = $d - 1;
            foreach ($matrix as &$row) {
                if ($row['statuses'][$col] === '') {
                    $row['statuses'][$col] = 'absent';
                }
            }
            unset($row);
        }

        // totals เฉพาะวันบันทึกแล้ว
        $totals = [];
        foreach ($recordedDaysSet as $d => $_) {
            $p = $a = 0;
            foreach ($matrix as $row) {
                $v = $row['statuses'][$d-1] ?? '';
                if     ($v === 'present') $p++;
                elseif ($v === 'absent')  $a++;
            }
            $totals[] = ['day'=>$d,'present'=>$p,'absent'=>$a];
        }

        return response()->json([
            'days'          => range(1, $daysInMonth),
            'totals'        => $totals,
            'recorded_days' => array_keys($recordedDaysSet),
            'students'      => $matrix,
        ], 200);
    }
}
