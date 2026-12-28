# Agentic Coding Skills

**Definisikan dan rencanakan sebelum membangun. Buktikan sebelum menyebutnya selesai.**  
Alur kerja yang sudah teruji untuk agen coding AI — **24 skill berdiri sendiri** yang mencakup Define & Planning, Build & Verify, Varian Frontend (tanpa pengujian API), dan Visualisasi Codebase/Modul lokal (`show-my-code`), dengan satu berkas per tahap agar progres tidak hilang lintas sesi.

🇬🇧 [Read in English](README.md)

> **Status: v0.2** — 24 skill siap dipakai. Skill rilis & ship direncanakan (lihat [Peta jalan](#peta-jalan)).  
> Dibangun di atas [addyosmani/agent-skills](https://github.com/addyosmani/agent-skills) (MIT) dan [felipesalinasr/show-my-code](https://github.com/felipesalinasr/show-my-code) (MIT).

---

## Cara Pasang (Install)

### Opsi 1 — Installer All-In Lintas OS (24 Skill + Stack Hemat Token)

Clone sekali lalu jalankan installer all-in (membutuhkan **Node.js 18+**). Installer ini memasang **24 core skills** dan secara opsional menyiapkan **runtime `show-my-code`**, **`rtk`**, **`context-mode`** *(termasuk konfigurasi atomik `mcp_config.json` untuk Antigravity)*, dan **`agy-fast`** *(khusus Antigravity)* dalam mode *best-effort* — tanpa membundel kode upstream dan tanpa menggagalkan 24 skill utama bila salah satu CLI opsional tidak tersedia:

```bash
git clone --depth 1 https://github.com/fadhluibnu/agentic-coding-skills.git
cd agentic-coding-skills

# macOS / Linux / WSL
./install.sh --all --dry-run          # pratinjau dulu (tanpa menulis file)
./install.sh --all                    # pasang 24 skill + stack hemat token

# Windows PowerShell
.\install.ps1 -All -DryRun            # pratinjau dulu (tanpa menulis file)
.\install.ps1 -All                    # pasang 24 skill + stack hemat token
```

Flag utama (`install.sh` / `node scripts/install.mjs` / `install.ps1`):
- `--agent <list>` / `-Agent`: `antigravity`, `claude`, `codex`, `cursor`, `gemini`, `shared`, atau `all` (pisah koma, default `all`)
- `--scope <global|project>` / `-Scope`: pasang ke folder global user atau lokal proyek (default `global`)
- `--workspace <path>` / `-Workspace`: folder proyek target untuk `--scope project` dan konfigurasi MCP `context-mode` Antigravity
- `--skip-codemap` · `--skip-rtk` · `--skip-context-mode` · `--skip-agy-fast` · `--skip-token-stack`
- `--dry-run` / `-DryRun`: tampilkan rencana instalasi tanpa menulis file atau menjalankan perintah eksternal

| Komponen | Agen | Cara pemasangan (best-effort) |
|---|---|---|
| **24 Core Skills** | Semua | Menyalin 24 folder skill (tanpa `node_modules/`, menjaga skill lain tetap utuh) |
| **Runtime `show-my-code`** | Semua | Menjalankan `show-my-code/install.sh --here` (Playwright, GSAP, headless Chromium) |
| **`rtk`** | Claude, Cursor, Codex, Gemini | Memasang `rtk` resmi (`winget` / `brew`) bila belum ada + `rtk init -g` |
| **`context-mode`** | Antigravity, Claude, Codex, Gemini, Cursor | Antigravity: pasang paket npm resmi `context-mode` ke prefix lokal khusus + patch atomik `mcp_config.json`. Agen lain: daftar lewat CLI agen atau cetak perintah manual |
| **`agy-fast`** | **Khusus Antigravity** | Clone resmi `INK-Q/agy-fast` ke `~/.gemini/config/plugins/agy-fast` (otomatis dilewati untuk agen lain) |

### Opsi 2 — Skills Saja via `skills` CLI

Kompatibel dengan Claude Code, Antigravity, Codex, Cursor, GitHub Copilot, Gemini CLI, OpenCode, dan agen lain yang mendukung format `SKILL.md`:

```bash
# Pasang semua 24 skill secara global (untuk semua proyek)
npx skills add fadhluibnu/agentic-coding-skills -g

# Atau pasang hanya di proyek saat ini
npx skills add fadhluibnu/agentic-coding-skills

# Lihat daftar skill dulu, atau pasang satu skill saja
npx skills add fadhluibnu/agentic-coding-skills --list
npx skills add fadhluibnu/agentic-coding-skills --skill define-and-plan
```

Setiap skill bersifat *self-contained*, jadi memasang satu skill saja tetap membawa berkas referensi dan skrip pendukungnya.

### Opsi 3 — Plugin Claude Code

```text
/plugin marketplace add fadhluibnu/agentic-coding-skills
/plugin install agentic-coding-skills@agentic-coding-skills
```

### Lokasi Folder Salin Manual

| Agen | Folder skill global | Folder per proyek |
|---|---|---|
| Shared (`skills` CLI, Codex, Cursor, Copilot, Gemini CLI, OpenCode) | `~/.agents/skills/` | `.agents/skills/` |
| Antigravity | `~/.gemini/config/skills/` | `.agents/skills/` |
| Claude Code | `~/.claude/skills/` | `.claude/skills/` |

*(Buka sesi baru / muat ulang agen setelah instalasi agar ke-24 skill dan konfigurasi MCP langsung terbaca.)*

---

### Setup Sekali Jalan untuk `show-my-code` (Opsional)

Semua metode instalasi di atas **sudah otomatis menyertakan seluruh file skill `show-my-code`** (`SKILL.md`, skrip, template, font). Karena installer skill/plugin tidak menjalankan skrip post-install otomatis, jalankan perintah ini **sekali saja** bila Anda ingin merender peta visual HTML, gambar PNG/SVG, PDF, atau video:

| Metode install | Perintah setup sekali jalan |
|---|---|
| `npx skills add -g` | `bash ~/.agents/skills/show-my-code/install.sh --here` |
| Salin manual ke Antigravity | `bash ~/.gemini/config/skills/show-my-code/install.sh --here` |
| Salin manual ke Claude Code | `bash ~/.claude/skills/show-my-code/install.sh --here` |
| Dari hasil `git clone` repo ini | `npm run setup:codemap` |

Apa yang dikerjakan `install.sh --here`:
- Memasang `playwright` dan `gsap` (~25 MB, `--ignore-scripts`) di dalam folder skill `show-my-code`.
- Mengunduh headless Chromium milik Playwright (~200 MB) ke cache bersama Playwright.
- Membutuhkan **Node.js 20+** dan **bash** *(di Windows, jalankan lewat WSL)*.
- **Tidak** membutuhkan `sudo` dan **tidak** mengubah kode proyek Anda.

Cek kesiapan kapan saja:

```bash
node ~/.agents/skills/show-my-code/scripts/build.mjs --check
# atau dari hasil git clone:
npm run check:codemap
```

> **Ekspor video (opsional):** Peta HTML interaktif, gambar PNG/SVG, dan `report.pdf` langsung jalan tanpa `ffmpeg`. Untuk membuat `video.mp4` tanpa suara (atau dengan file audio lokal Anda), pasang `ffmpeg` dengan `libx264`:
> - macOS: `brew install ffmpeg`
> - Ubuntu / Debian / WSL: `sudo apt install ffmpeg`
> - Windows: `winget install Gyan.FFmpeg`
>
> *(File musik bawaan sengaja tidak disertakan agar repo tetap ringan; gunakan `--music <path-file-audio-lokal>` bila perlu audio latar.)*

Jika Anda tidak memakai `show-my-code` (atau memilih `Codemap: without-codemap`), setup ini boleh dilewati — 23 skill lainnya berjalan tanpa dependensi tambahan (`mutation-runner.js` hanya butuh Node 18+).

---

## Mulai Cepat

Pilih alur yang paling sesuai dengan pekerjaan Anda:

| Tujuan | Mulai dengan | Lanjutkan bangun dengan |
|---|---|---|
| **Fitur umum, backend, CLI, atau refactor umum** | `define-and-plan` | `build-and-verify` |
| **Fitur/refactor UI frontend (tanpa pengujian API)** | `frontend-define-and-plan` | `frontend-build-and-verify` |
| **Peta arsitektur & visualisasi per modul** | `show-my-code` | — |

### Contoh Prompt Siap Pakai

**Alur umum:**
> Pakai skill **define-and-plan**. Saya ingin membuat *&lt;apa yang Anda mau&gt;*.  
> Pakai skill **define-and-plan** (`without-scenario`, `with-codemap`). Saya ingin refactor *&lt;modul&gt;*.

**Alur frontend (dokumen Postman `.json` atau Markdown `.md`, tanpa tes API):**
> Pakai skill **frontend-define-and-plan** (`feature`, `api-integrated`, `with-codemap`). Dokumentasi API ada di `docs/api.postman_collection.json`. Saya ingin membuat *&lt;apa yang Anda mau&gt;*.  
> Pakai skill **frontend-define-and-plan** (`feature`, `mock-only`). Saya ingin slicing UI untuk *&lt;halaman&gt;*.  
> Pakai skill **frontend-define-and-plan** (`refactor`, `without-scenario`, `with-codemap`). Saya ingin refactor *&lt;modul&gt;*.

**Melanjutkan sesi kapan saja:**
> Lanjutkan initiative *&lt;nama-initiative&gt;*.

**Memetakan codebase & modul (mendukung repo 100+ modul):**
> Show my code *(peta overview Level 1 + `modules/INDEX.md`)*  
> Petakan modul `src/modules/orders` *(peta detail Level 2 di `.show-my-code/modules/orders/`)*  
> Perbarui peta modul yang stale per batch *(mode batch bertahap, 5–10 modul per batch)*

### Opsi Conductor (Dicatat di `STATUS.md`)

Opsi yang tidak disebutkan di prompt akan ditanyakan **satu per satu** lewat alat tanya terstruktur milik agen (atau teks biasa bila tidak tersedia):

| Opsi | Nilai | Berlaku untuk | Fungsi |
|---|---|---|---|
| **Track** | `with-scenario` · `without-scenario` | Semua 4 conductor | Sertakan atau lewati tahap 5 (`03-test-scenario.md`) |
| **Codemap** | `with-codemap` · `without-codemap` | Semua 4 conductor | Baca peta AS-IS `.show-my-code/` sebelum tahap 3, render blueprint TO-BE (`.show-my-code/plans/<initiative>/`) di tahap 3 untuk verifikasi visual logic sebelum coding, lalu perbarui peta AS-IS modul di akhir build (default `--no-video`) |
| **Type** | `feature` · `refactor` | `frontend-*` | UI/alur baru vs refactor tanpa ubah perilaku |
| **Integration** | `api-integrated` · `mock-only` | `frontend-*` | Wiring dari dokumen `.json`/`.md` (nol mock tertinggal) vs slicing UI dengan mock lokal |

---

## Yang Tersimpan di Repo Anda

### Artefak Perencanaan & Build

```text
docs/initiatives/<initiative>/
├── STATUS.md             progres, opsi, keputusan (hanya ditambah), pertanyaan terbuka, langkah berikutnya
├── 00-idea-refine.md     maksud terkonfirmasi + arah terpilih
├── 01-spec.md            tujuan, kriteria S1…Sn, batasan (+ API Contract Map di frontend)
├── 02-constraints.md     standar mutu: angka, alasan, dan perintah pemeriksa
├── 03-test-scenario.md   langkah, hasil diharapkan, varian, hasil (hanya di jalur with-scenario)
└── 04-plan.md            daftar tugas, tingkat tinjauan, titik periksa, penelusuran ke S1…Sn
```

Ingin folder lain? Tambahkan `Initiative artifacts: design/` di `AGENTS.md` atau `CLAUDE.md` proyek Anda.

### Artefak Codemap (`.show-my-code/`)

```text
.show-my-code/
├── scan.json & codemap.json         Level 1 (AS-IS): overview sistem/domain (6–12 domain terkelompok)
├── index.html, report.pdf, map.*    peta HTML interaktif, PDF 1 halaman, gambar PNG/SVG
├── plans/<initiative>/              TO-BE Blueprint: rancangan logic & alur untuk verifikasi visual di Stage 3
└── modules/
    ├── INDEX.md                     registry semua modul (slug, path, domain, status, updated)
    └── <module-slug>/               Level 2 (AS-IS): peta detail internal per modul (6–9 node)
```

---

## Katalog Lengkap Skill (24 Skill)

### 1. Define & Planning (7)

| Skill | Peran |
|---|---|
| [`define-and-plan`](skills/define-and-plan/SKILL.md) | Conductor: menjalankan urutan tahap, memegang `STATUS.md`, mendukung opsi `Track` dan `Codemap` |
| [`interview-me`](skills/interview-me/SKILL.md) | Tahap 1 — memperjelas maksud sebenarnya satu pertanyaan per panggilan |
| [`idea-refine`](skills/idea-refine/SKILL.md) | Tahap 2 — mengeksplorasi opsi, cakupan MVP, dan daftar Not-Doing (`00-idea-refine.md`) |
| [`spec-driven-development`](skills/spec-driven-development/SKILL.md) | Tahap 3 — menyusun spec dengan kriteria sukses bernomor `S1…Sn` (`01-spec.md`) |
| [`constraint-driven-development`](skills/constraint-driven-development/SKILL.md) | Tahap 4 — mengunci standar mutu dan perintah pemeriksa (`02-constraints.md`) |
| [`test-scenario`](skills/test-scenario/SKILL.md) | Tahap 5 (khusus `with-scenario`) — menyusun skenario uji live yang berulang (`03-test-scenario.md`) |
| [`planning-and-task-breakdown`](skills/planning-and-task-breakdown/SKILL.md) | Tahap 6 — memecah spec menjadi tugas kecil lengkap dengan tingkat tinjauan (`04-plan.md`) |

### 2. Build & Verify (14)

| Skill | Peran |
|---|---|
| [`build-and-verify`](skills/build-and-verify/SKILL.md) | Conductor: mengerjakan `04-plan.md` satu tugas per waktu, memuat skill sesuai momen, memperbarui `STATUS.md` |
| [`tiered-review`](skills/tiered-review/SKILL.md) | Menjalankan tinjauan Tingkat 0/1/2; dilengkapi [`mutation-runner.js`](skills/tiered-review/scripts/mutation-runner.js) tanpa dependensi |
| [`incremental-implementation`](skills/incremental-implementation/SKILL.md) | Membangun perubahan dalam irisan tipis yang bisa diverifikasi |
| [`test-driven-development`](skills/test-driven-development/SKILL.md) | Siklus red-green-refactor |
| [`context-engineering`](skills/context-engineering/SKILL.md) | Menjaga konteks tepat di setiap sesi + deteksi otomatis Token-Saver Tool Routing (`agy-fast`, `context-mode`, `rtk`) |
| [`source-driven-development`](skills/source-driven-development/SKILL.md) | Memverifikasi API framework/library lewat dokumentasi resmi |
| [`api-and-interface-design`](skills/api-and-interface-design/SKILL.md) | Merancang batas modul, DTO, dan kontrak API yang stabil |
| [`frontend-ui-engineering`](skills/frontend-ui-engineering/SKILL.md) | Membangun UI yang aksesibel, responsif, dan siap produksi |
| [`debugging-and-error-recovery`](skills/debugging-and-error-recovery/SKILL.md) | Debugging sistematis mencari akar masalah saat ada kegagalan |
| [`code-review-and-quality`](skills/code-review-and-quality/SKILL.md) | Tinjauan mutu multi-aspek sesuai tingkat risiko |
| [`doubt-driven-development`](skills/doubt-driven-development/SKILL.md) | Tinjauan independen adversarial (khusus Tingkat 2) |
| [`code-simplification`](skills/code-simplification/SKILL.md) | Menyederhanakan kode yang sudah bekerja setelah tes hijau |
| [`security-and-hardening`](skills/security-and-hardening/SKILL.md) | Memperkuat auth, validasi input, penyimpanan, dan perubahan Tingkat 2 |
| [`performance-optimization`](skills/performance-optimization/SKILL.md) | Mengoptimalkan bottleneck dan anggaran Core Web Vitals |

### 3. Varian Frontend — Tanpa Pengujian API (2)

| Skill | Peran |
|---|---|
| [`frontend-define-and-plan`](skills/frontend-define-and-plan/SKILL.md) | Perencanaan frontend dari dokumen statis Postman `.json` / Markdown `.md` — dilarang memanggil API |
| [`frontend-build-and-verify`](skills/frontend-build-and-verify/SKILL.md) | Membangun irisan UI dengan API di-mock, nol mock tertinggal di produksi, dan nol tes API |

### 4. Visualisasi Codebase & Modul (1)

| Skill | Peran |
|---|---|
| [`show-my-code`](skills/show-my-code/SKILL.md) | Peta HTML interaktif, gambar PNG/SVG, PDF 1 halaman, dan video opsional tanpa suara/audio kustom (*read-only*, lokal); mendukung hierarki 2 level untuk 100+ modul |

---

## Tiga Tingkat Tinjauan

Kedalaman tinjauan mengikuti **jenis cacat yang bisa ditimbulkan perubahan, bukan ukuran diff**:

- **Tingkat 2** — menulis/menghapus data lintas batas kepemilikan, atau mengatur akses/tagihan. Peninjau independen mencoba *merusaknya* di salinan sandbox.
- **Tingkat 1** — logika baru selain Tingkat 2. Gerbang mutu, tes invarian, hingga 20 mutan tulisan tangan, bacaan ulang delapan kelas cacat, dan smoke test live.
- **Tingkat 0** — dokumen, teks, perbaikan satu baris, perubahan mekanis. Gerbang mutu dan tinjau diff sendiri.

---

## Update & Uninstall

```bash
# Update lewat skills CLI (jalankan ulang setup show-my-code karena update menimpa folder skill)
npx skills update
bash ~/.agents/skills/show-my-code/install.sh --here

# Update dari hasil git clone
git pull && npm run setup:codemap
```

Untuk menghapus runtime `show-my-code`, hapus folder `show-my-code` di direktori skill Anda (dan opsional cache browser Playwright `~/.cache/ms-playwright` bila tidak dipakai alat lain). Folder `.show-my-code/` di tiap proyek bebas Anda simpan atau hapus.

---

## Apa Bedanya dengan Upstream

Asal-usul lengkap per skill: [NOTICE.md](NOTICE.md). Ringkasannya:

- **Conductor + `STATUS.md` persisten:** urutan tahap tetap, log keputusan hanya-tambah, protokol resume, dan prompt lanjutan di setiap tahap.
- **Wawancara satu pertanyaan per panggilan** lewat alat tanya terstruktur milik agen, tebakan terbaik di opsi pertama.
- **Skenario uji live wajib (saat aktif):** varian muat-ulang, interupsi, dan galat ditulis sebelum kode dan dijalankan ulang setelah perbaikan.
- **Tinjauan bertingkat risiko + pelari mutasi:** peninjau independen khusus Tingkat 2; Tingkat 1 memakai pemeriksaan berulang dan mutan tulisan tangan.
- **Conductor frontend tanpa pengujian API:** ekstraksi kontrak ketat dari Postman `.json` / Markdown `.md`, mock boundary di tes, dan nol mock tertinggal di produksi.
- **`show-my-code` ringan & 2 level:** file musik bawaan dihapus agar repo ringan; menambah mode Overview, Single Module, dan Batch/Refresh untuk codebase 100+ modul, terintegrasi opsional lewat `Codemap: with-codemap | without-codemap`.

## Peta Jalan

- **Rilis & ship** — pemeriksaan pra-peluncuran, rilis bertahap, dan rollback.

## Berkontribusi

Lihat [AGENTS.md](AGENTS.md) untuk format skill dan aturan repo. Selalu jalankan `npm run validate` sebelum membuka pull request.

## Lisensi

MIT — lihat [LICENSE](LICENSE). Dibangun di atas [agent-skills](https://github.com/addyosmani/agent-skills) oleh Addy Osmani (MIT) dan [show-my-code](https://github.com/felipesalinasr/show-my-code) oleh Felipe Salinas (MIT); lihat [NOTICE.md](NOTICE.md).
