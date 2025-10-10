<?php

// app/Models/OutdoorRecord.php
namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class OutdoorRecord extends Model
{
    protected $fillable = [
        'student_id','observed_at',
        'rule_understanding','interest_play','motor_skill','notes',
    ];
}

