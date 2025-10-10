<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class MovementObservation extends Model
{
    protected $fillable = [
        'student_id','month',
        'body_movement','gesture_follow','fun_expression',
        'summary'
    ];
}

