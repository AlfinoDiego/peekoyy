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
