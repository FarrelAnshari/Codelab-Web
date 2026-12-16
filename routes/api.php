<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\BookController;
use App\Http\Controllers\MemberController;
use Illuminate\Support\Facades\Route;

// 1. PUBLIC ROUTES (Bisa diakses siapa saja tanpa token)
Route::prefix('auth')->group(function () {
    Route::post('register', [AuthController::class, 'register']);
    Route::post('login', [AuthController::class, 'login']);
});

Route::apiResource('books', BookController::class)->only(['index', 'show']);

// 2. PROTECTED ROUTES (Wajib login / memiliki Bearer Token)
Route::middleware('auth:api')->group(function () {
    
    // Bisa diakses oleh SEMUA user yang login (User biasa & Admin)
    Route::prefix('auth')->group(function () {
        Route::get('me', [AuthController::class, 'me']);
        Route::post('logout', [AuthController::class, 'logout']);
    });

    // 3. ADMIN ONLY ROUTES (Hanya bisa diakses jika role = admin)
    Route::middleware('role:admin')->group(function () {
        // Create, Update, Delete Buku
        Route::apiResource('books', BookController::class)->except(['index', 'show']);
        
        // Kelola data Member
        Route::apiResource('members', MemberController::class);
        
        // Proses Pinjam & Kembali Buku
        Route::post('members/{member}/borrow-book', [MemberController::class, 'borrowBook']);
        Route::patch('members/{member}/return-book/{book}', [MemberController::class, 'returnBook']);
    });

});