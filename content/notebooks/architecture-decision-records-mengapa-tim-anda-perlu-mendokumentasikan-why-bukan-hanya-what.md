---
title: Architecture Decision Records: Mengapa Tim Anda Perlu Mendokumentasikan "Why", Bukan Hanya "What"
date: 2026-06-10
about: Leadership
tags: Engineering Leadership, Software Architecture, ADR, Team Management
---

![Tim berdiskusi mengenai keputusan arsitektur teknis](https://images.unsplash.com/photo-1531403009284-440f080d1e12?w=800&q=80)

Pernahkah Anda masuk ke proyek yang sudah berjalan dua tahun, menatap kode yang ada, dan bertanya pada diri sendiri: *"Kenapa ini pakai MongoDB bukan PostgreSQL?"* Atau *"Siapa yang memutuskan untuk split jadi microservice, dan apa alasannya?"*

Pertanyaan-pertanyaan itu hampir tak pernah terjawab dengan memuaskan. Biasanya jawabannya berputar-putar: *"Dulu tim sebelumnya yang putusin"*, atau *"Gak ada yang dokumentasi"*, atau yang paling menyedihkan — *"Kayaknya cuma ikut tren waktu itu."*

Masalah ini sangat umum di tim engineering. Kita rajin menulis code, rajin menulis test, tapi kita hampir tidak pernah mendokumentasikan **mengapa** kita membuat keputusan tertentu. Padahal, dalam software architecture, pertanyaan "why" jauh lebih penting daripada "how" — sebuah prinsip fundamental yang sudah ditekankan oleh komunitas arsitektur perangkat lunak sejak lama. Wikipedia mencatat dua hukum dasar dalam software architecture: *"Everything is a trade-off"* dan *"Why is more important than how"* (Wikipedia, "Software architecture").

Di sinilah **Architecture Decision Records** (ADR) masuk sebagai salah satu praktik paling sederhana namun paling berdampak yang bisa diadopsi tim engineering.

## Apa Itu ADR?

Architecture Decision Record adalah dokumen singkat yang menangkap satu keputusan arsitektur penting beserta konteks dan konsekuensinya. Konsep ini dipopulerkan oleh Michael Nygard pada tahun 2011 melalui blog postnya di Cognitect berjudul *"Documenting Architecture Decisions"* — sebuah tulisan yang meski sudah lebih dari satu dekade, tetap menjadi referensi utama untuk praktik ini.

Format ADR yang diperkenalkan Nygard sangat sederhana. Hanya ada lima bagian:

- **Title** — nama keputusan
- **Status** — proposed, accepted, deprecated, atau superseded
- **Context** — apa masalah yang sedang dihadapi
- **Decision** — keputusan yang diambil
- **Consequences** — apa yang menjadi lebih mudah atau lebih sulit akibat keputusan ini

Sederhana? Memang. Dan justru di situlah kekuatannya. ADR tidak dimaksudkan untuk menjadi dokumen arsitektur yang berat dan formal. Ia lebih seperti catatan kaki yang hidup — *living document* — yang bisa dirujuk kapan saja oleh siapa saja di tim.

ThoughtWorks bahkan memasukkan ADR ke dalam Technology Radar mereka sebagai teknik yang direkomendasikan, dengan catatan: *"Much documentation can be replaced with highly readable code and tests. In a world of evolutionary architecture, however, it's important to record certain design decisions"* (ThoughtWorks Technology Radar). Ini bukan sekadar teori akademik — ADR sudah diadopsi oleh ratusan tim engineering di seluruh dunia.

## Mengapa ADR Berbeda dari Dokumentasi Biasa?

Ada perbedaan mendasar antara ADR dan dokumentasi teknis konvensional. Dokumentasi tradisional menjelaskan **apa** yang sudah dibangun — API specs, system diagram, data flow. ADR menjelaskan **mengapa** kita memilih membangunnya dengan cara tertentu.

Menurut Wikipedia, architectural decisions adalah *"design decisions that address architecturally significant requirements; they are perceived as hard to make and/or costly to change."* Ini bukan keputusan kecil seperti "variabel ini pakai camelCase atau snake_case." Ini adalah keputusan yang mempengaruhi karakteristik non-fungsional sistem secara keseluruhan — pilihan database, strategi caching, pola komunikasi antar service, pendekatan authentication, pemilihan framework UI, hingga arsitektur deployment.

Pada proyek berskala besar, jumlah keputusan arsitektural yang harus dibuat bisa melebihi 100 keputusan (Wikipedia, "Architectural decision"). Tanpa mekanisme dokumentasi yang sistematis, informasi ini tersebar di Slack thread, email, meeting notes, atau yang paling buruk — hanya ada di kepala orang-orang yang kebetulan hadir saat keputusan itu dibuat.

Penelitian yang dipublikasikan di European Conference on Software Architecture (ECSA) dan Quality of Software Architecture (QoSA) menunjukkan bahwa architectural decision making adalah proses kelompok yang melibatkan beberapa stakeholder. Namun studi juga menemukan bahwa *"there is a predominance of unstructured approach to decision-making"* — kebanyakan tim mengambil keputusan arsitektural tanpa pendekatan yang terstruktur. Konsekuensinya, banyak keputusan penting yang bergantung pada siapa yang paling vokal di ruangan, bukan pada analisis yang solid.

Studi tersebut juga mengidentifikasi masalah *groupthink* dan *group polarization* dalam proses pengambilan keputusan arsitektur tim — fenomena di mana konsensus palsu terbentuk karena tekanan sosial, bukan karena argumen teknis terkuat. ADR memberikan counterbalance terhadap tendensi ini dengan memaksa setiap keputusan dituliskan secara eksplisit dengan konteks dan konsekuensinya.

## Bagaimana ADR Bekerja dalam Praktik?

Mari saya ilustrasikan dengan contoh konkret. Bayangkan tim Anda sedang memutuskan strategi state management untuk sebuah aplikasi web baru.

**Tanpa ADR:** Seseorang mengusulkan Zustand. Seseorang lain bilang Redux lebih mature. Ada yang bilang Jotai lebih simpel. Diskusi berlangsung di Slack, tersebar di beberapa thread, dan akhirnya keputusan dibuat — tapi tiga bulan kemudian tidak ada yang ingat kenapa. Engineer baru yang join enam bulan setelahnya sama sekali tidak punya konteks.

**Dengan ADR:** Seseorang membuat dokumen ADR-0015: "State Management untuk Fitur Dashboard." Di bagian Context, ditulis bahwa dashboard membutuhkan real-time updates dan kompleksitas state menengah. Di bagian Decision, ditulis bahwa tim memilih Zustand karena API yang minimal, dukungan TypeScript yang baik, dan ukuran bundle yang kecil. Di bagian Consequences, diakui bahwa middleware ecosystem lebih kecil dibanding Redux dan developer baru mungkin perlu belajar pattern yang berbeda.

Perbedaannya sangat jelas. Dengan ADR, ketika engineer baru bergabung dan bertanya *"Kenapa Zustand?"*, dia bisa langsung membuka ADR-0015 dan memahami konteks lengkapnya. Tidak perlu mengorek-ingat ingatan senior developer, tidak perlu scroll Slack berbulan-bulan.

Contoh lain yang lebih klasik: keputusan monorepo vs. polyrepo. Repository GitHub joelparkerhenderson/architecture_decision_record menyimpan contoh ADR untuk kasus ini. Dalam contoh tersebut, diputuskan bahwa monorepo dipilih untuk organisasi yang relatif kecil di mana rapid iteration lebih diprioritaskan, sementara polyrepo untuk organisasi besar yang membutuhkan stabilitas. Implikasinya — CI/CD perlu disesuaikan, dan transisi dari monorepo ke polyrepo adalah task DevOps yang signifikan — semuanya tercatat dengan jelas.

## Template yang Tersedia

Selain format minimalis Nygard, ada beberapa template lain yang bisa dipilih sesuai kebutuhan tim:

**MADR (Markdown Architectural Decision Records)** — template yang lebih kaya dengan bagian "Considered Options" dan "Pros and Cons of the Options." MADR cocok untuk tim yang menginginkan proses evaluasi yang lebih terdokumentasi. Setiap opsi yang dipertimbangkan dicatat kelebihan dan kekurangannya secara terstruktur.

**Template Tyree & Akerman (CapitalOne)** — lebih formal, dengan bagian seperti Assumptions, Constraints, Positions, dan Argument. Cocok untuk organisasi besar dengan proses governance yang ketat. Template ini lahir dari kebutuhan nyata perusahaan enterprise.

**Architecture Haikus (George Fairbanks)** — ultra-ringkas, satu halaman saja. Format ini menekankan esensi dari sebuah keputusan tanpa embel-embel. Nantinya dievolusi menjadi format "Y-statements" yang terstruktur, misalnya: *"In the context of the Web shop service, facing the need to keep user session data consistent, we decided for the Database Session State Pattern to achieve cloud elasticity, accepting that a session database needs to be designed and replicated."*

Semua template ini dikumpulkan di repository GitHub joelparkerhenderson/architecture_decision_record yang berisi contoh, template, dan tutorial lengkap untuk berbagai bahasa.

## ADR dan Evolusi Arsitektur

Salah satu aspek paling powerful dari ADR adalah kemampuannya merekam **perubahan** keputusan dari waktu ke waktu. Dengan field "Status" dan mekanisme "superseded by," kita bisa melacak bagaimana arsitektur sistem berevolusi.

Misalnya, ADR-0003 mungkin mencatat keputusan untuk menggunakan monolithic architecture. Dua tahun kemudian, ADR-0017 bisa mencatat keputusan untuk bermigrasi ke microservices, dengan referensi ke ADR-0003 dan penjelasan mengapa konteks sudah berubah. Ini menciptakan semacam *audit trail* intelektual untuk sistem — siapa pun bisa melihat garis waktu keputusan dan memahami evolusi pemikiran di balik arsitektur.

Konsep ini berkaitan erat dengan apa yang disebut evolutionary architecture. Software architecture memang cenderung menjadi lebih kompleks dari waktu ke waktu, dan para arsitek perangkat lunak disarankan menggunakan *"fitness functions"* untuk terus memantau apakah arsitektur masih memenuhi kebutuhan. ADR menjadi log yang menjelaskan mengapa fitness function tertentu ditetapkan, dan mengapa batasan tertentu diberlakukan.

ISO/IEC/IEEE 42010:2011, standar internasional untuk architecture description, bahkan memiliki dedicated rationale entity — menunjukkan bahwa komunitas arsitektur perangkat lunak secara formal mengakui pentingnya mendokumentasikan alasan di balik keputusan arsitektural.

## ADR dalam Konteks Agile

Ada persepsi bahwa dokumentasi formal bertentangan dengan nilai Agile — *"Working software over comprehensive documentation."* Tapi Nygard sendiri berargumen bahwa ADR justru sangat Agile: ringkas, langsung ke inti, dan memberikan nilai nyata. ADR bukan "comprehensive documentation" — ia adalah *minimal viable documentation* untuk keputusan yang mahal jika salah.

Dalam konteks Agile, beberapa praktisi bahkan mengusulkan *decision backlog* yang melengkapi product backlog. Keputusan arsitektural yang perlu dibuat diidentifikasi, diprioritaskan, dan dijadwalkan — mirip seperti user story. Ini mencegah keputusan arsitektur terabaikan di tengah tekanan sprint deadline.

## Mengimplementasikan ADR di Tim

Langkah awal yang paling realistis: jangan overthink. Mulai dengan format Nygard yang paling sederhana. Simpan ADR sebagai file Markdown di repository, di folder `doc/adr/` atau `docs/decisions/`. Beri penomoran sequential — `0001-pemilihan-database.md`, `0002-strategi-caching.md`, dan seterusnya.

Ada juga tool command-line seperti `adr-tools` buatan Nat Pryce yang bisa mempercepat pembuatan dan pengelolaan ADR. Tool ini memungkinkan pembuatan ADR baru dengan perintah sederhana `adr new "Judul Keputusan"` dan menangani penomoran serta linking antar ADR secara otomatis. Saat sebuah keputusan digantikan, `adr new -s 9 "Judul Baru"` akan membuat ADR baru yang otomatis menandai ADR-0009 sebagai superseded.

Yang perlu diingat: ADR bukan bureaucratic overhead. Jika menulis ADR terasa berat, kemungkinan formatnya terlalu formal atau tim mencoba mendokumentasikan segala hal. Fokus hanya pada keputusan yang *architecturally significant* — yang mahal untuk diubah dan berdampak pada karakteristik sistem.

Beberapa praktik yang membantu:

**Tulis ADR sebelum keputusan final.** Gunakan status "Proposed" untuk memfasilitasi diskusi. Ini membuat ADR menjadi alat kolaborasi, bukan sekadar arsip. Tim bisa memberikan feedback sebelum keputusan di-final-kan.

**Review ADR di sprint planning atau architecture review.** Ini memastikan keputusan dievaluasi secara kolektif, bukan oleh satu pihak saja. Proses review juga memaksa penulis ADR untuk mengartikulasikan argumentasinya dengan jelas.

**Jangan hapus ADR yang sudah deprecated.** Biarkan tetap ada sebagai catatan historis. Informasi tentang apa yang pernah dipertimbangkan dan mengapa itu diubah sangat berharga saat sistem terus berkembang. ADR yang sudah deprecated juga berguna untuk mencegah orang mengulangi keputusan yang sama yang sudah terbukti tidak tepat.

**Link ADR ke code.** Banyak tim menambahkan komentar di code yang merujuk ke ADR terkait. Misalnya: `// See ADR-0012 for caching strategy rationale`. Ini menciptakan jejak yang bisa ditelusuri dari code ke keputusan di baliknya.

## Tantangan yang Perlu Diantisipasi

Tidak ada praktik yang tanpa tantangan. Beberapa masalah yang sering muncul saat mengadopsi ADR:

**ADRs yang terlalu banyak.** Beberapa tim mencoba mendokumentasikan setiap keputusan teknis, dari yang trivial sampai yang kritis. Ini membuat ADR kehilangan sinyalnya — seperti todo list yang tidak pernah di-filter. Kriteria sederhana: jika keputusan ini bisa diubah dalam satu sprint tanpa dampak signifikan, mungkin tidak perlu ADR.

**ADRs yang tidak di-update.** Ketika keputusan berubah, ADR lama harus di-mark sebagai superseded. Jika tidak, tim akan bingung mana yang masih berlaku. Ini adalah alasan kuat untuk menyimpan ADR di repository yang sama dengan kode — perubahan status bisa jadi bagian dari pull request yang sama dengan perubahan arsitektur.

**Resistance dari tim.** Engineer sering melihat dokumentasi sebagai overhead yang mengganggu waktu coding. Pendekatan terbaik adalah mulai dari contoh konkret — tunjukkan bagaimana satu ADR yang ditulis dengan baik menghemat jam-jam diskusi berulang. Setelah tim merasakan manfaatnya, adopsi biasanya mengikuti secara alami.

Penelitian yang dikompilasi dalam systematic mapping study tahun 2013 tentang architectural decisions menunjukkan bahwa praktik manajemen keputusan arsitektur masih bervariasi antar organisasi. Tim yang mengadopsi pendekatan terstruktur — bahkan yang minimalis seperti ADR — secara konsisten melaporkan komunikasi yang lebih baik dan pengambilan keputusan yang lebih transparan.

## Refleksi

Sebagai seorang engineering manager, saya sering menghadapi situasi di mana keputusan arsitektural yang dibuat berbulan-bulan lalu perlu dievaluasi ulang — apakah karena requirement baru, performa yang tidak sesuai ekspektasi, atau sekadar pergantian anggota tim. Tanpa catatan yang jelas tentang konteks dan alasan, evaluasi ini menjadi spekulasi — kita menebak-nebak apa yang ada di kepala orang saat itu.

ADR bukan silver bullet. Ia tidak akan menyelesaikan semua masalah komunikasi di tim. Tapi ia memberikan struktur minimal yang membuat perbedaan besar: memastikan bahwa keputusan penting tidak menguap begitu saja, dan bahwa setiap anggota tim punya akses ke konteks yang sama.

Dalam dunia di mana arsitektur software terus berevolusi — evolutionary architecture, kata ThoughtWorks — kemampuan untuk melacak mengapa kita membuat keputusan tertentu bukan lagi kemewahan. Ia adalah kebutuhan dasar untuk tim yang serius tentang sustainability kode mereka. Dan yang menarik, praktik ini tidak membutuhkan tools mahal atau proses yang rumit — cukup file Markdown, disiplin menulis, dan komitmen untuk tidak membiarkan keputusan penting menguap tanpa jejak.

## Referensi

1. Nygard, Michael. *"Documenting Architecture Decisions."* Cognitect Blog, 15 November 2011. https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions
2. Wikipedia. *"Architectural Decision."* https://en.wikipedia.org/wiki/Architectural_decision
3. Wikipedia. *"Software Architecture."* https://en.wikipedia.org/wiki/Software_architecture
4. ThoughtWorks. *"Lightweight Architecture Decision Records."* ThoughtWorks Technology Radar. https://www.thoughtworks.com/radar/techniques/lightweight-architecture-decision-records
5. Henderson, Joel Parker. *"Architecture Decision Record (ADR)."* GitHub Repository. https://github.com/joelparkerhenderson/architecture_decision_record
6. Pryce, Nat. *"ADR Tools — Command-line tool for working with Architecture Decision Records."* GitHub Repository. https://github.com/npryce/adr-tools
7. ISO/IEC/IEEE 42010:2011. *"Systems and software engineering — Architecture description."* International Standard for architecture descriptions with dedicated rationale entity.
