<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Student extends Model
{
    use HasFactory;

  protected $fillable = [
  'number','fullname','student_id','citizen_id','birthday',
  'father_name','father_job','mother_name','mother_job','phone',
  'class_level','status','graduated_at' 
];
 
    public function scopeActive($q) {
        return $q->where('status','active');
    }
    // จากAttendance::class
    public function attendances()
{
    return $this->hasMany(\App\Models\Attendance::class);
}

}

