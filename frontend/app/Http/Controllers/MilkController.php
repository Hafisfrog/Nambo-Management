<?php
// app/Http/Controllers/MilkController.php
namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use App\Models\MilkRecord;
use App\Models\Student;
use Carbon\Carbon;

class MilkController extends Controller
{
    // GET /api/milk?date=YYYY-MM-DD
    public function index(Request $request)
    {
        $date = $request->query('date');
        if (!$date) {
            return response()->json(['message' => 'date is required (YYYY-MM-DD)'], 422);
        }

        // คืนเฉพาะรายชื่อที่ "ดื่ม" (present_students)
        $ids = MilkRecord::whereDate('date', $date)
            ->where('drank', true)
            ->pluck('student_id')
            ->map(fn($v) => (int) $v)
            ->values();

        return response()->json(['present_students' => $ids], 200);
    }

    // POST /api/milk  { date: 'YYYY-MM-DD', present_students: [1,2,3] }
    public function store(Request $request)
    {
        $data = $request->validate([
            'date' => ['required', 'date'],
            'present_students' => ['array'],
        ]);

        $present = collect($data['present_students'] ?? [])
            ->map(fn($v) => (int)$v)
            ->unique()
            ->values();

        DB::transaction(function () use ($data, $present) {
            // ลบทุกรายการของวันนั้นก่อน แล้วแทรกเฉพาะที่ดื่ม
            MilkRecord::whereDate('date', $data['date'])->delete();

            if ($present->isNotEmpty()) {
                $now = now();
                $rows = $present->map(fn ($sid) => [
                    'date'       => $data['date'],
                    'student_id' => $sid,
                    'drank'      => true,
                    'created_at' => $now,
                    'updated_at' => $now,
                ])->all();

                MilkRecord::insert($rows);
            }
        });

        return response()->json(['message' => 'saved'], 200);
    }

    // GET /api/milk/summary?year=2025&month=9[&class=บริบาล 1]
    // สรุปจำนวนวันที่ดื่ม + อัตรา โดย "จำนวนวัน" จะนับเฉพาะวันที่มีการบันทึกจริงของนักเรียนในชั้นนั้น
    public function summary(Request $request)
    {
        $year  = (int)$request->query('year');
        $month = (int)$request->query('month');
        $class = $request->query('class'); // อาจเป็น null

        if (!$year || !$month) {
            return response()->json(['message' => 'year and month are required'], 422);
        }

        // รายชื่อนักเรียน (ถ้าระบุชั้น ให้กรอง)
        $studentsQ = Student::query()->select('id','number','fullname','class_level');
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

        // นับ “วันที่มีการบันทึกจริง” เฉพาะของนักเรียนกลุ่มนี้
        $recordedDates = MilkRecord::whereYear('date', $year)
            ->whereMonth('date', $month)
            ->whereIn('student_id', $studentIds)
            ->select('date')
            ->distinct()
            ->pluck('date')
            ->map(fn($d) => Carbon::parse($d)->toDateString())
            ->unique()
            ->values();

        $totalDays = $recordedDates->count();

        // นับจำนวนวันที่ดื่มต่อคน (เฉพาะกลุ่มนี้)
        $byStu = MilkRecord::whereYear('date', $year)
            ->whereMonth('date', $month)
            ->whereIn('student_id', $studentIds)
            ->where('drank', true)
            ->select('student_id', DB::raw('count(*) as cnt'))
            ->groupBy('student_id')
            ->pluck('cnt','student_id');

        $rows = [];
        foreach ($students as $s) {
            $days = (int)($byStu[$s->id] ?? 0);
            $rate = $totalDays ? round(($days / $totalDays) * 100, 2) : 0.0;
            $rows[] = [
                'student_id' => (int)$s->id,
                'number'     => $s->number,
                'fullname'   => $s->fullname,
                'drank_days' => $days,
                'rate'       => $rate,
            ];
        }

        return response()->json([
            'total_days' => $totalDays,
            'summary'    => $rows,
        ], 200);
    }

    /**
     * GET /api/milk/monthly-grid?year=YYYY&month=M&class=บริบาล%201
     * ใช้กับหน้า MilkMonthly.jsx แบบการ์ด + กริดรายวัน (พอดีหน้าจอ)
     * โครงสร้างส่งกลับ:
     * - days:    [1..N]
     * - totals:  เฉพาะวัน “บันทึกแล้ว” => [{ day, present, absent }]
     * - students:[{ student_id, number, fullname, statuses: ["present"|"absent"|"" ...N ช่อง] }]
     *   * "" = วัน/คนนั้นยังไม่บันทึก
     *   * วันบันทึกแล้ว → คนที่ไม่อยู่ใน present จะเป็น "absent"
     */
    public function monthlyGrid(Request $request)
    {
        $data = $request->validate([
            'year'  => ['required','integer','min:2000','max:2100'],
            'month' => ['required','integer','min:1','max:12'],
            'class' => ['required','string','max:255'],
        ]);

        $year  = (int)$data['year'];
        $month = (int)$data['month'];
        $class = $data['class'];

        $firstDay    = Carbon::create($year, $month, 1)->startOfDay();
        $lastDay     = (clone $firstDay)->endOfMonth()->endOfDay();
        $daysInMonth = $firstDay->daysInMonth;

        // รายชื่อนักเรียนของชั้น
        $students = Student::where('class_level', $class)
            ->orderBy('number')
            ->get(['id','number','fullname']);

        if ($students->isEmpty()) {
            return response()->json([
                'days'     => range(1, $daysInMonth),
                'totals'   => [],
                'students' => [],
            ], 200);
        }

        $ids = $students->pluck('id')->all();

        // รายการดื่มนมในเดือนนั้น (เฉพาะนักเรียนกลุ่มนี้)
        $rows = MilkRecord::whereBetween('date', [$firstDay->toDateString(), $lastDay->toDateString()])
            ->whereIn('student_id', $ids)
            ->get(['student_id','date','drank']);

        // วันบันทึกจริง + present ต่อวัน
        $presentIdsByDay = [];
        $recordedDaysSet = [];

        foreach ($rows as $r) {
            $day = (int) date('j', strtotime($r->date)); // 1..31
            $recordedDaysSet[$day] = true;

            if ((bool)$r->drank === true) {
                $presentIdsByDay[$day][(int)$r->student_id] = true;
            }
        }

        // matrix เริ่มด้วย "" = ยังไม่บันทึก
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

        // สำหรับ "วันบันทึกแล้ว": ถ้ายังว่างให้เป็น absent
        foreach ($recordedDaysSet as $d => $_) {
            $col = $d - 1;
            foreach ($matrix as &$row) {
                if ($row['statuses'][$col] === '') {
                    $row['statuses'][$col] = 'absent';
                }
            }
            unset($row);
        }

        // รวมยอดต่อวัน (เฉพาะวันบันทึกแล้ว)
        $totals = [];
        foreach ($recordedDaysSet as $d => $_) {
            $p = 0; $a = 0;
            foreach ($matrix as $row) {
                $v = $row['statuses'][$d-1] ?? '';
                if ($v === 'present') $p++;
                elseif ($v === 'absent') $a++;
            }
            $totals[] = ['day' => $d, 'present' => $p, 'absent' => $a];
        }

        return response()->json([
            'days'     => range(1, $daysInMonth),
            'totals'   => $totals,
            'students' => $matrix,
        ], 200);
    }
}
