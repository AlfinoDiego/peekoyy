# Markas Gua

Website pribadi neo-brutalism (React + Vite), siap deploy ke Vercel.

## Deploy (sekali aja)

1. Bikin repo baru di GitHub, upload **semua isi folder ini** (tanpa `node_modules`).
2. Di vercel.com: **Add New > Project**, pilih repo itu, klik **Deploy** (setting biarin default, framework: Vite).
3. Di project Vercel: **Storage > Create Storage > Blob**, pilih akses **Public**, sambungkan ke project ini.
4. **Settings > Environment Variables**: tambah `ADMIN_PASSWORD` (password panjang, jangan `123456`).
5. **Deployments > Redeploy** supaya setting baru kebaca.

## Panel admin

- Buka `https://nama-web-lu.vercel.app/#admin`, atau tap foto profil (pojok kiri atas) 5x.
- Masukin password, edit, lalu **Simpan**. Pengunjung lihat perubahan dalam 1-2 menit.

Yang tersembunyi cuma tombolnya. Yang ngejaga web lu itu password, jadi jangan dibagi.

## Jalanin di komputer

    npm install
    npm run dev        # tampilan saja
    npx vercel dev     # lengkap dengan panel admin (perlu `vercel link` dan `vercel env pull`)

## Catatan

- Foto yang dihapus dari web masih ada di Blob store. Hapus manual di tab Storage kalau mau hemat kuota.
- Paket gratis Vercel punya batas kuota dan ditujukan untuk pemakaian non-komersial. Cek aturannya karena web ini ada link sawer.

## Premium Access dan VIP Leaderboard

- Pengunjung melihat daftar pembeli Premium Access, VIP Leaderboard, dan waktu Last updated.
- Admin mengelola daftar tersebut dari panel admin pada bagian **Premium Access buyers** dan **VIP Leaderboard**.
- Isi kolom Day (Day 1, Day 2, Day 3, dst.) dan nama tampilan pembeli sendiri.
- Username TikTok disimpan pada data admin dan tidak disertakan dalam respons API publik.
- Urutan VIP mengikuti urutan data di panel admin; gunakan tombol naik/turun untuk mengatur ranking.


## Konfirmasi pembayaran Saweria

- Pembeli membuka tombol **Konfirmasi bayar**.
- Isi nama, username TikTok (opsional), produk, nominal, referensi transaksi (opsional), lalu upload screenshot bukti.
- Sistem membuat kode pesanan `MG-XXXXXXXX`. Pembeli menyimpan kode untuk cek status.
- Admin membuka Panel Admin > **Konfirmasi pembayaran**, melihat screenshot, lalu mengisi link download dan menekan **Approve & deliver** atau **Tolak**.
- Setelah disetujui, pembeli memasukkan kode di halaman konfirmasi untuk melihat tombol download. Admin juga bisa menyalin pesan siap kirim dan mengirimnya manual lewat TikTok DM.
- Pembayaran tidak diverifikasi otomatis ke Saweria. Admin tetap wajib mencocokkan bukti dengan riwayat transaksi Saweria.
- Pembatasan pengajuan: satu IP/jaringan dan satu identitas browser/perangkat hanya dapat mengirim satu konfirmasi. Identitas disimpan dalam bentuk hash di private Blob; tidak ditampilkan ke admin. Karena situs ini belum memiliki sistem akun/login pembeli, batas “akun” saat ini diwakili identitas browser/perangkat, bukan akun terverifikasi. Pengguna satu Wi-Fi yang sama juga berbagi IP dan dapat ikut terkena batas.
- Approval hanya dapat dilakukan dari status Pending dan tidak dapat diulang. Pesanan selesai masuk tab Selesai, lalu dapat dipindahkan ke Arsip.
- Catatan teknis: penyimpanan pesanan saat ini memakai satu file JSON di Vercel Blob. Untuk lonjakan request yang benar-benar bersamaan, jaminan anti-duplikasi paling kuat memerlukan database dengan unique constraint/transaction (misalnya tabel Supabase khusus pembayaran).

### Storage bukti pembayaran (WAJIB)

Bukti transfer dapat berisi data pribadi. Buat **Blob store TERPISAH dengan akses Private** di Vercel (Project > Storage > Create Storage > Blob > Private). Hubungkan ke project dan tambahkan token store itu sebagai Environment Variable `PAYMENT_BLOB_READ_WRITE_TOKEN` untuk Production (serta Preview jika dipakai). Jangan gunakan public Blob store untuk bukti pembayaran. Setelah menambahkan env, redeploy project.

Store Blob publik lama tetap dipakai untuk `content.json` dan foto situs. Private Blob baru hanya untuk bukti pembayaran dan data pesanan. SDK `@vercel/blob` yang dipakai harus mendukung private storage (versi 2.3 atau lebih baru).

## Panduan bermain

- Isi kolom **How to Play · satu langkah per baris** di setiap data game pada Panel Admin.
- Pengunjung membuka tombol **How to Play** pada kartu game.
- Pisahkan langkah dengan baris baru agar tampil sebagai nomor langkah.
