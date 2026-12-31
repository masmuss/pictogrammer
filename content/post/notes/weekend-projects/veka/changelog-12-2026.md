---
title: "Veka Update: Redesign Editorial, Pele Diagrams, RSS per Tag & Rilis v1.7.0 - Weekend Projects"
description: Catatan pembaruan Veka dari v1.2.0 ke v1.7.0. Redesign editorial, pencarian dengan filter, preview wiki-link, backlink kontekstual, diagram Mermaid statis interaktif, RSS per tag, dan quality gates lengkap.
date: 31 December 2026
tags: ["tech", "astro", "devlog", "digital-garden"]
---

**tl;dr**

- Desain editorial baru menata ulang grid tiga kolom, kartu hairline, colophon, dan metadata mono. Palet hangat, Spectral, Geist, serta Geist Mono tetap dipakai.
- Frontmatter sekarang mendukung `draft`, `aliases`, `slug`, `redirectFrom`, urutan manual lewat `order` dan `_nav.json`, related notes, halaman kategori, pager, heading anchor, serta halaman `/changelog/`.
- Veka merender diagram Mermaid menjadi SVG statis lewat Pele, lengkap dengan zoom, toggle source, dan dialog layar besar. Ada juga heading anchor, footnote, ikon link eksternal, lazy image, dan callout varian.
- Pagefind sekarang punya filter kategori/tag, recent searches, shortcut `?`, dan perbaikan rebind dialog `Cmd+K` setelah navigasi. Ditambah halaman `/all/` dengan sorting/filter, RSS per tag, sitemap, `llms.txt`, dan endpoint Markdown mentah.
- Hover atau fokus pada wiki link menampilkan preview judul, deskripsi, dan growth stage. Backlink menampilkan konteks kalimat, dan related notes dihitung dari tag serta tautan dua arah.
- Tooling pindah ke Bun, Oxlint, hk, CI dengan budget, Playwright smoke + axe, Lighthouse CI, tes skala 500-1000 catatan, dan validasi link yang lebih ketat.
- Veka naik dari `v1.2.0` ke `v1.7.0` lewat 60+ commit dalam beberapa hari.

---

Di [postingan sebelumnya](/blog/notes/weekend-projects/veka), aku cerita tentang Veka yang lahir sebagai digital garden minimalis di atas Astro. Saat itu Veka baru saja rilis `v1.0.0`, punya navigasi otomatis, wiki-link ala Obsidian, Pagefind, dan skor Lighthouse 100%.

Di antara changelog Juli dan Desember, ada `v1.1.0` yang menambah komponen SEO terstruktur dan JSON-LD, lalu `v1.2.0` yang menambahkan `@astrojs/sitemap`.

Beberapa bulan kemudian, Veka masih kupakai. Akhir Desember ini aku mengerjakan beberapa pull request yang mengubah banyak bagian Veka. Hasilnya, Veka sekarang ada di `v1.7.0` dengan tampilan baru, frontmatter tambahan, dan pengujian yang ketat.

Kalau mau langsung lihat semua perubahannya, cek repositorinya di sini:

::github{repo="masmuss/veka" label="Lihat Veka di GitHub"}

## Wajah Baru: Sistem Editorial Minimalis

Desain Veka sekarang memakai sistem editorial minimalis yang konsisten: ruang baca yang sempit dan nyaman, garis tipis sebagai pemisah, kartu datar tanpa bayangan tebal, dan colophon di sidebar.

Spectral, Geist, dan Geist Mono tetap jadi fondasi tipografi dari rilis sebelumnya. Sekarang ketiganya dipakai lewat skala editorial, token tracking, dan preload font yang eksplisit. Palet hangat untuk light dan dark mode, yang di changelog Juli disebut Ink & Umber, juga dipertahankan dengan aturan kontras yang sama di seluruh komponen.

Di desktop, Veka memakai grid tiga kolom: indeks wiki di kiri, kolom bacaan di tengah, dan daftar isi di kanan. Sidebar kiri punya filter untuk mencari catatan berdasarkan judul. TOC kanan tetap menyorot heading yang sedang dibaca, dan setiap heading sekarang punya anchor yang bisa ditautkan. Di mobile, navigasi pindah ke drawer yang aksesibel dan TOC berubah jadi panel `+`/`−` yang ringkas di kanan bawah.

Halaman catatan mendapat header baru dengan deskripsi sebagai lede, growth stage, tanggal update, dan estimasi waktu baca. Breadcrumb tetap ada di atas header. Baris aksi sekarang mencakup Copy raw, View source, Download `.md`, Edit di GitHub, dan History file.

## Menulis: Draft, Alias, dan Urutan Manual

Skema frontmatter Veka sekarang punya beberapa field tambahan. Beberapa di antaranya:

```yaml
draft: false
aliases: ["alt-name"]
slug: "custom/url-path"
redirectFrom: ["old-path"]
order: 10
```

- `draft: true` menyembunyikan catatan dari build produksi, navigasi, tag, backlink, RSS, `llms.txt`, dan search. Di `bun run dev` catatan tetap terlihat supaya bisa dipreview.
- `aliases` menambahkan nama alternatif untuk target `[[wiki link]]`. Ini hanya untuk link, bukan redirect URL.
- `slug` mengubah URL publik di bawah `/wiki/` tanpa mengubah identitas catatan di wiki link.
- `redirectFrom` membuat halaman redirect statis `noindex` untuk path lama dan mengeluarkannya dari sitemap.
- `order` dan file `_nav.json` mengatur urutan catatan serta kategori secara manual, termasuk untuk kategori bertingkat. Urutan yang sama dipakai di sidebar, pager, dan halaman kategori.

Selain itu, setiap folder sekarang otomatis punya halaman indeks kategori. Breadcrumb yang sudah ada tetap membantu orientasi, ditambah pager untuk pindah ke catatan sebelumnya atau berikutnya. Halaman `/changelog/` menampilkan timeline catatan berdasarkan `updatedAt`.

## Wiki Link yang Bisa Dilihat Sebelum Diklik

Saat hover atau fokus pada wiki link seperti `[[authentication-flow]]`, Veka menampilkan preview kecil berisi judul, deskripsi, dan growth stage catatan tujuan. Tekan `Escape` untuk menutupnya.

Setiap backlink sekarang menampilkan konteks kalimat di sekitar tautan, jadi kita tahu kenapa sebuah catatan menunjuk ke catatan lain tanpa harus membuka source-nya. Related notes di bawah artikel dihitung dari tag bersama (bobot 2) dan wiki link dua arah (bobot 4), lalu diurutkan berdasarkan skor dan kebaruan, maksimal tiga catatan.

Untuk menjaga kebersihan tautan, `bun run check:links` sekarang melaporkan:

- link rusak dan basename yang ambigu
- heading anchor yang tidak ditemukan
- link ke catatan draft
- konflik alias dan duplikat slug/title
- tanggal yang terbalik antara `createdAt` dan `updatedAt`
- path kategori yang tidak dikenal di `_nav.json`

## Markdown: Diagram Pele dan Ekstensi Konten

Veka merender blok ` ```mermaid ` menjadi SVG statis saat build lewat [Pele](https://pele.run/), jadi tidak ada JavaScript diagram di client.

```mermaid
graph LR
    A[Catatan .md/.mdx] --> B[Remark dan Rehype]
    B --> C[SVG statis dari Pele]
    C --> D[Kontrol zoom dan source]
```

Di atas SVG itu, Veka menambahkan kontrol interaktif: zoom 50-300%, toggle source Mermaid, serta dialog layar besar dengan kontrol zoom sendiri. Diagram dasar tetap bisa dibaca tanpa JavaScript.

Peningkatan lain di pipeline konten:

- Heading anchor yang muncul saat hover atau fokus.
- Tombol copy pada blok kode dengan status `Copied`.
- Tampilan footnote baru, ikon panah untuk link eksternal, dan lazy loading gambar.
- Task list dengan label aksesibel.
- Varian callout untuk note, tip, important, warning, dan caution.
- Halaman `/raw/<note>.md` untuk menyajikan source Markdown sebagai `text/plain`.

Ekstensi Markdown yang sudah ada sebelumnya, seperti highlight `==teks==`, superscript `X^2^`, subscript `H,,2,,O`, definition list, dan math KaTeX, tetap berjalan. KaTeX sekarang memakai style lokal.

Semua fitur ini bisa dicoba di contoh `markdown-kitchen-sink.mdx` yang ikut disertakan di repositori.

## Pencarian dan Discovery

Dialog pencarian Pagefind mendukung filter kategori dan tag, menyimpan lima query terakhir di `localStorage`, memberi bobot lebih besar pada kecocokan judul, dan punya dialog referensi shortcut yang dibuka dengan tombol `?`.

Ada satu bug yang sempat mengganggu: setelah navigasi client-side pakai View Transition, listener `Cmd+K` kadang hilang. Bug ini sudah pernah diperbaiki di `v1.0.0`, lalu muncul lagi setelah search dirombak. Sekarang Veka memasang ulang listener dialog di event `astro:after-swap` dan menambah regression test Playwright, jadi search tetap bisa dibuka lewat klik maupun shortcut setelah pindah halaman.

Halaman `/all/` baru menampilkan seluruh catatan dengan sorting berdasarkan judul, waktu update, atau growth stage, plus filter kategori dan tag. Tanpa JavaScript, halaman ini tetap bisa dibaca dalam urutan judul.

Dari sisi discovery, Veka sekarang punya:

- RSS utama dan RSS terpisah untuk setiap tag.
- Sitemap yang menyaring halaman redirect.
- `llms.txt` untuk indeks yang mudah dibaca agen AI.
- Halaman `/changelog/`.
- Halaman 404 minimal dengan aksi ke home, search, dan tag.
- Konfigurasi Cloudflare Pages di `wrangler.jsonc` beserta script deploy.

RSS dan backlink sempat masuk daftar rencana di changelog Juli. Sekarang RSS utama dan per-tag sudah ada, begitu juga backlink kontekstual. Webmention dan graph view masih belum dikerjakan.

## Kualitas: Budget CI dan Tes Browser

Tooling dan quality gates ikut dirombak. Veka sekarang memakai **Bun 1.5+** dan **Node.js 26.13+**, dengan `bun.lock` sebagai satu-satunya lockfile.

- Oxlint type-aware dan Prettier menjaga lint dan format.
- hk menjalankan format/lint di pre-commit, Commitlint di commit-msg, dan `bun run validate` di pre-push.
- Setiap job dan perintah validasi punya batas waktu di `scripts/budgets.mjs`. Kalau melewati budget, CI gagal.
- Playwright smoke test mencakup search, filter, sorting, sidebar filter, theme toggle, copy code, drawer mobile, TOC, dan wiki-link preview.
- axe memeriksa halaman home, note, kategori, changelog, tags, 404, dan note dark mode dengan target WCAG 2.1 AA.
- Lighthouse CI menetapkan performance minimal 0.95, accessibility 1, best practices minimal 0.95, dan SEO 1.
- `bun run test:scale` membangun 500-1000 catatan sintetis di direktori sementara lewat `VEKA_CONTENT_DIR` dan `VEKA_OUT_DIR` tanpa menyentuh konten asli.
- `bun run check:links` dan pengecekan link eksternal mingguan lewat GitHub Actions menjaga konten tetap valid.
- fallow berjalan di pull request dan menempelkan temuannya sebagai komentar.
- Header keamanan mencakup CSP, `nosniff`, frame deny, referrer policy, permissions policy, dan caching immutable untuk aset `/_astro/*`.

Aku juga merapikan dokumentasi. Sekarang ada empat dokumen referensi di folder `docs/`: arsitektur, design system, testing/CI, dan panduan menulis catatan. `AGENTS.md` jadi pintu masuk tunggal bagi kontributor dan agen AI.

## Rilis v1.7.0

Dalam beberapa hari itu Veka naik dari `v1.2.0` ke `v1.7.0` lewat serangkaian rilis:

- `v1.3.x`: perbaikan navigasi, halaman kategori, filter sidebar, header catatan, dan konfigurasi Cloudflare Pages.
- `v1.4.0`: peningkatan UI dan SEO, termasuk JSON-LD `BreadcrumbList`, varian callout, dan growth stage badge.
- `v1.5.0`: redesign editorial, Pele diagrams, related notes, changelog, RSS per tag, dan quality gates lengkap.
- `v1.6.0`: urutan manual kategori dan kontrol interaktif untuk diagram Pele.
- `v1.7.0`: batch discovery untuk search, halaman `/all/`, riwayat catatan, preview wiki-link, backlink kontekstual, dan perbaikan rebind search.

Kalau mau coba versi terbaru, cukup jalankan:

```bash
bunx degit masmuss/veka my-wiki
cd my-wiki
bun install
bun run dev
```

Untuk menguji search Pagefind secara lokal, jalankan `bun run build` lalu `bun run preview` karena indeks search dibuat dari output build. Sebelum push, jalankan `bun run validate` untuk memastikan lint, format, validasi link, unit test, typecheck, dan build semuanya lolos.

Demo terbaru bisa dilihat di [demo-veka.khoirul.me](https://demo-veka.khoirul.me), sedangkan contoh penerapan yang kupakai sendiri ada di [wiki pribadiku](https://wiki.khoirul.me).

---

Veka tetap statis dan tanpa framework UI di client. Fitur baru ini datang dari proses build, Pagefind, dan sedikit JavaScript untuk interaksi.

Sampai jumpa di catatan berikutnya. _Selamat ngerajut pikiran!_ 🌱
