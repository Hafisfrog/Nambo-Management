<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;

class AdminUserController extends Controller
{
    // GET /api/admin/users
    public function index()
    {
        // ดึงผู้ใช้ทั้งหมด (เลือก field เท่าที่ใช้)
        return response()->json(
            User::select('id','name','email','role')->orderBy('id','asc')->get()
        );
    }

    // PATCH /api/admin/users/{user}/role
    public function updateRole(Request $request, User $user)
    {
        $request->validate([
            'role' => 'required|in:user,teacher,parent,admin'
        ]);

        $user->role = $request->role;
        $user->save();

        return response()->json(['message' => 'Updated', 'user' => $user]);
    }
}
