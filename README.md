# Penyusun Jadwal Ngaja (Anti-Bentrok v1.0)

**Create by Yoyi Febra**

Aplikasi web publik **100% client-side**, tanpa login, dan *offline-ready* (PWA) untuk menyusun jadwal mengajar guru SD di Indonesia tanpa bentrok, dilengkapi **Auto-Generate 2 Lapis**, **Jam Pulang Bertingkat**, **Preset Kurikulum Merdeka**, **Validasi Kapasitas 2 Arah**, **Cetak A4/F4**, serta **Ekspor Excel (`.xlsx`)**.

## Fitur Utama

- **Wizard 4 Langkah yang Ringkas:**
  1. **Profil & Waktu:** Kop surat + unggah logo sekolah, sistem 5/6 hari, durasi JP fleksibel, slot tetap non-pelajaran (Upacara, Pembiasaan/Senam, Istirahat, Kokurikuler/P5), serta **Jam Pulang Bertingkat (Hari × Kelas)**.
  2. **Kelas, Mapel & Guru:** Rombel dinamis, Preset Kurikulum Merdeka (Fase A/B/C) yang bebas diedit, pengaturan **Blok JP berurutan** (mis. PJOK 3 JP), pemisahan **Guru Mapel Keliling** vs **Guru Kelas**, matriks **Ketersediaan Guru (Hard Constraint)** per hari penuh & jam spesifik, serta **Validasi Kapasitas Otomatis 2 Arah** (per Guru & per Kelas).
  3. **Papan Jadwal Anti-Bentrok:** Auto-Generate 2 Lapis (Lapis 1: MRV + *Backtracking* untuk Guru Keliling; Lapis 2: *Auto-Fill* Guru Kelas merata sepanjang minggu), *Smart Suggestion* untuk sel kosong, *Lock Cell*, *Drag-and-Drop / Click-Swap*, *Highlight Guru* + arsir hari libur, dan Undo/Redo 30 langkah.
  4. **Pratinjau & Cetak:** 3 mode tampilan (*Master Grid*, *Per Kelas*, *Per Guru*), toggle ukuran kertas **A4 / F4 (Folio)** dengan `@media print` presisi, ekspor **Excel multi-sheet ber-styling (`.xlsx`)**, dan **Backup/Impor Proyek (`.json`)**.
- **Onboarding Cepat:** Tersedia tombol **"Muat Data Contoh (Demo 6 Kelas SD)"** untuk langsung mencoba seluruh fitur.
- **100% Client-Side & Privasi Aman:** Seluruh data tersimpan otomatis di `LocalStorage` browser pengguna.

## Menjalankan Secara Lokal

```bash
npm install
npm run dev
```

## Build Produksi & Deploy ke GitHub Pages

```bash
npm run build
```

Repositori ini sudah dilengkapi GitHub Actions workflow (`.github/workflows/deploy.yml`). Setelah di-push ke branch `main`:
1. Buka **Settings → Pages** di repositori GitHub.
2. Pada **Build and deployment → Source**, pilih **GitHub Actions**.
3. Setiap kali ada push ke `main`, aplikasi otomatis ter-build dan online di GitHub Pages.
