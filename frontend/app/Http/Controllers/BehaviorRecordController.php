<?php
namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\BehaviorRecord;
use App\Models\Student;

class BehaviorRecordController extends Controller
{
    public function index(Request $request)
    {
        $class = $request->query('class'); // 'บริบาล 1' | 'บริบาล 2' | 'บริบาล 3' | null
        $date  = $request->query('date');  // 'YYYY-MM-DD' | null

        $students = Student::when($class, fn($q) => $q->where('class_level', $class))
            ->orderBy('number')
            ->get(['id','number','fullname','class_level']);

        $logs = BehaviorRecord::query()
            ->whereIn('student_id', $students->pluck('id'))
            ->when($date, fn($q) => $q->whereDate('observed_at', $date))
            ->orderByDesc('observed_at')
            ->get();

        return response()->json([
            'students' => $students,
            'records'  => $logs,
        ]);
    }

    public function store(Request $request)
    {
        $v = \Validator::make($request->all(), [
            'student_id'   => ['required','integer','exists:students,id'],
            'observed_at'  => ['required','date'],          // ✅ ต้องส่งมาเสมอ
            'behavior'     => ['required','string','max:2000'],
            'intervention' => ['nullable','string','max:2000'],
        ]);

        if ($v->fails()) {
            return response()->json([
                'message' => 'Validation failed',
                'errors'  => $v->errors()
            ], 422);
        }

        $rec = BehaviorRecord::create($v->validated());
        return response()->json(['message' => 'saved', 'data' => $rec], 200);
    }
}
