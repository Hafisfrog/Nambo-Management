<?php

namespace App\Http\Controllers;

use App\Models\Student;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class StudentController extends Controller
{
    // GET /api/students?class=บริบาล 1&status=active|alumni
    public function index(Request $request)
    {
        $class  = $request->query('class');
        $status = $request->query('status', 'active'); // ดีฟอลต์เอาเฉพาะ active

        $q = Student::query()
            ->when($status, fn($qq) => $qq->where('status', $status))
            ->when($class,  fn($qq) => $qq->where('class_level', $class))
            ->orderByRaw('CASE WHEN number IS NULL OR number = 0 THEN 1 ELSE 0 END') // คนที่ยังไม่มีเลขที่ไปท้าย
            ->orderBy('number')
            ->orderBy('id');

        return response()->json($q->get(), 200);
    }

    // POST /api/students
    public function store(Request $request)
    {
        $data = $request->validate([
            'number'      => ['nullable','integer','min:1'],  // ให้ nullable เผื่อจะ renumber ทีหลัง
            'fullname'    => ['required','string','max:255'],
            'student_id'  => ['required','string','max:255','unique:students,student_id'],
            'citizen_id'  => ['required','string','max:13','unique:students,citizen_id'],
            'birthday'    => ['required','date'],
            'father_name' => ['nullable','string','max:255'],
            'father_job'  => ['nullable','string','max:255'],
            'mother_name' => ['nullable','string','max:255'],
            'mother_job'  => ['nullable','string','max:255'],
            'phone'       => ['nullable','string','max:50'],
            'class_level' => ['required','string','max:255'],
        ]);

        // สถานะดีฟอลต์เป็น active (ถ้ามีคอลัมน์ status)
        $data['status'] = $data['status'] ?? 'active';

        $student = Student::create($data);

        return response()->json([
            'message' => 'สร้างนักเรียนสำเร็จ',
            'data'    => $student,
        ], 201);
    }

    // GET /api/students/{student}
    public function show(Student $student)
    {
        return response()->json($student, 200);
    }

    // PATCH /api/students/{student}
    public function update(Request $request, Student $student)
    {
        $validated = $request->validate([
            'number'      => ['nullable','integer','min:1'],
            'fullname'    => ['sometimes','string','max:255'],
            'student_id'  => ['sometimes','string','max:255','unique:students,student_id,'.$student->id],
            'citizen_id'  => ['sometimes','string','max:13','unique:students,citizen_id,'.$student->id],
            'birthday'    => ['sometimes','date'],
            'father_name' => ['nullable','string','max:255'],
            'father_job'  => ['nullable','string','max:255'],
            'mother_name' => ['nullable','string','max:255'],
            'mother_job'  => ['nullable','string','max:255'],
            'phone'       => ['nullable','string','max:50'],
            'class_level' => ['sometimes','string','max:255'],
            'status'      => ['sometimes','in:active,alumni'], // ถ้ามีคอลัมน์นี้
        ]);

        $student->update($validated);

        return response()->json([
            'message' => 'แก้ไขข้อมูลนักเรียนสำเร็จ',
            'data'    => $student
        ], 200);
    }

    // DELETE /api/students/{student}
    public function destroy(Student $student)
    {
        $student->delete();
        return response()->json(['message' => 'ลบนักเรียนเรียบร้อย'], 200);
    }

    // PATCH /api/students/{student}/class
    public function updateClass(Request $request, Student $student)
    {
        $data = $request->validate([
            'class_level' => ['required','string','max:255'],
        ]);

        $student->update(['class_level' => $data['class_level']]);
        // จัดเลขที่ในชั้นนั้นให้สวยงาม (optional)
        $this->renumberActiveClass($data['class_level']);

        return response()->json([
            'message' => 'อัปเดตชั้นเรียนสำเร็จ',
            'data'    => $student,
        ], 200);
    }

    // POST /api/students/promote
    // body: { student_ids:[...], to_level:"บริบาล 2"|"บริบาล 3"|"ศิษย์เก่า" }
 public function promote(Request $request)
{
    try {
        $data = $request->validate([
            'student_ids'   => 'required|array|min:1',
            'student_ids.*' => 'exists:students,id',
            'to_level'      => 'required|string|max:255',
        ]);

        if ($data['to_level'] === 'ศิษย์เก่า') {
            // ✅ ย้ายเป็นศิษย์เก่า + เคลียร์เลขที่ (ต้องทำให้ number nullable ตาม migration ข้างบน)
            $count = \App\Models\Student::whereIn('id', $data['student_ids'])
                ->update([
                    'class_level'  => 'ศิษย์เก่า',
                    'status'       => 'alumni',     // ถ้ามีคอลัมน์ status
                    'graduated_at' => now(),        // ถ้ามีคอลัมน์ graduated_at
                    'number'       => null,         // เคลียร์เลขที่
                ]);
        } else {
            // ✅ เลื่อนชั้นปกติ
            $count = \App\Models\Student::whereIn('id', $data['student_ids'])
                ->update([
                    'class_level' => $data['to_level'],
                    // จะคงเลขที่เดิมไว้หรือเคลียร์แล้วไปจัดใหม่ก็ได้ แล้วแต่ระบบคุณ
                    // 'number' => null, // <- ถ้าอยากเคลียร์แล้วไปจัดใหม่ทีหลัง ให้ปลดคอมเมนต์
                ]);
        }

        return response()->json(['message' => 'เลื่อนชั้นสำเร็จ', 'updated' => $count], 200);

    } catch (\Throwable $e) {
        \Log::error('PROMOTE_ERROR: '.$e->getMessage(), ['trace'=>$e->getTraceAsString()]);
        return response()->json(['message' => 'Server error', 'error' => $e->getMessage()], 500);
    }
}


    // POST /api/students/rollup   (3⇒alumni, 2⇒3, 1⇒2, บริบาล 1 ว่าง)
    public function rollup(Request $request)
    {
        DB::beginTransaction();
        try {
            // 3 => ศิษย์เก่า
            Student::where('status','active')->where('class_level','บริบาล 3')
                ->update([
                    'status'       => 'alumni',
                    'class_level'  => 'ศิษย์เก่า',
                    'number'       => null,
                    'graduated_at' => now(),
                ]);

            // 2 => 3
            Student::where('status','active')->where('class_level','บริบาล 2')
                ->update(['class_level' => 'บริบาล 3']);

            // 1 => 2
            Student::where('status','active')->where('class_level','บริบาล 1')
                ->update(['class_level' => 'บริบาล 2']);

            // จัดเลขที่ใหม่ในชั้น 2 และ 3 (ชั้น 1 ว่าง)
            $this->renumberActiveClass('บริบาล 2');
            $this->renumberActiveClass('บริบาล 3');

            DB::commit();
            return response()->json(['message'=>'rolled up'], 200);
        } catch (\Throwable $e) {
            DB::rollBack();
            \Log::error('ROLLUP_ERROR: '.$e->getMessage(), ['trace'=>$e->getTraceAsString()]);
            return response()->json(['message'=>'Server error'], 500);
        }
    }

    // ช่วยจัดเลขที่ใหม่ (เฉพาะ active ของชั้นนั้น)
    protected function renumberActiveClass(string $classLevel): void
    {
        $students = Student::where('status','active')
            ->where('class_level', $classLevel)
            ->orderByRaw('CASE WHEN number IS NULL OR number = 0 THEN 1 ELSE 0 END')
            ->orderBy('number')
            ->orderBy('id')
            ->get(['id','number']);

        $n = 1;
        foreach ($students as $s) {
            Student::where('id',$s->id)->update(['number' => $n++]);
        }
    }
}
