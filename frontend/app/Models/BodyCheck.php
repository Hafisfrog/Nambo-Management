<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class BodyCheck extends Model
{
    protected $fillable = ['student_id','date','parts'];
    protected $casts = ['date' => 'date', 'parts' => 'array'];
}
