<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class HealthRecord extends Model
{
    protected $fillable = [
        'student_id','month',
        'weight_kg','height_cm',
        'hair','ear','hand','foot','mouth','nose','eat','eye','skin','clothes',
        'notes',
    ];
}
