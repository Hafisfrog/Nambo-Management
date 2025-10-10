<?php
// Controller สำหรับเลื่อนชั้น (ทำแบบ Bulk + รองรับจบการศึกษา)
// app/Http/Controllers/PromotionController.php
namespace App\Http\Controllers;

use App\Models\Student;
use App\Models\PromotionHistory;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class PromotionController extends Controller
{
    /**
     * payload ตัวอย่าง:
     * {
     *   "student_ids": [1,2,3],
     *   "to_level": "บริบาล2",   // หรือส่ง "graduate": true
     *   "year": 2025,
     *   "note": "เลื่อนอัตโนมัติปลายภาค"
     * }
     */
    public function bulkPromote(Request $request)
    {
        $data = $request->validate([
            'student_ids' => 'required|array|min:1',
            'student_ids.*' => 'integer|exists:students,id',
            'to_level' => 'nullable|string',
            'graduate' => 'nullable|boolean',
            'year' => 'nullable|integer',
            'note' => 'nullable|string',
        ]);

        // กฎ mapping ชั้น (ถ้าจะบังคับลำดับ)
        // ตัวอย่าง: บริบาล1 -> บริบาล2 -> จบ
        $levelOrder = ['บริบาล1','บริบาล2','บริบาล3','อนุบาล1','อนุบาล2','อนุบาล3'];

        $adminId = $request->user()->id ?? null;

        DB::beginTransaction();
        try {
            $students = Student::whereIn('id', $data['student_ids'])->lockForUpdate()->get();

            foreach ($students as $st) {
                $from = $st->class_level;
                $to   = $data['to_level'] ?? null;

                if (!empty($data['graduate']) && $data['graduate'] === true) {
                    // ทำเป็นจบการศึกษา
                    PromotionHistory::create([
                        'student_id' => $st->id,
                        'from_level' => $from,
                        'to_level'   => null,
                        'year'       => $data['year'] ?? now()->year,
                        'note'       => $data['note'] ?? 'graduated',
                        'by_user_id' => $adminId,
                    ]);
                    $st->update([
                        'status' => 'graduated',
                        'class_level' => $from, // คงไว้หรือจะ set null ก็ได้
                        'academic_year' => $data['year'] ?? now()->year,
                    ]);
                    continue;
                }

                // ถ้า force ระบุ to_level มาก็ใช้เลย
                if ($to) {
                    PromotionHistory::create([
                        'student_id' => $st->id,
                        'from_level' => $from,
                        'to_level'   => $to,
                        'year'       => $data['year'] ?? now()->year,
                        'note'       => $data['note'] ?? null,
                        'by_user_id' => $adminId,
                    ]);
                    $st->update([
                        'class_level' => $to,
                        'academic_year' => $data['year'] ?? now()->year,
                        'status' => 'active',
                    ]);
                    continue;
                }

                // ไม่ได้ส่ง to_level มา -> คำนวณจาก mapping
                if ($from && in_array($from, $levelOrder)) {
                    $idx = array_search($from, $levelOrder);
                    $next = $levelOrder[$idx + 1] ?? null; // ไม่มีถัดไป = จบ
                    if (!$next) {
                        // ไม่มีระดับถัดไป => จบ
                        PromotionHistory::create([
                            'student_id' => $st->id,
                            'from_level' => $from,
                            'to_level'   => null,
                            'year'       => $data['year'] ?? now()->year,
                            'note'       => $data['note'] ?? 'graduated (auto)',
                            'by_user_id' => $adminId,
                        ]);
                        $st->update([
                            'status' => 'graduated',
                            'academic_year' => $data['year'] ?? now()->year,
                        ]);
                    } else {
                        PromotionHistory::create([
                            'student_id' => $st->id,
                            'from_level' => $from,
                            'to_level'   => $next,
                            'year'       => $data['year'] ?? now()->year,
                            'note'       => $data['note'] ?? null,
                            'by_user_id' => $adminId,
                        ]);
                        $st->update([
                            'class_level' => $next,
                            'academic_year' => $data['year'] ?? now()->year,
                            'status' => 'active',
                        ]);
                    }
                } else {
                    // ไม่มี class_level เดิม -> ถ้าต้องการ set เริ่มต้น
                    // ข้ามหรือ set เป็นระดับเริ่มต้น
                }
            }

            DB::commit();
            return response()->json(['message' => 'เลื่อนชั้นสำเร็จ', 'count' => count($students)], 200);

        } catch (\Throwable $e) {
            DB::rollBack();
            return response()->json(['message' => 'เลื่อนชั้นไม่สำเร็จ', 'error' => $e->getMessage()], 500);
        }
    }
}

