<?php
// app/Models/FreeplayRecord.php
namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class FreeplayRecord extends Model
{
    protected $table = 'freeplay_records';

    protected $fillable = [
        'student_id','observed_at',
        'adaptation','communication','attention_span','notes',
    ];

    protected $casts = [
        'observed_at' => 'date',
    ];
}
