# Membandingkan Teks Sastra Menggunakan LCS

Tugas Besar Analisis Kompleksitas Algoritma, Telkom University.

## Topik

Program ini mengukur kemiripan dua teks sastra dari Project Gutenberg dengan **Longest Common Subsequence (LCS)**. Ada dua versi algoritma yang dibandingkan waktu eksekusinya:

- **Iteratif**: bottom-up dengan tabel, kompleksitas Θ(n·m)
- **Rekursif**: top-down dengan memoisasi, kompleksitas Θ(n) untuk best case dan Θ(n·m) untuk worst case

Kemiripan dihitung dengan `panjang LCS / panjang teks terpanjang × 100%`.

## Anggota (IF-49-10)

| Nama | NIM |
|---|---|
| Althaf Tristan M | 103012500094 |
| Rakha Rizqullah Siregar | 103012500029 |

## Struktur File

| File / Folder | Fungsi |
|---|---|
| `lcs.go` | Inti algoritma: `LCSNormal` (iteratif, pakai `tabel`), `LCSRekursi` (rekursif + memo `simpan`), `ResetSimpan`, dan `HitungKemiripan`. Fungsi `main()` juga ada di sini dan langsung menjalankan web. |
| `web.go` | Server web lokal: menyajikan halaman, menerima teks dari browser, menjalankan LCS, lalu mengukur waktunya. |
| `web/` | Tampilan website (`index.html`, `style.css`, `app.js`). |
| `data/` | Potongan teks buku Gutenberg (Alice, Dracula, Pride and Prejudice, dll.) dengan berbagai panjang. |


## Cara Menjalankan

> Program ini khusus Windows dan dijalankan menggunakan golang 

### Cara 1: Langsung jalankan `.exe`

Double-click `tubesaka.exe`. Browser akan terbuka otomatis ke `http://127.0.0.1:8080`.

### Cara 2: Dari source code (pastikan sudah donwload golang terbaru)

```bash
go run .
```

Kalau browser tidak terbuka otomatis, buka `http://127.0.0.1:8080` secara manual.
