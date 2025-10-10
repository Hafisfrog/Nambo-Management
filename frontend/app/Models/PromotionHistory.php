<?php

// app/Models/PromotionHistory.php
// app/Models/PromotionHistory.php
namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PromotionHistory extends Model
{
    protected $fillable = [
        'student_id','from_level','to_level','year','note','by_user_id','promoted_at'
    ];

    public function student(): BelongsTo {
        return $this->belongsTo(Student::class);
    }
    public function byUser(): BelongsTo {
        return $this->belongsTo(User::class, 'by_user_id');
    }
}
// app/Models/Student.php
// public function promotions()
// {
//     return $this->hasMany(\App\Models\PromotionHistory::class);
// }