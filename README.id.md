# Agentic Coding Skills

**Definisikan dan rencanakan sebelum membangun. Buktikan sebelum menyebutnya selesai.** Alur kerja yang sudah teruji di pemakaian nyata untuk agen coding AI, dikemas sebagai skill yang bisa dipasang: wawancara → pertajam ide → spec → standar mutu → skenario uji live → rencana tugas → bangun per irisan tipis → tinjau sesuai risiko → buktikan secara live. Setiap tahap menyimpan satu berkas, jadi pekerjaan tidak hilang saat sesi berakhir.

🇬🇧 [Read in English](README.md)

```bash
npx skills add fadhluibnu/agentic-coding-skills
```

> **Status: v0.1, Define & Planning dan Build & Verify** (23 skill). Skill rilis & ship direncanakan (lihat [Peta jalan](#peta-jalan)).
> Dibangun di atas [addyosmani/agent-skills](https://github.com/addyosmani/agent-skills) (MIT), lihat [apa bedanya](#apa-bedanya-dengan-agent-skills).

## Kenapa ini ada

Sebagian besar kerja AI yang gagal sudah gagal sebelum baris kode pertama. Agen membangun jawaban yang yakin atas pertanyaan yang tidak pernah diajukan, atau rencananya hanya hidup di percakapan yang kemudian terpotong.

Paket ini mengatasinya dengan tiga gagasan:

1. **Urutan tetap.** Maksud → ide → spec → standar mutu → uji live → rencana. Tiap tahap bertumpu pada tahap sebelumnya dan tidak boleh dilewati atau digabung diam-diam.
2. **Satu berkas per tahap.** Tiap tahap menulis berkas bernama tetap ke repo Anda, dan `STATUS.md` mencatat tahap mana yang sudah disetujui. Tidak ada hal penting yang hanya hidup di percakapan.
3. **Bisa dilanjutkan.** Sesi baru membaca `STATUS.md`, tahu apa yang sudah final, lalu melanjutkan dari langkah berikutnya. Setiap tahap ditutup dengan prompt siap-salin untuk sesi berikutnya.

Cocok untuk agen yang membaca format `SKILL.md`. Pertanyaan ke Anda lewat alat tanya terstruktur milik agen bila ada (misalnya `AskUserQuestion` di Claude Code), dan jatuh ke pertanyaan biasa satu per satu bila tidak ada.

## Pasang

**Agen apa pun, satu perintah** (memakai [`skills` CLI](https://github.com/vercel-labs/skills) yang terbuka):

```bash
npx skills add fadhluibnu/agentic-coding-skills                          # semua skill
npx skills add fadhluibnu/agentic-coding-skills --list                   # lihat dulu
npx skills add fadhluibnu/agentic-coding-skills --skill define-and-plan  # satu saja
```

Tiap skill berdiri sendiri, jadi memasang satu skill tetap membawa berkas referensinya. Sudah diuji dengan Claude Code; agen lain yang mendukung format `SKILL.md` memakai berkas yang sama.

**Plugin Claude Code:**

```
/plugin marketplace add fadhluibnu/agentic-coding-skills
/plugin install agentic-coding-skills@agentic-coding-skills
```

**Manual:** clone repo ini lalu salin folder di dalam `skills/` ke folder skill agen Anda (Claude Code: `.claude/skills/` untuk satu proyek, atau `~/.claude/skills/` untuk semua proyek).

## Mulai cepat

Di proyek Anda, katakan pada agen:

> Pakai skill **define-and-plan**. Saya ingin membuat *&lt;apa yang Anda mau&gt;*.

Agen menyepakati nama singkat dan jalurnya (`with-scenario` atau `without-scenario`) untuk pekerjaan itu (*initiative*), lalu menjalani tahap-tahap di bawah, meminta persetujuan Anda di tiap tahap, dan menyimpan hasil kesepakatan. Untuk melewati skenario live sejak awal — misalnya refactor murni, library/CLI internal, atau pekerjaan tanpa environment live — langsung sebutkan:

> Pakai skill **define-and-plan** tanpa test-scenario. Saya ingin membuat *&lt;apa yang Anda mau&gt;*.

Anda bisa berhenti kapan saja dan lanjut nanti: *"Lanjutkan initiative `<nama>`."*

Setelah rencana disetujui, minta ia membangun: *"Pakai skill **build-and-verify**."* (Lihat [Build & Verify](#build--verify).)

### Enam tahap

Tersedia dua jalur yang dicatat di `STATUS.md`: **`with-scenario`** (6 tahap penuh) dan **`without-scenario`** (melewati tahap 5; `04-plan.md` tetap memakai nama berkasnya).

| # | Skill | Menyimpan | Anda menyetujui |
|---|---|---|---|
| 1 | [`interview-me`](skills/interview-me/SKILL.md) | maksud yang sudah terkonfirmasi | apa yang sebenarnya Anda mau, dengan kata-kata Anda |
| 2 | [`idea-refine`](skills/idea-refine/SKILL.md) | `00-idea-refine.md` | arah, cakupan MVP, dan apa yang **tidak** dikerjakan |
| 3 | [`spec-driven-development`](skills/spec-driven-development/SKILL.md) | `01-spec.md` | spec dengan kriteria sukses bernomor S1…Sn |
| 4 | [`constraint-driven-development`](skills/constraint-driven-development/SKILL.md) | `02-constraints.md` | standar mutu: angka, alasan, perintah pemeriksa |
| 5 | [`test-scenario`](skills/test-scenario/SKILL.md) *(hanya `with-scenario`)* | `03-test-scenario.md` | skenario live yang akan membuktikan S1…Sn |
| 6 | [`planning-and-task-breakdown`](skills/planning-and-task-breakdown/SKILL.md) | `04-plan.md` | daftar tugas, dengan tingkat tinjauan per tugas |

Pengatur alurnya, [`define-and-plan`](skills/define-and-plan/SKILL.md), menjalankan semuanya berurutan dan memegang `STATUS.md`.

### Yang muncul di repo Anda

```
docs/initiatives/<initiative>/
├── STATUS.md             progres, keputusan (hanya ditambah), pertanyaan terbuka, langkah berikutnya
├── 00-idea-refine.md     maksud terkonfirmasi + arah terpilih
├── 01-spec.md            tujuan, S1…Sn, perintah, batasan
├── 02-constraints.md     standar mutu, tiap angka dengan alasan dan perintahnya
├── 03-test-scenario.md   langkah, hasil yang diharapkan, varian, hasil (hanya di jalur with-scenario)
└── 04-plan.md            tugas, titik periksa, penelusuran ke S1…Sn
```

Ingin folder lain? Tambahkan baris seperti `Initiative artifacts: design/` di `AGENTS.md` atau `CLAUDE.md` Anda. Skill-nya juga memakai ulang apa yang sudah ada di proyek (definisi selesai, sistem spec, pelacak isu) alih-alih membuat salinan tandingan.

## Build & Verify

[`build-and-verify`](skills/build-and-verify/SKILL.md) mengambil `04-plan.md` yang sudah disetujui lalu mengerjakannya **satu tugas demi satu tugas**: membangun dalam irisan tipis yang diawali tes, menjalankan gerbang mutu, meninjau sesuai tingkat tugas itu, mencentangnya, dan berhenti di setiap titik periksa menunggu persetujuan Anda. Skill dimuat **menurut jenis pekerjaan yang sedang dikerjakan**, tidak sekaligus, dan progresnya dicatat di bagian *Build progress* pada `STATUS.md` yang sama. Di akhir, pada jalur `with-scenario`, ia menjalankan skenario live dari tahap 5, menulis hasilnya, memperbaiki yang gagal, lalu menjalankan skenario yang sama lagi sebagai bukti; pada jalur `without-scenario`, ia menjalankan seluruh gerbang verifikasi dari `02-constraints.md` dan memastikan penelusuran `S1…Sn`.

| Skill | Dipakai untuk |
|---|---|
| [`build-and-verify`](skills/build-and-verify/SKILL.md) | pengatur alur: siklus tugas, skill mana kapan, progres, penutup |
| [`tiered-review`](skills/tiered-review/SKILL.md) | menjalankan tiga tingkat tinjauan; pelari mutasi tangan |
| [`incremental-implementation`](skills/incremental-implementation/SKILL.md) · [`test-driven-development`](skills/test-driven-development/SKILL.md) | setiap tugas yang menulis kode |
| [`context-engineering`](skills/context-engineering/SKILL.md) · [`source-driven-development`](skills/source-driven-development/SKILL.md) | memasukkan konteks dan fakta yang tepat ke sesi |
| [`api-and-interface-design`](skills/api-and-interface-design/SKILL.md) · [`frontend-ui-engineering`](skills/frontend-ui-engineering/SKILL.md) | merancang kontrak; membangun UI |
| [`debugging-and-error-recovery`](skills/debugging-and-error-recovery/SKILL.md) | hanya saat ada yang benar-benar rusak |
| [`code-review-and-quality`](skills/code-review-and-quality/SKILL.md) · [`doubt-driven-development`](skills/doubt-driven-development/SKILL.md) | meninjau; peninjau independen di Tingkat 2 |
| [`code-simplification`](skills/code-simplification/SKILL.md) · [`security-and-hardening`](skills/security-and-hardening/SKILL.md) · [`performance-optimization`](skills/performance-optimization/SKILL.md) | saat pemicunya berlaku |

### Varian Frontend (Tanpa Pengujian API)

Untuk developer frontend yang menginginkan alur yang dioptimalkan khusus pengembangan UI tanpa mengubah skill asli `define-and-plan` dan `build-and-verify`, tersedia dua skill khusus:

- **[`frontend-define-and-plan`](skills/frontend-define-and-plan/SKILL.md)** — mengoptimalkan Define & Planning untuk alur UI, state klien, aksesibilitas, dan kontrak API bertipe di frontend. Membaca kontrak API **hanya dari Postman Collection `.json` atau dokumentasi Markdown `.md`**, serta dilarang menguji atau memanggil API secara manual (mendukung jalur `with-scenario` maupun `without-scenario`).
- **[`frontend-build-and-verify`](skills/frontend-build-and-verify/SKILL.md)** — membangun irisan UI satu tugas demi satu tugas dari rencana yang disetujui dan dokumentasi Postman `.json`/`.md`, dengan seluruh API di-mock/stub dan **tanpa pengujian API sama sekali**.

Tiga parameter setup dicatat di `STATUS.md`: **`Type`** (`feature` atau `refactor`), **`Integration`** (`mock-only` untuk slicing UI dulu pakai mock data di balik abstraksi data yang rapi, atau `api-integrated` untuk wiring penuh dari dokumen `.json`/`.md` — atau kontrak kode eksisting pada refactor tanpa perubahan kontrak — dengan **nol mock data tertinggal** maupun data berpotensi dinamis yang di-hardcode di kode produksi), dan **`Track`** (`with-scenario` atau `without-scenario`). Parameter yang tidak disebutkan di prompt akan ditanyakan satu per satu lewat alat tanya terstruktur milik AI agent yang dipakai (atau teks biasa bila tidak tersedia).

> Pakai skill **frontend-define-and-plan** (`feature`, `api-integrated`). Dokumentasi API ada di `docs/api.postman_collection.json`. Saya ingin membuat *&lt;apa yang Anda mau&gt;*.
> Pakai skill **frontend-define-and-plan** (`feature`, `mock-only` — slicing UI pakai mock data dulu). Saya ingin membuat *&lt;apa yang Anda mau&gt;*.
> Pakai skill **frontend-define-and-plan** (`refactor`, `without-scenario`). Saya ingin refactor *&lt;komponen atau modul&gt;*.

### Tiga tingkat tinjauan

Kedalaman tinjauan mengikuti **jenis cacat yang bisa ditimbulkan perubahan, bukan ukuran diff-nya**, dan ditulis per tugas di rencana:

- **Tingkat 2**: perubahan menulis atau menghapus data lintas batas kepemilikan, atau memutuskan akses atau tagihan. **Peninjau independen** mencoba *merusaknya* di salinan sandbox.
- **Tingkat 1**: logika baru yang bukan Tingkat 2. Tanpa agen peninjau: gerbang mutu, tes invarian yang disimpan di suite, hingga 20 mutan tulisan tangan, bacaan ulang diff dengan daftar periksa delapan kelas cacat, dan smoke test live.
- **Tingkat 0**: dokumen, teks, perbaikan satu baris, perubahan mekanis. Gerbang mutu dan membaca diff sendiri.

[`mutation-runner.js`](skills/tiered-review/scripts/mutation-runner.js) yang disertakan menjalankan daftar mutan (ditulis sebagai JSON) terhadap perintah tes Anda, menolak mulai bila baseline merah, memulihkan setiap berkas persis byte-per-byte (bahkan setelah proses dimatikan paksa), dan membedakan kill sungguhan dari suite yang sekadar gagal dimuat. Perlu Node 18+, apa pun bahasa proyek Anda.

## Apa bedanya dengan agent-skills

Skill upstream adalah dasar yang sangat baik. Dari dua belas skill upstream di Build & Verify, empat tidak diubah, enam hanya beda segelintir baris (jalur dan rujukan), dan dua benar-benar disesuaikan (`doubt-driven-development`, `code-review-and-quality`). [NOTICE.md](NOTICE.md) memuat angka persisnya. Penyesuaian yang penting:

- **Pengatur alur dan progres yang tersimpan.** `define-and-plan`, `STATUS.md`, log keputusan yang hanya ditambah, protokol melanjutkan, dan prompt lanjutan setelah tiap tahap. *(baru)*
- **Wawancara lewat alat tanya, satu pertanyaan per panggilan, tebakan terbaik di opsi pertama.** Dalam bahasa Anda, dengan kata-kata sederhana.
- **Tahap skenario uji live.** Ditulis sebelum kode, dari kriteria spec, dengan varian wajib muat-ulang, interupsi, dan galat; dijalankan live di akhir dan diperbaiki sampai lulus. *(baru)*
- **Spec dulu, rencana terakhir.** Kriteria sukses bernomor yang ditelusuri tahap berikutnya; rencana dibuat setelah standar mutu dan skenario ada, jadi tugasnya sudah memuat pemeriksaan dan uji live.
- **Menentukan, bukan mengubah.** Tahap constraints mencatat standar tetapi tidak memasang apa pun; pemasangan menjadi tugas di rencana yang Anda setujui. Ia juga tidak membuat "definisi selesai" kedua di samping yang sudah Anda punya.
- **Tingkat tinjauan di setiap tugas.** Tinjauan independen disimpan untuk perubahan yang menulis data pengguna atau memutuskan akses/tagihan; sisanya memakai pemeriksaan berulang yang lebih murah. Tingkat disetujui bersama rencana dan hanya boleh diturunkan atas izin Anda. *(baru)*
- **Peninjau independen hanya di tempat yang sepadan.** `doubt-driven-development` hanya jalan di Tingkat 2, dan peninjaunya diminta *memutasi* kode, bukan sekadar membaca. *(disesuaikan)*
- **Muat skill menurut momen.** Pengatur build menyebut skill mana untuk pekerjaan apa, jadi satu tugas tidak dimulai dengan konteks dua belas skill sekaligus. *(baru)*
- **Standar mutu yang tidak bisa diturunkan diam-diam.** Gerbang mutu berasal dari tahap constraints; pengatur build memperlakukan suppression baru, tes yang di-skip, dan ambang yang diedit sebagai alasan berhenti dan bertanya.
- **Tekanan waktu tidak diam-diam menghapus tahap.** Tenggat memperpendek isi tiap tahap; membuang satu tahap adalah keputusan Anda, tercatat.

Asal-usul lengkap per skill: [NOTICE.md](NOTICE.md).

## Peta jalan

- **Rilis & ship**: pemeriksaan sebelum peluncuran, rilis bertahap, dan rollback; skill upstream untuk alur git, CI/CD, dokumentasi, dan peluncuran belum disertakan karena butuh penyesuaian yang sama

Tanpa janji tanggal. v0.1 mencakup seluruh jalur dari ide sampai build yang terverifikasi; merilis sengaja diserahkan kepada Anda.

## Berkontribusi

Lihat [AGENTS.md](AGENTS.md) untuk format skill dan aturan keras (skill berdiri sendiri, tanpa konten khusus satu proyek). Jalankan `npm run validate` sebelum membuka pull request.

## Lisensi

MIT, lihat [LICENSE](LICENSE). Dibangun di atas [agent-skills](https://github.com/addyosmani/agent-skills) oleh Addy Osmani (MIT); lihat [NOTICE.md](NOTICE.md).
