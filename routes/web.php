<?php

use Illuminate\Support\Facades\Route;
use App\Models\Book; // Pastikan Model Book di-import

Route::get('/', function () {
    return view('welcome');
});

// Route untuk menampilkan halaman web daftar buku
Route::get('/books', function () {
    $books = Book::all(); // Mengambil seluruh data buku dari database
    return view('books.index', compact('books')); // Mengirim data ke file index.blade.php
});
