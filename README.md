# 🌱 MyTani — Platform Kemitraan, Investasi & Manajemen Pertanian

**MyTani** adalah aplikasi web frontend berbasis **HTML5 Semantik**, **CSS3 (Material You / Material Design 3)**, dan **ES6+ Modular JavaScript** yang terintegrasi dengan layanan **REST API Python Flask** (`http://127.0.0.1:5000/api/v1`).

Platform ini menghubungkan **Pemilik Lahan (Admin)** dengan **Investor (Client)** secara transparan—mulai dari katalog lahan publik, pengajuan dan persetujuan investasi dengan koordinasi WhatsApp, hingga pengelolaan lahan dan tanaman (termasuk transaksi atomik).

## 🌐 Live Demo
* **URL Publik (Vercel):** `https://<nama-proyek>.vercel.app/` *(ganti dengan URL hasil deployment Vercel/Netlify kamu)*
* **Backend API:** Python Flask REST API (`http://127.0.0.1:5000/api/v1`)

---

## ✨ Fitur Utama

### 1. Multi-Peran & Autentikasi JWT (`RBAC`)
* **Landing Page Publik (`index.html`)**: Menampilkan ringkasan statistik lahan (total lahan, luas total, lahan aktif) dan katalog lahan yang terbuka untuk pendanaan.
* **Registrasi Multi-Role (`register.html`)**: Pengguna dapat mendaftar sebagai **Client (Investor)** atau **Admin (Pemilik Lahan)** lengkap dengan validasi sisi klien (*username*, *email*, *nomor WhatsApp*, dan *password* minimal 8 karakter).
* **Login & Sesi JWT (`login.html`)**: Autentikasi menggunakan *Bearer Token* (`mytani_access_token`) yang disimpan di `localStorage`, dilengkapi proteksi halaman (*RBAC Guard*) agar pengguna `user` otomatis diarahkan ke `investor.html` dan `admin` ke `dashboard.html`.

### 2. Portal Pemilik Lahan / Admin
* **Dashboard Monitoring (`dashboard.html`)**: Ringkasan metrik (Total Luas Lahan, Tanaman Aktif, Kesehatan Tanaman, Peta Lokasi) dengan pencarian *real-time*, filter status, dan paginasi untuk lahan serta tanaman.
* **Kelola Lahan (`lands.html`)**: CRUD data lahan lengkap dengan fitur **Tambah Jenis Tanah Baru** melalui dialog modal interaktif.
* **Kelola Tanaman (`plants.html`)**: Mendukung dua mode input:
  * **Mode Reguler**: Menambah/mengubah tanaman pada lahan yang sudah ada.
  * **Mode Atomik**: Membuka **Lahan Baru + Tanaman Pertama** sekaligus dalam satu transaksi atomik (`POST /api/v1/plants/atomic`).
* **Manajemen Pengajuan Investasi (`investments.html`)**: Daftar pengajuan investasi masuk dari investor, tombol **ACC** (persetujuan via `PATCH /api/v1/investments/:id/approve`), dan tombol **Hubungi WA** yang langsung mengarah ke tautan WhatsApp dengan pesan otomatis.

### 3. Portal Investor / Client (`investor.html`)
* **Portofolio Investasi Saya**: Menampilkan total nominal investasi, jumlah transaksi, lahan yang disetujui, serta tabel status pengajuan dan komoditas yang ditanam.
* **Katalog Lahan Siap Didanai**: Dilengkapi pencarian lahan, filter status (*Semua / Aktif / Nonaktif*), dan paginasi.
* **Modal Pengajuan Investasi**: Mengajukan pendanaan lahan (minimal Rp 100.000) beserta catatan untuk pemilik lahan.

### 4. Pengaturan Profil (`profile.html`)
* Menampilkan informasi akun dan role pengguna.
* Fitur **Edit Profil** (username, email, dan nomor WhatsApp/telepon) serta tombol kembali dinamis sesuai role.

### 5. Optimasi UX, Performa, Aksesibilitas & Testing
* **Client-Side Validation**: Mencegah pengiriman HTTP `POST`/`PUT` yang tidak valid dengan indikator visual `.input-invalid`, `aria-invalid="true"`, dan pemindahan fokus otomatis ke kolom error pertama.
* **Persistensi State (`localStorage`)**: Menyimpan kata kunci pencarian dan batas paginasi (`per_page`) dengan perlindungan `try-catch` agar tetap bertahan saat halaman di-refresh (`F5`).
* **Debouncing Pencarian (`400ms`)**: Menahan lonjakan permintaan jaringan (*request flooding*) saat pengguna mengetik cepat di kolom pencarian.
* **UI States Lengkap**: Komponen *Loading State* (spinner & skeleton card untuk mencegah *Cumulative Layout Shift*), *Empty State*, dan *Error State* dengan tombol *Retry*.
* **Standar Aksesibilitas (WAI-ARIA & WCAG 2.1 AA)**: HTML5 semantik, *Skip Link*, `aria-hidden="true"` pada ikon dekoratif, `scope="col"` pada header tabel, `role="dialog"` + `aria-modal="true"` pada modal, serta navigasi *keyboard-only*.
* **Clean Code & Automated Testing**: Standarisasi kode dengan ESLint & Prettier serta pengujian unit otomatis menggunakan **Vitest**.

---

## 📁 Struktur Direktori Proyek

```text
.
├── assets/
│   ├── css/
│   │   └── style.css                 # Tema Material Design 3, layout responsif, skeleton & modal
│   └── js/
│       ├── modules/
│       │   ├── api_service.js        # Fetch API wrapper, JWT Bearer header & session guard
│       │   ├── dateTime_service.js   # Pemformatan tanggal & hari real-time
│       │   ├── investment_service.js # Logika Portal Investor, ACC Admin & integrasi WhatsApp
│       │   ├── landing_service.js    # Fetch statistik & katalog lahan publik untuk index.html
│       │   ├── land_service.js       # Layanan CRUD Lahan & cache referensi lahan
│       │   ├── plant_service.js      # Layanan CRUD Tanaman & transaksi atomik
│       │   ├── state_ui.js           # Komponen Loading, Empty & Error State
│       │   ├── storage_validator.js  # Validasi client-side, localStorage & debounce (400ms)
│       │   ├── ui_renderer.js        # Rendering metrik, kartu dashboard & kartu CRUD
│       │   └── validator.js          # Validasi form Login & Register
│       └── main.js                   # Entry point & orkestrasi event seluruh halaman
├── tests/
│   └── mytani_utils.test.js          # Suite unit test Vitest (validasi, role, luas, debounce)
├── .eslintrc.json                    # Konfigurasi ESLint
├── .prettierrc                       # Konfigurasi Prettier
├── .gitignore                        # Pengecualian node_modules & dist
├── package.json                      # Konfigurasi ES Module & script Vitest/Vite
├── vercel.json                       # Konfigurasi routing MPA untuk deployment Vercel
├── vite.config.js                    # Konfigurasi build Multi-Page App (Vite)
├── crud.html                         # Halaman antarmuka CRUD lahan
├── dashboard.html                    # Dashboard utama Admin (metrics, live search & paginasi)
├── index.html                        # Landing page publik MyTani
├── investments.html                  # Halaman manajemen pengajuan investasi (Admin)
├── investor.html                     # Portal portofolio & pendanaan lahan (Investor)
├── lands.html                        # Halaman kelola lahan & modal jenis tanah
├── login.html                        # Halaman masuk (JWT Auth)
├── plants.html                       # Halaman kelola tanaman (Mode Reguler & Atomik)
├── profile.html                      # Halaman profil & edit akun
├── register.html                     # Halaman registrasi akun (Client / Admin)
└── README.md                         # Dokumentasi proyek
```

---

## 🧪 Hasil Pengujian Unit (Vitest) — Modul 15

Pengujian otomatis dijalankan menggunakan perintah `npm test` (`vitest run v2.1.9`) pada berkas `tests/mytani_utils.test.js`:

* **Test Files:** `1 passed (1)`
* **Tests:** `6 passed (6)`
* **Duration:** `757ms`

| No | Skenario Pengujian | Status |
| :-: | :--- | :---: |
| 1 | Validasi menerima payload lahan yang valid dan memangkas spasi | ✅ PASS |
| 2 | Validasi melempar error jika nama lahan kurang dari 3 karakter (*negative case*) | ✅ PASS |
| 3 | Validasi melempar error jika luas lahan `<= 0` (*negative case*) | ✅ PASS |
| 4 | `resolveUserRole` membedakan peran `admin` dan `investor` secara akurat | ✅ PASS |
| 5 | `calculateTotalArea` menjumlahkan luas seluruh lahan dengan format 2 desimal | ✅ PASS |
| 6 | `debounce` hanya mengeksekusi callback 1 kali setelah jeda `400ms` | ✅ PASS |

> *(Letakkan screenshot terminal hasil `npm test` di folder `screenshots/vitest-pass.png` untuk melengkapi dokumentasi repo.)*

---

## 🏗️ Hasil Production Build MPA (Vite)

Uji *build* produksi dijalankan dengan perintah `npx vite build` (`vite v6.4.6`):

* **Modules Transformed:** `23 modules`
* **Build Time:** `294ms`
* **Output Halaman HTML:** Seluruh 10 halaman (`login.html`, `investments.html`, `register.html`, `profile.html`, `crud.html`, `index.html`, `investor.html`, `dashboard.html`, `lands.html`, `plants.html`) berhasil dirakit ke folder `dist/` beserta aset terbundel (`main-*.css` & `main-*.js`).

> *(Letakkan screenshot terminal hasil `npx vite build` di folder `screenshots/vite-build.png` jika diperlukan.)*

---

## 📊 Hasil Audit Google Lighthouse (Desktop — Incognito) — Modul 14

Pengujian kualitas performa, aksesibilitas, praktik terbaik, dan SEO menggunakan **Google Lighthouse** menghasilkan skor tinggi (target $\ge 90$ pada seluruh kategori):

| Halaman | Performance | Accessibility | Best Practices | SEO | Status |
| :--- | :---: | :---: | :---: | :---: | :---: |
| `login.html` | **100** | **100** | **96** | **100** | ✅ Lulus |
| `dashboard.html` | **100** | **98** | **96** | **100** | ✅ Lulus |

> *(Letakkan screenshot bukti audit di folder `screenshots/lighthouse-login.png` dan `screenshots/lighthouse-dashboard.png`.)*

---

## 🚀 Instalasi, Pengujian & Menjalankan Proyek

1. **Instalasi devDependencies:**
   ```bash
   npm install
   ```
2. **Menjalankan Unit Testing (Vitest):**
   ```bash
   npm test
   ```
3. **Menjalankan Uji Build Produksi (Vite):**
   ```bash
   npx vite build
   ```
4. **Menjalankan Aplikasi Secara Lokal:**
   * Pastikan server **Backend Flask MyTani** sudah berjalan pada `http://127.0.0.1:5000` dengan konfigurasi CORS:
     ```env
     ALLOWED_ORIGINS=http://127.0.0.1:5500,http://localhost:5500
     ```
   * Jalankan `index.html` melalui ekstensi **Live Server** (`port 5500`) di VS Code / VSCodium, atau jalankan `npm run dev`.

---

## 🧪 Ringkasan Pengujian Fungsional

| No | Skenario Uji | Hasil yang Diharapkan |
| :-: | :--- | :--- |
| 1 | **Validasi Input Sisi Klien** | Input tidak valid (kosong / luas `0` / nama `< 3` karakter) menampilkan pesan error merah di bawah kolom dan mencatat **0 request `POST`**. |
| 2 | **Persistensi `localStorage`** | Kata kunci pencarian & jumlah item per halaman tetap tersimpan setelah halaman di-refresh (`F5`). |
| 3 | **Efisiensi Debounce (`400ms`)** | Mengetik cepat di kolom pencarian hanya mengirim **1 request `HTTP GET`** setelah jeda $400\text{ ms}$. |
| 4 | **Navigasi Keyboard & Modal** | Seluruh tombol, link, dan input dapat dijangkau dengan `Tab`, serta dialog modal memiliki manajemen fokus yang baik. |
| 5 | **Integrasi Investasi & WA** | Admin dapat menyetujui (`ACC`) pengajuan investor lalu membuka tautan WhatsApp dengan pesan koordinasi otomatis. |

---

**Disusun oleh:** M N Jamal Thaariq (`1125102212` — Kelas `SP3`)  
**Program Studi:** S1 Teknik Informatika — STIKOM PGRI Banyuwangi (2026)