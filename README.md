# SistemPerpustakaanDigital

# 📚 Sistem Informasi Perpustakaan (E-Library)

Aplikasi Fullstack Web untuk manajemen perpustakaan (Peminjaman, Pengembalian, Denda, Reward, E-book) dengan konsep desain **Dark Academia**.

---

## 🛠️ Requirements (Prasyarat)

Sebelum menjalankan aplikasi, pastikan komputer Anda sudah terinstall software berikut:

### 1. Node.js & NPM
* **Fungsi:** Untuk menjalankan server backend (JavaScript runtime).
* **Cara Cek:** Buka terminal/CMD, ketik `node -v`. Jika muncul versi (misal: v18.x.x), berarti sudah aman.
* **Download:** [nodejs.org](https://nodejs.org/) (Pilih versi LTS).

### 2. Database Server (MySQL)
* **Fungsi:** Untuk menyimpan data user, buku, transaksi, dll.
* **Rekomendasi:** Gunakan **XAMPP** (paling mudah untuk Windows) atau MySQL Workbench.
* **Download:** [apachefriends.org](https://www.apachefriends.org/).

### 3. Code Editor
* **Rekomendasi:** Visual Studio Code (VS Code).

### 4. Git (Opsional)
* **Fungsi:** Untuk version control dan push ke GitHub.

---

## 🚀 Cara Install & Menjalankan Project

Ikuti langkah-langkah ini secara berurutan:

### Langkah 1: Setup Database
1.  Nyalakan **Apache** dan **MySQL** di XAMPP Control Panel.
2.  Buka browser, akses `http://localhost/phpmyadmin`.
3.  Buat database baru dengan nama: **`library_db`** (atau sesuaikan dengan config Anda).
4.  Import file SQL (jika Anda sudah memilikinya) atau buat tabel-tabel yang diperlukan (`users`, `books`, `loans`, `fines`, `rewards`, dll).

### Langkah 2: Setup Backend (Server)
1.  Buka terminal/CMD di folder root project (`library-app/`).
2.  Install semua library yang dibutuhkan dengan perintah berikut:

    ```bash
    npm install
    ```

    *Jika Anda belum memiliki file `package.json`, jalankan perintah manual ini:*
    ```bash
    npm install express mysql2 dotenv cors bcryptjs jsonwebtoken multer
    npm install --save-dev nodemon
    ```

3.  Buat file **`.env`** di folder root, lalu isi konfigurasi berikut:
    ```env
    PORT=3000
    DB_HOST=localhost
    DB_USER=root
    DB_PASS=
    DB_NAME=library_db
    JWT_SECRET=rahasia_negara_api
    ```

4.  Jalankan server backend:
    ```bash
    node index.js
    ```
    *(Atau jika menggunakan nodemon: `npm start` / `npx nodemon index.js`)*

    Pastikan muncul pesan: **"Server running on http://localhost:3000"**.

### Langkah 3: Menjalankan Frontend
1.  Karena ini menggunakan HTML/JS native, Anda tidak perlu `npm install` di folder frontend.
2.  Cukup buka file `frontend/login.html` atau `frontend/landing.html` menggunakan browser.
3.  **Sangat Disarankan:** Gunakan Extension **"Live Server"** di VS Code.
    * Klik kanan pada `login.html` -> Pilih **"Open with Live Server"**.
    * Ini mencegah error CORS atau path gambar yang kadang terjadi jika membuka file langsung (`file://...`).

### Tips Tambahan:
1. Jika folder `node_modules` belum ada di komputer Anda, menjalankan perintah `npm install` (sesuai langkah di atas) adalah hal yang wajib. Ini akan mendownload semua "alat" (library) yang kita gunakan seperti Express, Multer, MySQL2, dll ke dalam folder proyek Anda.
---

## 📦 Struktur Folder

```text
library-app/
├── node_modules/       # Library Backend (otomatis muncul setelah npm install)
├── src/                # Source Code Backend (API)
│   ├── config/         # Koneksi Database
│   ├── controllers/    # Logika Bisnis
│   ├── routes/         # Jalur URL API
│   ├── middleware/     # Auth & Upload handler
│   └── utils/          # Fungsi bantuan (seperti notifikasi)
├── frontend/           # Tampilan Web (UI)
│   ├── admin/          # Halaman Admin
│   ├── member/         # Halaman Member
│   ├── staff/          # Halaman Staff
│   ├── css/            # Style (Dark Academia)
│   └── js/             # Logika Frontend
├── uploads/            # Penyimpanan Gambar Cover & E-book
│   ├── covers/
│   └── ebooks/
├── .env                # Konfigurasi Rahasia
├── index.js            # Entry Point Server
├── package.json        # Daftar Dependency
└── README.md           # Dokumentasi ini


