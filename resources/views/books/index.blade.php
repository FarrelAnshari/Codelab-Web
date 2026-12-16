<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Daftar Buku</title>
    <!-- Bootstrap CSS untuk menyamakan dengan gaya desain tabel di modul -->
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.2/dist/css/bootstrap.min.css" rel="stylesheet">
    <style>
        body { background-color: #f3f4f6; }
        .card { border: none; border-radius: 8px; }
        .table thead th { color: #374151; font-weight: 600; font-size: 0.875rem; border-bottom: 2px solid #e5e7eb; }
        .table tbody td { color: #4b5563; font-size: 0.875rem; vertical-align: middle; }
        .badge-tersedia { background-color: #d1fae5; color: #065f46; font-weight: 500; }
        .badge-dipinjam { background-color: #fee2e2; color: #991b1b; font-weight: 500; }
    </style>
</head>
<body class="p-5">

<div class="container-fluid max-w-6xl mx-auto">
    <div class="card shadow-sm p-4">
        <h3 class="mb-4 fw-bold" style="color: #1f2937;">Daftar Buku</h3>

        <div class="table-responsive">
            <table class="table table-bordered mb-0">
                <thead style="background-color: #f9fafb;">
                    <tr class="text-center">
                        <th class="py-3">ID</th>
                        <th class="text-start py-3">JUDUL BUKU</th>
                        <th class="text-start py-3">PENULIS</th>
                        <th class="py-3">STATUS</th>
                        <th class="py-3">PEMINJAM</th>
                        <th class="py-3">FILE</th>
                    </tr>
                </thead>
                <tbody>
                    @forelse($books as $book)
                        <tr class="text-center">
                            <td>{{ $book->id }}</td>
                            <td class="text-start fw-medium" style="color: #111827;">{{ $book->title }}</td>
                            <td class="text-start">{{ $book->author }}</td>
                            <td>
                                @if($book->is_available)
                                    <span class="badge badge-tersedia px-3 py-2 rounded-pill">Tersedia</span>
                                @else
                                    <span class="badge badge-dipinjam px-3 py-2 rounded-pill">Dipinjam</span>
                                @endif
                            </td>
                            <td>
                                <!-- Jika ada relasi member, tampilkan namanya. Jika tidak, tampilkan strip (-) -->
                                {{ $book->member ? $book->member->name : '-' }}
                            </td>
                            <td>
                                <!-- PERBAIKAN: Menggunakan file_path sesuai struktur database barumu -->
                                @if($book->file_path)
                                    <a href="{{ asset('storage/' . $book->file_path) }}" class="btn btn-primary btn-sm fw-medium px-3" target="_blank">Buka File</a>
                                @else
                                    <span class="text-muted" style="font-style: italic; opacity: 0.6;">Tidak ada</span>
                                @endif
                            </td>
                        </tr>
                    @empty
                        <tr>
                            <td colspan="6" class="text-center py-4 text-muted">Belum ada data buku di database.</td>
                        </tr>
                    @endforelse
                </tbody>
            </table>
        </div>
    </div>
</div>

</body>
</html>
