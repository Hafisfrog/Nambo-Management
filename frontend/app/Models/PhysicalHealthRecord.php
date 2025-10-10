<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PhysicalHealthRecord extends Model
{
    protected $fillable = [
        'student_id','year','term',
        'dental_jun','dental_sep','dental_sum_t1',
        'dental_dec','dental_feb','dental_sum_t2',
        'immunization_t1','immunization_t2','immunization_note',
        'healthcheck_t1','healthcheck_t2','healthcheck_note',
    ];
}

