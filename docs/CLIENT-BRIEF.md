# Jawaban kebutuhan Nimble — 28 Nov 2026

Dokumen ini menjawab pertanyaan Stanley dan memetakan kebutuhannya ke apa yang
sudah jadi, apa yang masih perlu dibangun, dan apa yang masih perlu keputusan
dari Nimble.

Angka biaya di sini diambil dari halaman harga resmi masing-masing layanan pada
tanggal di atas. Yang belum terkonfirmasi ditandai jelas — tidak ditebak.

---

## 1. Dua temuan yang mengubah rencana

Keduanya ditemukan saat mengecek harga, dan keduanya menambah biaya tetap. Lebih
baik ketahuan sekarang daripada setelah tanda tangan.

**Shopify Payments tidak tersedia di Indonesia.** Shopify hanya mengaktifkannya
di 41 negara, dan Indonesia tidak termasuk. Artinya Nimble wajib memakai payment
gateway pihak ketiga (Xendit), dan Shopify menarik potongan tambahan di atas
potongan Xendit sendiri:

| Paket Shopify | Harga (bayar tahunan) | Potongan gateway pihak ketiga |
| ------------- | --------------------- | ----------------------------- |
| Basic         | Rp389.000/bln         | 2% per transaksi              |
| Grow          | Rp1.050.000/bln       | 1% per transaksi              |
| Advanced      | Rp6.390.000/bln       | 0,6% per transaksi            |

Ini bukan biaya Xendit. Ini biaya Shopify *karena* memakai Xendit. Potongan
Xendit berjalan terpisah di atasnya.

Titik impas Basic ke Grow: selisih langganan Rp661.000/bln dibagi penghematan
1% = **Rp66,1 juta omzet per bulan**. Di bawah itu Basic lebih murah; di atas
itu Grow mulai menguntungkan. Angka ini perlu dicek ulang terhadap omzet Nimble
sekarang sebelum memilih paket.

**Vercel paket gratis tidak boleh dipakai komersial.** Syarat layanannya, pasal
4: *"You shall only use the Services under a Hobby plan for your personal or
non-commercial use."* Toko yang menjual tidak memenuhi syarat itu, jadi hosting
masuk sebagai biaya tetap, bukan nol.

---

## 2. Jawaban langsung atas empat pertanyaan

### 2.1 Ganti foto, pasang promo, naikkan artikel — sendiri atau lewat developer?

**Foto produk, harga, dan stok: sendiri, tanpa developer.** Itu semua dibaca
langsung dari Shopify (atau Desty). Ganti foto produk di admin, web ikut
berubah.

**Banner promo, strip pengumuman, dan artikel hasil photoshoot: sendiri juga.
Sudah dibangun, 29 Nov 2026.**

Semuanya memakai **Shopify metaobject**. Nimble mengisinya di admin Shopify yang
sama dengan tempat mengurus produk — tidak ada login kedua, tidak ada biaya
layanan tambahan, tidak perlu developer untuk satu banner.

Tiga jenis yang sudah jalan:

| Jenis         | Isinya                                            |
| ------------- | ------------------------------------------------- |
| `announcement` | Strip satu baris di paling atas halaman           |
| `banner`       | Blok kampanye di beranda, dengan foto dan tombol  |
| `editorial`    | Jurnal — lookbook dan artikel                     |

Definisi field-nya lengkap di `docs/CONTENT.md`. Itu yang dipakai saat membuat
metaobject-nya di admin.

**Promo berjadwal sudah termasuk.** Setiap jenis punya `starts_at` dan
`ends_at`. Promo payday, Black Friday, atau tanggal kembar hidup dan mati
sendiri — tidak ada yang perlu begadang menekan tombol, dan tidak ada sale yang
masih terpampang hari Senin padahal selesai Minggu malam.

Dua bahasa dipakai lewat aplikasi **Translate & Adapt** milik Shopify sendiri,
bukan dengan membuat dua entri per banner.

Alternatifnya CMS terpisah (Sanity, Contentful). Lebih fleksibel untuk artikel
panjang, tapi menambah satu langganan dan satu login lagi. Saran: jangan dulu,
kecuali Nimble memang mau rutin menerbitkan artikel.

### 2.2 Tambah SKU — sendiri atau lewat developer?

**Sendiri.** Tapi ada satu keputusan yang harus diambil dulu, dan ini belum
terjawab: **master datanya di Desty atau di Shopify?**

Desty sudah tersambung ke Shopee dan Tokopedia. Kalau Desty jadi master, SKU
baru dibuat di Desty dan mengalir ke mana-mana termasuk web. Kalau Shopify jadi
master, arahnya kebalik. Yang tidak boleh terjadi: dua-duanya merasa master,
karena saat itulah stok mulai berbeda antar kanal dan ada pembeli yang membayar
barang kosong.

Keputusan ini juga menentukan satu hal lain: Desty menulis ulang judul produk
untuk SEO marketplace. Web ini sengaja **tidak** mengambil arti apa pun dari
judul — kategori dan ukuran dibaca dari tag dan SKU — justru supaya aman saat
Desty menimpa judulnya. Jadi siapa pun yang menambah SKU harus mengisi tag
dengan benar. Aturannya ada di `docs/TAXONOMY.md`.

### 2.3 Biaya tetap per bulan dan per tahun

Kurs dan harga per 28 Nov 2026. Asumsi: Shopify Basic dengan pembayaran tahunan,
Biteship paket gratis, hosting Vercel Pro satu seat.

| Pos                        | Per bulan         | Per tahun     | Catatan                                    |
| -------------------------- | ----------------- | ------------- | ------------------------------------------ |
| Shopify Basic              | Rp389.000         | Rp4.668.000   | Harga bayar tahunan; bulanan Rp445.000     |
| Hosting Vercel Pro         | USD 20            | USD 240       | Wajib, paket gratis dilarang untuk komersial |
| Biteship Starter           | Rp0               | Rp0           | Batas 100 pengiriman/bulan                 |
| Biteship Grow              | Rp149.000         | Rp1.788.000   | Kalau tembus 100 pengiriman/bulan          |
| Domain .com                | —                 | ±Rp200.000    | Perkiraan kasar, belum dicek               |
| **Subtotal tetap**         | **±Rp715.000**    | **±Rp8,6 jt** | Pakai Biteship gratis, kurs USD ±Rp16.300  |

Biaya yang ikut omzet, bukan tetap:

| Pos                          | Besaran        | Catatan                                        |
| ---------------------------- | -------------- | ---------------------------------------------- |
| Potongan Shopify (gateway)   | 2% per order   | Karena Shopify Payments tidak ada di Indonesia |
| Potongan Xendit              | **belum pasti**| Halaman harga Xendit menolak diakses otomatis — perlu dicek manual atau tanya sales |
| Ongkir JNE                   | sesuai tarif   | Dibayar pembeli, lewat saja                    |

**WhatsApp: Rp0.** Tombol WhatsApp biasa (`wa.me`) gratis dan tidak perlu API.
Biaya baru muncul kalau Nimble mau notifikasi otomatis (misal "pesanan dikirim")
lewat WhatsApp Business API, dan itu ditagih per percakapan. Saran: mulai dari
tombol gratis dulu. Status pesanan sudah bisa dicek di web tanpa WhatsApp.

**JNE: Rp0 biaya platform.** Lewat Biteship, tidak perlu kontrak langsung dengan
JNE untuk cek ongkir dan cetak resi. Yang belum jelas dari dokumentasi Biteship:
apakah untuk tarif diskon korporat dan penjemputan rutin tetap perlu akun JNE
sendiri. Perlu ditanyakan ke Biteship.

### 2.4 Rincian biaya dan invoice

Tabel di 2.3 adalah rinciannya. Invoice jasa pengembangan terpisah dari biaya
layanan di atas dan dikirim menyusul.

Satu catatan yang perlu disepakati di awal: **akun Shopify, domain, Vercel, dan
Xendit sebaiknya atas nama Nimble, bukan atas nama developer.** Pembayaran bisa
ditalangi dulu lalu ditagihkan, tapi kepemilikan akun ada di Nimble. Kalau suatu
saat berpisah jalan, Nimble tidak kehilangan tokonya.

---

## 3. Kebutuhan web, satu per satu

### Sudah jadi

| Kebutuhan                        | Status                                                      |
| -------------------------------- | ----------------------------------------------------------- |
| List barang per model            | Ada, dengan opsi warna dan ukuran                            |
| Status pesanan                   | Ada, halaman `/track`                                        |
| Lacak pengiriman                 | Ada, lewat Biteship — JNE termasuk, tidak perlu kontrak JNE  |
| Opsi pengiriman JNE              | Ada; kurir lain tinggal dinyalakan, tidak perlu ganti kode   |
| Checkout dan pembayaran          | Lewat Shopify, siap untuk Xendit                             |

### Belum, dan perlu dibangun

| Kebutuhan                 | Catatan                                                                 |
| ------------------------- | ----------------------------------------------------------------------- |
| Kategori cowo/cewe/unisex | Facet gender sudah ada di data; navigasinya yang belum                   |
| Top / bottom              | Pengelompokan baru di atas kategori yang sudah ada                       |
| New collection            | Dihitung otomatis dari tanggal terbit, tidak perlu diurus manual         |
| Sale                      | Dihitung otomatis dari harga coret, tidak perlu diurus manual            |
| **Back in stock**         | **Perlu keputusan — lihat di bawah**                                     |
| Accessories               | Kategori sudah ada di taksonomi, tinggal dipasang di navigasi            |
| Lokasi                    | Perlu alamat asli dari Nimble                                            |
| Kontak                    | Perlu email dan nomor WA asli dari Nimble                                |
| Syarat & Ketentuan        | Perlu isi dari Nimble — ini dokumen hukum, tidak boleh dikarang          |
| Login / daftar akun       | **Sudah dibangun**, tinggal dinyalakan saat toko aktif — lihat di bawah  |
| Pengatur promo            | **Sudah jadi**, lihat 2.1 dan `docs/CONTENT.md`                          |
| Sistem poin               | **Sudah dibangun**, tapi butuh satu keputusan — lihat di bawah           |

**Soal "back in stock".** Tiga kategori lain dihitung sendiri oleh sistem, tapi
yang ini tidak bisa — sistem perlu tahu barang itu *pernah* kosong lalu terisi
lagi, dan itu riwayat, bukan keadaan sekarang. Dua pilihan:

1. **Nimble menandai manual** dengan tag saat restock. Gratis, langsung jalan,
   tapi harus ingat melepas tagnya.
2. **Sistem mencatat riwayat stok sendiri.** Otomatis penuh, tapi perlu
   penyimpanan data dan pekerjaan tambahan.

Saran: mulai dari nomor 1. Kalau ternyata sering lupa, baru naikkan ke nomor 2.

### Soal akun pelanggan

Shopify sudah menghentikan akun pelanggan model lama — yang pakai email dan
password di halaman toko sendiri. Penggantinya login tanpa password: pelanggan
memasukkan email, Shopify mengirim kode sekali pakai. Halaman login-nya milik
Shopify, jadi **web ini tidak pernah memegang password siapa pun.** Itu posisi
keamanan yang lebih baik, dan sekarang juga satu-satunya pilihan.

Yang sudah jadi: halaman akun, riwayat pesanan dengan status bayar dan status
kirim terpisah, daftar alamat, dan halaman poin. Yang masih ditunggu: toko
Shopify aktif, supaya ada tempat login-nya. Sementara ini ada mode demo supaya
alurnya bisa dilihat dan dinilai sekarang.

### Soal sistem poin — satu keputusan yang belum diambil

Mesin poinnya sudah jadi dan teruji: perolehan, penukaran, kedaluwarsa 12 bulan,
riwayat per transaksi, dan pemotongan langsung di keranjang. Angka programnya
masih rancangan dan ditandai begitu di layar.

**Yang perlu diputuskan: siapa yang menyimpan saldo poin.** Shopify tidak punya
konsep poin sama sekali — dia tahu pesanan dan tahu ada kode diskon dipakai,
tapi tidak tahu kode itu dibeli dengan 500 poin. Dua pilihan:

1. **Database sendiri** (Postgres atau Redis, sekitar Rp0–150rb/bulan). Satu
   tabel riwayat poin. Kode aplikasinya sudah disiapkan untuk ini — tinggal
   diisi.
2. **Aplikasi loyalty dari Shopify App Store** (Smile.io, LoyaltyLion). Lebih
   cepat jalan, tapi ada biaya bulanan dan tetap perlu disambungkan karena web
   ini headless.

Sampai salah satu dipilih, saldo di layar dihitung dari riwayat pesanan saja —
artinya **terlalu besar**, karena poin yang pernah ditukar tidak ikut dikurangi.
Keterangan itu ditampilkan di halaman poin, bukan disembunyikan. Rinciannya di
`docs/LOYALTY.md`.

Satu hal lagi yang perlu masuk Syarat & Ketentuan sebelum program ini hidup:
**apa yang terjadi pada poin kalau pesanan direfund.** Channel pembayaran
Indonesia di Xendit sebagian besar tidak mendukung refund otomatis, jadi
penarikan poinnya kemungkinan manual.

### Yang diminta tapi sebaiknya ditunda: currency picker

Permintaan ini muncul dari referensi meimeimatcha.com. Setelah dicek: **pemilih
di situs itu tidak benar-benar mengganti mata uang.** Daftarnya memang berisi
sekitar 100 negara, tapi semuanya menampilkan IDR. Jadi itu pemilih negara untuk
ongkir, bukan pemilih mata uang. Situs referensi satunya, mantaforliberta.com,
tidak punya pemilih sama sekali.

Multi-currency asli butuh Shopify Markets, dan karena pembayaran tetap lewat
gateway Indonesia, uangnya tetap masuk sebagai IDR. Yang didapat cuma tampilan
harga. Saran: tunda sampai memang ada pembeli luar negeri.

---

## 4. Yang dibutuhkan dari Nimble untuk lanjut

Tanpa ini pekerjaannya berhenti atau terpaksa diisi karangan:

1. **Alamat lokasi** yang mau ditampilkan di web.
2. **Email dan nomor WhatsApp** customer service.
3. **Isi Syarat & Ketentuan**, terutama aturan retur dan komplain. Ini perlu
   kalimat dari Nimble sendiri — kebijakan retur yang dikarang akan mengikat
   secara hukum saat ada sengketa.
4. **Keputusan master data**: Desty atau Shopify. Lihat 2.2.
5. **Keputusan cara "back in stock"**: tag manual atau otomatis.
6. **Potongan Xendit** — minta rate card resmi dari sales Xendit, karena halaman
   harganya tidak bisa diakses otomatis.
7. **Target omzet per bulan**, untuk menentukan Basic atau Grow.
8. **Konfirmasi kepemilikan akun** seperti di 2.4.
9. **Persetujuan aturan poin**: 1 poin per Rp1.000 dan 100 poin = Rp10.000
   berarti program ini mengembalikan **10% dari belanja**. Itu tinggi untuk
   apparel. Kalau terlalu mahal, menurunkannya ke 2% cuma ganti satu angka.
10. **Keputusan penyimpan saldo poin**: database sendiri atau aplikasi loyalty.
11. **Aturan poin saat refund**, untuk masuk ke Syarat & Ketentuan.

---

## Sumber

Harga dan ketentuan dibaca langsung dari halaman resmi pada 28 Nov 2026:

- Shopify, harga Indonesia — https://www.shopify.com/id/pricing
- Shopify Payments, negara yang didukung — https://help.shopify.com/en/manual/payments/shopify-payments/supported-countries
- Vercel, harga — https://vercel.com/pricing
- Vercel, syarat layanan pasal 4 — https://vercel.com/legal/terms
- Biteship, harga — https://biteship.com/en/pricing
- Biteship, JNE — https://biteship.com/en/shipping-rates/jne
