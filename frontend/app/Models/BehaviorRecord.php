<?php

// app/Models/BehaviorRecord.php
// app/Models/BehaviorRecord.php
namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class BehaviorRecord extends Model
{
    protected $fillable = [
        'student_id',
        'observed_at',
        'behavior',
        'intervention',
    ];

    protected $casts = [
        'observed_at' => 'date',   // ✅ ให้ Laravel แปลงเป็น Carbon อัตโนมัติ
    ];

    public function student()
    {
        return $this->belongsTo(Student::class);
    }
}


