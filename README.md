# Sistem Perpustakaan — Laravel REST API & Frontend Integrasi (Modul 4–6)

Proyek ini merupakan implementasi lengkap sistem perpustakaan dari **Modul 4** (REST API CRUD & peminjaman buku), **Modul 5** (JWT Auth, RBAC Admin/User, File Upload), hingga **Modul 6** (Integrasi Frontend HTML/CSS/Vanilla JS dengan `apiFetch` dan konfigurasi CORS).

## Teknologi yang Digunakan

- **Backend**: PHP 8.2+, Laravel 12, MySQL, `php-open-source-saver/jwt-auth`
- **Frontend**: HTML5, CSS3, Vanilla JavaScript (`fetch` + `apiFetch`)

## Struktur Folder Utama

- `app/` — Controller (`AuthController`, `BookController`, `MemberController`), Middleware (`CheckRole`), Model (`User`, `Book`, `Member`), Form Request, dan API Resource
- `config/` — Konfigurasi Laravel termasuk `auth.php`, `jwt.php`, dan `cors.php`
- `database/` — Migration (`books`, `members`, `role`, `file_path`) dan Seeder (`MemberSeeder`, `AdminSeeder`)
- `routes/` — Definisi route API (`api.php`) dan Web (`web.php`)
- `frontend/` — Antarmuka web statis (`index.html`, `style.css`, `app.js`)

## Instalasi & Menjalankan Backend

1. Clone repository dan masuk ke folder proyek:
   ```bash
   git clone https://github.com/FarrelAnshari/Codelab-Web.git
   cd Codelab-Web
   ```
2. Install dependency PHP dan siapkan `.env`:
   ```bash
   composer install
   cp .env.example .env
   php artisan key:generate
   php artisan jwt:secret
   ```
3. Sesuaikan konfigurasi database MySQL di `.env` (`DB_CONNECTION=mysql`, `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD`).
4. Jalankan migration, seeder, dan symbolic link storage:
   ```bash
   php artisan migrate --seed
   php artisan db:seed --class=AdminSeeder
   php artisan storage:link
   php artisan config:clear
   ```
5. Jalankan server Laravel:
   ```bash
   php artisan serve
   ```
   Backend berjalan di `http://127.0.0.1:8000`.

## Konfigurasi CORS (`config/cors.php`)

Agar browser mengizinkan request dari frontend, pastikan `allowed_origins` di `config/cors.php` sudah mencakup origin frontend yang digunakan (misalnya Live Server):

```php
'allowed_origins' => [
    'http://127.0.0.1:5500',
    'http://localhost:5500',
    'http://127.0.0.1:3000',
    'http://localhost:3000',
    'http://localhost:5173',
    'http://127.0.0.1:5173',
],
```

Jika mengubah `config/cors.php`, jalankan:

```bash
php artisan config:clear
```

## Menjalankan Frontend (Modul 6)

1. Pastikan backend berjalan di `http://127.0.0.1:8000`.
2. Buka `frontend/index.html` menggunakan ekstensi **Live Server** di VS Code / Antigravity (`http://127.0.0.1:5500/frontend/index.html`).
3. Untuk mencoba fitur Admin (`POST /api/books` dan `DELETE /api/books/{id}`), login di panel **Akses Admin** menggunakan akun admin dari `AdminSeeder` (`admin@gmail.com` / `11223344`) atau tempelkan token JWT yang valid.

## Dokumentasi Endpoint API

| Method | Endpoint | Auth | Role | Deskripsi |
|---|---|---|---|---|
| POST | `/api/auth/register` | Tidak | Public | Mendaftarkan akun pengguna baru (`role: user`) |
| POST | `/api/auth/login` | Tidak | Public | Login dan mengembalikan token JWT |
| GET | `/api/auth/me` | Ya (Bearer) | Semua login | Menampilkan profil pengguna aktif |
| POST | `/api/auth/logout` | Ya (Bearer) | Semua login | Mengakhiri sesi dan meng-invalidate token JWT |
| GET | `/api/books` | Tidak | Public | Menampilkan daftar buku |
| GET | `/api/books/{id}` | Tidak | Public | Menampilkan detail satu buku |
| POST | `/api/books` | Ya (Bearer) | Admin | Menambahkan buku baru (mendukung JSON maupun upload `file_path`) |
| PUT/PATCH | `/api/books/{id}` | Ya (Bearer) | Admin | Mengubah data buku |
| DELETE | `/api/books/{id}` | Ya (Bearer) | Admin | Menghapus data buku |
| GET/POST/PUT/PATCH/DELETE | `/api/members` | Ya (Bearer) | Admin | CRUD data member |
| POST | `/api/members/{member}/borrow-book` | Ya (Bearer) | Admin | Meminjam buku untuk member |
| PATCH | `/api/members/{member}/return-book/{book}` | Ya (Bearer) | Admin | Mengembalikan buku yang dipinjam |
