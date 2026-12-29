# FokusTugas

Aplikasi web statis untuk mengelola tugas harian dan catatan cepat dengan tema dark mode minimalis. Tanpa build step dan tanpa dependensi eksternal — cukup buka di browser.

## Fitur

- **Tugas**: tambah, edit inline (tombol Edit atau klik ganda teks), tandai selesai, hapus.
- **Penghitung tugas aktif** yang diperbarui otomatis.
- **Filter**: Semua / Belum Selesai / Selesai, dengan empty state berbeda untuk daftar kosong vs filter tanpa hasil.
- **Quick Notes**: area catatan cepat dengan autosave (debounce ~300 ms) dan indikator "Tersimpan".
- **Persistensi**: semua tugas dan catatan disimpan di `localStorage` dengan key `fokustugas.v1`.
- **Responsif**: 2 kolom di desktop, 1 kolom bertumpuk di mobile (breakpoint 768px).
- **Aksesibilitas dasar**: elemen semantik, label input, `aria-pressed` pada filter, fokus terlihat.

## Cara Menjalankan

Buka `index.html` langsung di browser, atau jalankan server statis lokal:

```bash
cd fokus-tugas
python3 -m http.server 8000
```

Lalu buka `http://localhost:8000`.

## Catatan Teknis

- **Struktur data**: `localStorage["fokustugas.v1"]` berisi JSON `{ "tasks": [...], "notes": "..." }`. State filter tidak disimpan.
- **Bentuk task**: `{ id, text, done, createdAt }`.
- **ID**: `crypto.randomUUID()` dengan fallback berbasis waktu + acak.
- **Keamanan**: input pengguna dirender dengan `textContent` untuk mencegah XSS.
- **Ketahanan data**: pembacaan `localStorage` dibungkus `try/catch` dan memvalidasi bentuk data; data rusak/kosong jatuh ke default kosong.
- **Tanpa backend**: data hanya tersimpan di browser perangkat ini dan hilang jika site data dibersihkan.

## Struktur Folder

```
fokus-tugas/
├── index.html
├── style.css
├── script.js
├── README.md
└── .gitignore
```
