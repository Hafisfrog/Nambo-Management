<?php

// app/Models/GameRecord.php
namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class GameRecord extends Model
{
    protected $fillable = [
        'student_id','observed_at',
        'understanding','correctness','waiting_tidy','notes',
    ];
}

