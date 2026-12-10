# 🌱 MyTani — Aplikasi Manajemen Lahan & Tanaman Pertanian (Pertemuan 12)

Aplikasi web manajemen lahan dan tanaman pertanian berbasis arsitektur **ES6+ Modular JavaScript**, **HTML5 Semantik**, dan **CSS3 Modular** yang terintegrasi dengan layanan REST API Python Flask (`http://127.0.0.1:5000/api/v1`).

Pada **Pertemuan 12 (Dasar Pemrograman Frontend — KK112104)**, proyek ini ditingkatkan dengan tiga fitur utama:
1. **Validasi Input Sisi Klien (*Client-Side Validation*)** sebagai lapisan pertahanan pertama sebelum mengirimkan permintaan HTTP `POST`/`PUT` ke server.
2. **Persistensi State Aplikasi via Web Storage API (`localStorage`)** yang dilindungi blok `try-catch` agar kata kunci pencarian dan batas paginasi (`per_page`) tetap bertahan saat halaman dimuat ulang (*Refresh* `F5`).
3. **Optimasi Pencarian Real-Time (*Debouncing* 400 ms)** menggunakan *Higher-Order Function* berbasis *closure* `setTimeout` dan `clearTimeout` untuk menekan lonjakan permintaan jaringan (*request flooding*).

---

## 📁 Struktur Direktori Proyek

```text
tugas-pertemuan-12/
├── assets/
│   ├── css/
│   │   └── style.css                 # Styling layout, badge status, & highlight input invalid (.input-invalid)
│   └── js/
│       ├── modules/
│       │   ├── api_service.js        # Layanan Fetch API Envelope, JWT Bearer Header & Manajemen Sesi
│       │   ├── dateTime_service.js   # Pemformatan tanggal & waktu real-time pada dashboard
│       │   ├── land_service.js       # Layanan CRUD Lahan & referensi seluruh lahan (allLandsCache)
│       │   ├── plant_service.js      # Layanan CRUD Tanaman & Transaksi Atomik Lahan + Tanaman
│       │   ├── state_ui.js           # Manajemen UI States (Loading Spinner, Empty State & Error Retry)
│       │   ├── storage_validator.js  # [BARU Pertemuan 12] Validasi Client-Side, Web Storage & Debounce Utility
│       │   ├── ui_renderer.js        # Rendering kartu dashboard, metrik ringkasan & tabel CRUD
│       │   └── validator.js          # Validasi formulir autentikasi (Login & Register)
│       └── main.js                   # [UPDATE Pertemuan 12] Integrasi validasi form, persistensi state & debounce
├── crud.html                         # Halaman antarmuka pengelolaan data terpadu
├── dashboard.html                    # [UPDATE Pertemuan 12] Live Search (400ms), selector per_page & paginasi
├── index.html                        # Halaman Login JWT
├── lands.html                        # [UPDATE Pertemuan 12] Form CRUD Lahan dengan validasi client-side
├── plants.html                       # [UPDATE Pertemuan 12] Form Tanaman Reguler & Atomik dengan validasi client-side
├── profile.html                      # Halaman profil pengguna & edit profil
├── register.html                     # Halaman registrasi akun (Role User / Admin)
└── README.md                         # Dokumentasi proyek & bukti pengujian Browser DevTools
```

---

## ⚙️ Rincian Fitur Pertemuan 12 (`assets/js/modules/storage_validator.js`)

### 1. Validasi Input Client-Side
* **Formulir Kelola Lahan (`validateLandFormClient`)**: Memvalidasi nama lahan minimal 3 karakter (setelah `.trim()`), luas lahan berupa angka valid $> 0\text{ Ha}$, serta lokasi lahan minimal 3 karakter.
* **Formulir Kelola Tanaman Reguler & Atomik (`validatePlantFormClient` & `validateAtomicFormClient`)**: Memastikan lahan induk dipilih, nama tanaman minimal 3 karakter, dan jumlah plot/batang berupa bilangan bulat valid $\ge 1$.
* **Umpan Balik Visual & Aksesibilitas**: Menambahkan kelas `.input-invalid`, menyetel atribut `aria-invalid="true"`, menampilkan pesan galat di bawah kolom terkait, serta memindahkan fokus kursor otomatis ke kolom galat pertama.

### 2. Persistensi Web Storage (`localStorage`)
Menyimpan state pencarian dan paginasi menggunakan prefix khusus aplikasi MyTani di dalam blok `try-catch`:
* `mytani_land_last_search` — Kata kunci pencarian terakhir pada daftar lahan.
* `mytani_land_per_page` — Preferensi jumlah baris lahan per halaman (`5`, `10`, atau `20` item).
* `mytani_plant_last_search` — Kata kunci pencarian terakhir pada daftar tanaman.
* `mytani_plant_per_page` — Preferensi jumlah baris tanaman per halaman (`5`, `10`, atau `20` item).

### 3. Optimasi Pencarian Real-Time (`debounce`)
* Menggunakan fungsi `debounce(callbackFn, 400)` pada event `input` kolom pencarian lahan dan tanaman di `dashboard.html`.
* Selama pengguna mengetik cepat di bawah jeda $400\text{ ms}$, timer sebelumnya dibatalkan melalui `clearTimeout()` sehingga server backend hanya menerima **1 kali request `HTTP GET`** setelah pengguna selesai mengetik.

---

## 🧪 Prosedur Pengujian & Bukti Inspeksi Browser DevTools

| No | Skenario Uji | Langkah Pengujian | Hasil yang Diharapkan |
| :-: | :--- | :--- | :--- |
| 1 | **Validasi Input Sisi Klien** | Kosongkan input atau masukkan luas `0` / nama `< 3` huruf pada form Lahan/Tanaman, lalu klik tombol **Simpan**. | Pesan error merah muncul tepat di bawah kolom input tidak valid; tab **Network** mencatat **0 request `POST`**. |
| 2 | **Persistensi `localStorage`** | Ketik kata kunci pencarian (misal `Kopi`) dan pilih `10 Item` per halaman, lalu tekan **Refresh (`F5`)**. | Kolom pencarian tetap terisi `Kopi`, dropdown tetap `10 Item`, dan hasil filter langsung dimuat otomatis. |
| 3 | **Efisiensi Debounce (`400ms`)** | Buka tab **Network (Fetch/XHR)**, ketik kata kunci pencarian secara cepat dalam satu tarikan ketikan. | Hanya terkirim **1 request `HTTP GET`** (`?search=...`) setelah jeda $400\text{ ms}$ berhenti mengetik. |
| 4 | **Reset Filter & Storage** | Klik tombol **Reset Filter**, lalu tekan **Refresh (`F5`)**. | Key pencarian di `localStorage` dikosongkan (`""`) dan seluruh data kembali tampil utuh. |

### 📸 Dokumentasi Tangkapan Layar (DevTools)

1. **Validasi Input Client-Side (Pesan Error Per Kolom & 0 Request POST)**
   > *(Sisipkan tangkapan layar form Lahan/Tanaman yang menampilkan pesan galat validasi dan tab Network kosong)*
   > `![Bukti Validasi Form](assets/img/bukti-validasi-form.png)`

2. **Inspeksi `Application -> Local Storage` (Persistensi State Setelah Refresh)**
   > *(Sisipkan tangkapan layar DevTools tab Application -> Local Storage yang menampilkan key `mytani_*`)*
   > `![Bukti Local Storage](assets/img/bukti-local-storage.png)`

3. **Inspeksi Tab `Network` (Single Request dengan Debounce 400ms)**
   > *(Sisipkan tangkapan layar DevTools tab Network Fetch/XHR yang menunjukkan efisiensi 1 request pencarian)*
   > `![Bukti Network Debounce](assets/img/bukti-network-debounce.png)`

---

## 🚀 Cara Menjalankan Proyek

1. Pastikan server **Backend Flask MyTani** sudah berjalan pada `http://127.0.0.1:5000` dengan konfigurasi `ALLOWED_ORIGINS=http://127.0.0.1:5500,http://localhost:5500`.
2. Buka folder `tugas-pertemuan-12/` menggunakan Visual Studio Code.
3. Jalankan `index.html` melalui ekstensi **Live Server** pada port **`5500`** (`http://127.0.0.1:5500/index.html`).
4. Login menggunakan akun terdaftar (`admin` atau `user`) untuk mengakses halaman Dashboard dan fitur pengelolaan data.

---

**Disusun oleh:** M N Jamal Thaariq (`1125102212` — Kelas `SP3`)  
**Program Studi:** S1 Teknik Informatika — STIKOM PGRI Banyuwangi (2026)