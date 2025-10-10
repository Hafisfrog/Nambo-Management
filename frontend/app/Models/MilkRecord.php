<?php
// app/Models/MilkRecord.php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class MilkRecord extends Model
{
    protected $table = 'milk_records';
    protected $fillable = ['date','student_id','drank'];
    protected $casts = [
        'date'  => 'date',
        'drank' => 'boolean',
    ];
}
