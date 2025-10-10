<?php

// app/Models/ExperienceObservation.php
namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ExperienceObservation extends Model
{
    protected $fillable = [
        'student_id','month','talk_opinion','answering','express','summary',
    ];
}

