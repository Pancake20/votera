# Votera

Platform voting event online dengan dukungan berbayar, paket vote, virtual gift, dan papan skor real-time. Antarmuka publik memakai Bahasa Indonesia dan terinspirasi alur voting di juarain.com.

## Fitur utama

- **Publik**: beranda dengan banner + carousel kutipan penyemangat, tab event berlangsung/selesai, detail event, kartu kandidat dengan frame foto, papan skor live (SSE + polling fallback), vote/gift via QRIS/e-wallet sandbox, pesan penyemangat dengan sensor kata kasar.
- **Admin** (JWT, `/api/admin/*`): login, ringkasan pendapatan kotor & bagi hasil, laporan per event, kalkulator bagi hasil, manajemen event/penyelenggara/kandidat/frame/gift/konten, riwayat transaksi + ekspor CSV, ganti kata sandi.
- **Aturan pembayaran**: Rp 5.000/vote, paket 1/10/100/500/1.000, maksimal 1.000 vote per transaksi; gift Rp 5.000 (+1), Rp 10.000 (+2), Rp 15.000 (+3), Rp 25.000 (+5). Jumlah dan nominal dihitung ulang di server.
- **Idempotensi**: dukungan hanya diproses sekali saat transisi `pending → paid`, baik lewat tombol sandbox maupun webhook.

## Menjalankan

Butuh Node.js 20+ (direkomendasikan 22+).

```bash
npm install
npm run dev
```

- Web: http://localhost:5200
- API: http://localhost:4100 (`/api/health` untuk pengecekan)
- Login admin: `admin` / `votera123`

Port 4100 dan 5200 dipilih agar tidak bentrok dengan layanan lain yang mungkin memakai 4000/5173. Ubah lewat `PORT` dan `FRONTEND_URL` di `.env` bila perlu.

Tanpa `.env`, aplikasi berjalan dalam **mode demo JSON** dan data tersimpan di `server/data/votera.json`. Untuk mengembalikan data contoh:

```bash
npm run seed -- --reset
```

### Mode MySQL

Salin `.env.example` menjadi `.env`, isi `DATABASE_URL`, lalu jalankan ulang. Skema dibuat otomatis saat API start dan data contoh diisi bila tabel masih kosong.

```env
DATABASE_URL=mysql://root:password@localhost:3306/votera
JWT_SECRET=ganti-dengan-rahasia-panjang-di-production
PAYMENT_WEBHOOK_SECRET=sandbox-secret
```

## Build produksi

```bash
npm run build
npm start
```

`npm start` menyajikan `dist/` dan API dari satu proses Express pada `PORT`.

## Deploy mockup statis (tanpa server)

Demo live: **https://pancake20.github.io/votera/**

Build statis menyertakan snapshot data demo di `src/mock/data.js`. Semua `/api/*` dijawab di browser, sehingga voting, gift sandbox, komentar, dan panel admin bisa dicoba tanpa backend. Perubahan hanya tersimpan di memori tab dan kembali ke data awal setelah refresh.

```bash
npm run build:static
```

Hasil ada di `dist/`.

- **Vercel**: import repo, framework *Vite*, build command `npm run build:static`, output `dist`. `vercel.json` sudah menangani rute SPA.
- **GitHub Pages**: gunakan `.github/workflows/deploy-pages.yml` (build otomatis saat push ke `main`). Aktifkan **Settings → Pages → Source: GitHub Actions**. Workflow otomatis memakai `/<nama-repo>/` sebagai base path.
- **Hosting statis lain**: unggah isi `dist/`. Jika site berada di subfolder, build dengan `VITE_STATIC_MOCK=true VITE_BASE_PATH=/<subfolder>/ npm run build`.

`index.html` dan `404.html` menangani rute bersih seperti `/event/<slug>` saat di-refresh. Jangan memasukkan `.env`, kunci Midtrans, atau kredensial asli ke repo.

## Endpoint ringkas

| Method | Path | Keterangan |
| --- | --- | --- |
| GET | `/api/health` | Status API dan mode penyimpanan |
| GET | `/api/events?status=ongoing\|completed\|all` | Daftar event |
| GET | `/api/events/:id` | Detail event + kandidat + tier gift |
| GET | `/api/events/:id/leaderboard` | Papan skor |
| GET | `/api/candidates/:id` | Profil kandidat + komentar |
| GET | `/api/content` | Banner & quote aktif |
| POST | `/api/transactions` | Buat pesanan (hitung nominal di server) |
| GET | `/api/transactions/:orderId` | Cek status pesanan |
| POST | `/api/payments/sandbox/confirm` | Simulasi pembayaran berhasil |
| POST | `/api/payments/webhook` | Webhook gateway (idempoten, HMAC opsional) |
| GET | `/api/stream?eventId=` | SSE pembaruan papan skor |
| POST | `/api/admin/login` | Login admin → JWT |
| GET | `/api/admin/overview` | Ringkasan pendapatan & laporan |
| GET/POST/PUT/DELETE | `/api/admin/events`, `/candidates`, `/gift-tiers`, `/content` | Manajemen data |
| GET | `/api/admin/transactions?format=csv` | Ekspor laporan |

Semua endpoint `/api/admin/*` kecuali `/api/admin/login` memerlukan header `Authorization: Bearer <token>`.

## Catatan keamanan

- Ganti `JWT_SECRET`, `ADMIN_PASSWORD`, dan `PAYMENT_WEBHOOK_SECRET` di produksi.
- Mode pembayaran saat ini adalah **sandbox**: tidak ada uang sungguhan yang diproses. Integrasikan gateway nyata dengan mengganti `POST /api/payments/sandbox/confirm` dan meneruskan webhook terverifikasi ke `settlePayment()`.
- Unggah gambar dibatasi 5 MB dan hanya menerima PNG/JPG/WEBP/SVG.
