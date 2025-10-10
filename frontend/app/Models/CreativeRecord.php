<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class CreativeRecord extends Model
{
    use HasFactory;

    protected $fillable = [
        'student_id','observed_at',
        'coordination','originality','expression',
        'notes'
    ];

    protected $casts = [
        'observed_at' => 'date',
    ];
}

