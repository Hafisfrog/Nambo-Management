<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\User;
use Illuminate\Support\Facades\Hash;

class AdminSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // เช็คก่อนว่ามี Admin หรือยัง
        $admin = User::where('email', 'admin@example.com')->first();

        if (!$admin) {
            User::create([
                'name' => 'Super Admin',
                'email' => 'admin@example.com',
                'password' => Hash::make('password123'), // 🔑 ตั้งรหัสผ่านเองได้
                'role' => 'admin', // 👈 ต้องมี ENUM('user','teacher','parent','admin')
            ]);
        }
    }
}
