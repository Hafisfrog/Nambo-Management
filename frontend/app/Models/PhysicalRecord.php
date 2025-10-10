<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PhysicalRecord extends Model
{
    protected $fillable = [
        'student_id', 'observed_at',
        'weight_kg', 'height_cm', 'head_circum_cm'
    ];

    protected $casts = [
        'observed_at' => 'date',
        'weight_kg'   => 'float',
        'height_cm'   => 'float',
        'head_circum_cm' => 'float',
    ];
}

