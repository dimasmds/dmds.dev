---
title: Kapan Selesai? Sains di Balik Estimasi yang Selalu Terlalu Optimis
date: 2026-12-09
about: Leadership
tags: Engineering Leadership, Planning Fallacy, Estimasi, Engineering Management, Psikologi
---

![Sekumpulan kartu planning poker tergeletak di atas meja, alat estimasi yang populer di tim software](https://commons.wikimedia.org/wiki/Special:FilePath/Planning_poker_deck_Serpro.jpg?width=1200)

*Kredit foto: Rachmaninoff, Wikimedia Commons, CC BY-SA 4.0*

Desember adalah musim spreadsheet. Kolom-kolom tahun depan diisi dengan fitur yang dijanjikan, migrasi yang berkali-kali ditunda, dan target yang diributkan dalam rapat-rapat panjang. Di antara semua itu, ada satu pertanyaan yang muncul di hampir setiap rapat perencanaan dan hampir selalu dijawab salah: kapan selesai?

Pertanyaannya terasa sederhana, dan justru itu masalahnya. Angka yang kita tulis untuk menjawabnya tampak seperti hasil analisis — rincian pekerjaan, dependensi antar tim, pengalaman orang-orangnya. Padahal dalam banyak kasus, angka itu lebih dekat ke harapan yang diberi baju angka. Bukan karena orangnya kurang pintar, tapi karena cara otak manusia memprediksi masa depan memang secara sistematis condong ke sana. Fenomenanya punya nama yang sudah diteliti hampir lima puluh tahun: planning fallacy.

## Datanya dulu: prediksi manusia memang seburuk itu

Eksperimen klasiknya dilakukan Roger Buehler, Dale Griffin, dan Michael Ross tahun 1994. Tiga puluh tujuh mahasiswa psikologi diminta memperkirakan berapa lama skripsi mereka akan selesai. Rata-rata menjawab 33,9 hari. Mereka juga diminta membayangkan dua skenario: "semua berjalan sebaik mungkin" (rata-rata 27,4 hari) dan "semua berjalan seburuk mungkin" (rata-rata 48,6 hari). Lama pengerjaan aktual rata-ratanya 55,5 hari.

Perhatikan angka terakhir. Skenario terburuk yang dibayangkan para mahasiswa masih lebih cepat daripada kenyataan rata-rata. Otak kita bahkan gagal membayangkan kegagalan dengan skala yang benar. Hanya sekitar 30% mahasiswa yang selesai sesuai perkiraan mereka sendiri.

Studi lanjutan dari kelompok riset yang sama memberi data yang lebih menusuk lagi. Mahasiswa diminta memberi tenggat dengan tingkat keyakinan tertentu: kapan mereka 50% yakin proyek pribadi mereka selesai, kapan 75%, kapan 99%. Hasilnya: 13% selesai tepat pada tenggat 50%-nya, 19% pada tenggat 75%-nya, dan pada tenggat yang mereka yakini 99% pasti tercapai — cuma 45% yang benar-benar selesai. Satu dari dua orang gagal memenuhi deadline yang ia yakini hampir pasti terpenuhi.

Ada juga survei pembayar pajak Kanada yang dipublikasikan 1997: mereka mengirim formulir pajak sekitar satu minggu lebih lambat daripada prediksi mereka sendiri — sambil tidak punya ilusi apa pun tentang rekam jejak lampau. Mereka tahu mereka selalu telat tahun-tahun sebelumnya, tapi yakin tahun ini beda. Ini ciri paling menohok dari planning fallacy: kita menyimpan bukti bahwa prediksi kita selalu meleset, lalu tetap merasa prediksi hari ini realistis.

Daniel Kahneman dan Amos Tversky yang pertama menamai fenomena ini pada 1979. Lovallo dan Kahneman kemudian memperluas definisinya di Harvard Business Review (2003): kecenderungan meremehkan waktu, biaya, dan risiko tindakan masa depan, sekaligus melebih-lebihkan manfaatnya. Artinya bias ini bukan cuma soal jadwal. Proyek yang tampak menguntungkan di spreadsheet sering kali tidak menguntungkan di realita karena biaya dan waktunya digambar terlalu kecil sementara manfaatnya digambar terlalu besar — dua kesalahan yang saling menguatkan.

## Dunia software: sama, atau lebih buruk

Seandainya ini cuma masalah mahasiswa skripsi dan formulir pajak, masih bisa dianggap lucu. Tapi data industri software tidak lebih bagus. Review atas survei-survei estimasi effort oleh Moløkken dan Jørgensen (2003) menunjukkan rata-rata overrun sekitar 30% — dan angkanya tidak menurun antar dekade. Sesepuh dan metodologi baru datang silih berganti, story point diperkenalkan, sprint dijalankan, mean-nya bertahan. Optimisme ini punya daya tahan lintas generasi.

Overconfidencenya juga terukur. Jørgensen, Teigen, dan Ribu (2004) menemukan bahwa ketika seorang profesional software 90% yakin usaha aktual akan jatuh di dalam interval minimum-maksimum yang ia berikan, frekuensi kenyataan yang benar-benar jatuh di interval itu cuma 60-70%. Interval kepercayaan kita terlalu sempit untuk kegelapan yang sebenarnya ada di depan.

Lalu ada kerucut ketidakpastian. Riset di industri software menyebut estimasi di awal proyek — sebelum requirement terkumpul — membawa ketidakpastian faktor 4 ke dua arah: usaha aktual bisa empat kali lebih besar atau empat kali lebih kecil dari angka awal. Konsekuensinya pragmatis tapi jarang dihormati: meminta komitmen tanggal yang presisi di awal proyek sama saja meminta cuaca enam bulan ke depan. Bisa dijawab, tapi jangan kaget kalau jawabannya berganti.

Dan ini bukan penyakit khusus software. Riset megaproject Bent Flyvbjerg mendokumentasikan kasus-kasus yang membuat overrun 30% tampak seperti prestasi. Sydney Opera House dianggarkan AU$7 juta dengan target selesai 1963; versi yang diperkecil baru dibuka 1973 dengan biaya AU$102 juta. Bandara Berlin Brandenburg direncanakan buka Oktober 2011 dengan anggaran €2,83 miliar; aktualnya Oktober 2020, mendekati €10 miliar. Teleskop James Webb terbang 14 tahun terlambat dan sekitar US$9 miliar lebih mahal. Flyvbjerg merangkumnya dalam "iron law" miliknya: over budget, over time, under benefits, over and over again. Komunitas programmer punya lelucon untuk hal yang sama — Hofstadter's law: "It always takes longer than you expect, even when you take into account Hofstadter's law." Lelucon rekursif itu, anehnya, adalah pernyataan statistik yang serius.

## Kenapa otak kita begini: dua cara memandang masa depan

Kahneman menceritakan pengalaman paling mengajarnya dalam buku *Thinking, Fast and Slow*. Tahun 1970-an, ia memimpin tim yang ditugaskan pemerintah Israel menyusun kurikulum dan buku teks untuk sekolah menengah. Setelah sekitar setahun bekerja, tim diminta memperkirakan sisa waktu pengerjaan. Jawaban Kahneman: satu setengah sampai dua setengah tahun. Lalu ia menyadari satu-satunya anggota tim yang punya pengalaman menulis buku teks kurikulum sebelumnya belum bicara. Orang itu mengingatkan: tim-tim serupa pada proyek sejenis membutuhkan 7–10 tahun, dan sekitar 40% di antaranya tidak pernah selesai sama sekali. Rapat tetap yakin tim mereka berbeda — materinya sudah setengah jadi, timnya terlatih. Proyek itu akhirnya selesai delapan tahun kemudian.

Dari cerita itu Kahneman membedakan dua cara berpikir. *Inside view*: fokus pada rincian proyek kita sendiri — langkahnya, dependensinya, kemampuan timnya. *Outside view*: mengabaikan dulu keunikan proyek kita dan bertanya, apa yang sebenarnya terjadi pada proyek-proyek serupa? Kesalahan perencanaan bukan karena kita buruk menganalisis, tapi karena memakai analisis yang salah untuk pertanyaan yang salah.

Kenapa inside view selalu menang? Karena merencana artinya mensimulasikan masa depan di kepala, dan simulasi itu condong ke skenario bersih: hari-hari fokus tanpa rapat dadakan, tanpa sakit, tanpa environment yang rusak di tengah jalan, tanpa scope yang ternyata lebih rumit setelah digali. Newby-Clark, Ross, Buehler, Koehler, dan Griffin (2000) menguji ini langsung: peserta diminta menuliskan skenario pesimis secara eksplisit — dan prediksi mereka tidak berubah, karena skenario pesimis dinilai "kurang masuk akal" dibanding skenario optimis. Inilah temuan yang paling tidak nyaman: berusaha membayangkan hal buruk lebih keras itu bukan obatnya. Membayangkan bukan melihat data.

```mermaid
flowchart TB
    subgraph DALAM["Sudut Pandang Dalam - inside view"]
        A["Fokus pada rincian\nproyek kita sendiri"] --> B["Simulasi skenario\nideal di kepala"]
        B --> C["Semakin detail langkahnya\nsemakin terasa yakin"]
        C --> D["Kesimpulan: 3 bulan"]
    end
    subgraph LUAR["Sudut Pandang Luar - outside view"]
        E["Abaikan dulu\nkeunikan proyek kita"] --> F["Kumpulkan proyek serupa\nyang sudah selesai"]
        F --> G["Lihat distribusi\nhasil aktualnya"]
        G --> H["Kesimpulan: 6-12 bulan"]
    end
    D --> I["Jawaban yang sampai\nke rapat perencanaan"]
    H --> I
    style D fill:#f8d7da,stroke:#333,stroke-width:2px
    style H fill:#d4edda,stroke:#2e7d32,stroke-width:2px
```

Ada lapisan sosialnya juga. Eksperimen menemukan bahwa prediksi yang dibuat secara anonim tidak menunjukkan bias optimis — sebagian optimisme adalah tampilan, bukan keyakinan. Orang optimis tampak kompeten; orang hati-hati tampak kurang bersemangat. Ditambah lagi apa yang oleh Jones dan Euske dinamai *strategic misrepresentation*: banyak perencanaan terjadi dalam konteks menawarkan proyek agar disetujui, dan "lebih mudah meminta maaf atas overrun daripada izin untuk memulai dengan angka jujur". Di organisasi mana angka realistis kalah bersaing dengan angka berani di rapat, tekanan seleksi ini bekerja diam-diam — justru mempromosikan para estimator yang paling tidak terkalibrasi.

## Obat yang benar-benar teruji: data, bukan keberanian

Outside view punya versi formalnya: *reference class forecasting*. Kerangka teorinya dari Kahneman dan Tversky; Flyvbjerg bersama konsultan COWI mengubahnya menjadi metode praktis yang dipublikasikan sebagai dokumen panduan resmi Departemen Transportasi Inggris pada 2004 — dan pemakaian praktis pertamanya tercatat pada telaah *business case* trem Edinburgh tahun 2006. Metodenya tiga langkah: identifikasi kelas proyek-proyek serupa yang sudah selesai; bangun distribusi hasil aktualnya; lalu posisikan proyek baru di dalam distribusi itu. Perhatikan langkah pertama: kuncinya bukan "berpikir lebih keras tentang proyekmu".

Untuk tim engineering, kelas referensi paling jujur adalah pekerjaan tim itu sendiri. Literatur estimasi software menyimpulkan hal yang mengejutkan bagi banyak orang: estimasi pakar rata-rata setidaknya seakurat model formal — asalkan dibandingkan dengan data historis organisasi sendiri. Model yang tidak dikalibrasi dengan konteks lokal justru bisa jauh meleset. Kalimat kuncinya sederhana: data historis sendiri itu krusial. Tim yang mencatat estimasi vs aktual untuk setiap epic dan story sedang membangun mesin pengoreksi bias secara gratis.

Agile sebenarnya sudah lama punya versi kasarnya: velocity. Asumsi bahwa tim pekan ini akan mirip dengan tim pekan lalu — "yesterday's weather" — adalah reference class forecasting yang tidak pernah menyebut namanya. Yang sering putus adalah kelanjutannya: velocity dipakai untuk meramal sprint depan, tapi begitu pindah ke pertanyaan roadmap enam bulan, banyak organisasi kembali ke feeling dan angka bulat.

```mermaid
flowchart LR
    A["Pekerjaan baru masuk"] --> B["Cari pekerjaan serupa\nyang pernah dikerjakan tim"]
    B --> C["Hitung distribusi durasi\naktual: P50, P80, P95"]
    C --> D["Posisikan pekerjaan baru\ndi dalam distribusi itu"]
    D --> E["Jawab dengan rentang\ndan probabilitas"]
    E --> F["Catat estimasi vs aktual\nsebagai data baru"]
    F --> B
    style C fill:#fff3cd,stroke:#856404,stroke-width:2px
    style E fill:#d4edda,stroke:#2e7d32,stroke-width:2px
```

## Yang berubah kalau Anda yang memimpin rapatnya

Kebiasaan pertama: jawab "kapan selesai?" dengan forecast, bukan janji. Bentuknya rentang plus probabilitas — "80% kemungkinan rilis di kuartal kedua; sisanya mundur ke kuartal ketiga kalau ada kejutan di migrasi database". Angka tunggal menipu dua arah sekaligus: terlalu presisi tentang masa depan, dan menghapus informasi risiko yang sebenarnya sudah kita tahu ada.

![Tim sedang melakukan sesi perencanaan di depan papan berisi catatan tempel](https://commons.wikimedia.org/wiki/Special:FilePath/Wiki_Education_Foundation_February_2015_planning_sprint_01.jpg?width=1200)

*Kredit foto: Wiki Education Foundation, Wikimedia Commons, CC BY-SA 4.0*

Kedua: pasang komitmen di tempat yang tepat pada kerucut ketidakpastian. Saat estimasi masih membawa rentang 0,25x sampai 4x, yang bisa dijanjikan dengan muka lurus cuma milestone dan re-forecast terjadwal, bukan tanggal rilis final. Komitmen itu mahal; belanjakan untuk scope kecil yang sudah pernah dikerjakan sejenisnya dan sudah di dekat realisasi. Re-estimasi di tengah jalan bukan pengkhianatan — itu informasi baru yang masuk, dan cara organisasi meresponsnya menentukan apakah estimator jujur berani bertahan.

Ketiga: pisahkan tiga kata yang sering dicampur aduk dalam satu kalimat — target (aspirasi), estimasi (forecast berbasis data), dan komitmen (janji yang punya konsekuensi). Roadmap yang sehat menulis ketiganya secara berbeda dan tidak membiarkan satu kata menyamar jadi kata lain.

Dan ketika proyek sudah terlambat, satu refleks klasik perlu dicek sebelum dieksekusi: menambah orang. Fred Brooks menamainya dari pengalamannya mengelola pengembangan OS/360 di *The Mythical Man-Month*: menambah orang ke proyek yang terlambat cenderung membuatnya makin terlambat, karena biaya onboarding, komunikasi, dan transfer konteks mengejar produktivitas yang diharapkan. Rencana yang tidak menyediakan ruang untuk kurva belajar orang baru sedang mengulang planning fallacy di level manajerial — lengkap dengan simulasi bersih di kepala sang manajer.

## Penutup

Bulan Desember, spreadsheet dibuka, dan kolom "kapan selesai?" menunggu diisi. Saya sudah cukup banyak kali melihat angka di kolom itu ditulis dengan keberanian, lalu dipertahankan dengan keberanian, lalu dijelaskan kegagalannya juga dengan keberanian — sebelum akhirnya ditulis ulang di spreadsheet berikutnya dengan keberanian baru.

Estimasi bukan ukuran kemampuan tim; ia adalah pengukuran ketidakpastian. Pertanyaan yang layak dijawab bukan "berapa angka yang paling meyakinkan", melainkan "berapa yang kita tahu, berapa yang belum, dan kapan pengetahuan itu bertambah". Tim yang menjawab "kami tidak tahu pasti — ini distribusinya, ini pemicu risikonya, dan pada titik ini kejelasannya akan membaik" bukan tim yang lemah. Justru mereka yang paling mungkin menepati apa yang mereka tulis di spreadsheet tahun depan.

## Referensi

1. Buehler, R., Griffin, D., & Ross, M. (1994). Exploring the "planning fallacy": Why people underestimate their task completion times. *Journal of Personality and Social Psychology*, 67(3), 366–381. https://doi.org/10.1037/0022-3514.67.3.366
2. Newby-Clark, I. R., Ross, M., Buehler, R., Koehler, D. J., & Griffin, D. (2000). People focus on optimistic scenarios and disregard pessimistic scenarios while predicting task completion times. *Journal of Experimental Psychology: Applied*, 6(3), 171–182. PMID: 11014050.
3. Lovallo, D., & Kahneman, D. (2003). Delusions of Success: How Optimism Undermines Executives' Decisions. *Harvard Business Review*, 81(7), 56–63.
4. Moløkken, K., & Jørgensen, M. (2003). A review of software surveys on software effort estimation. *Proceedings of the 2003 International Symposium on Empirical Software Engineering (ISESE 2003)*, 223–230. https://doi.org/10.1109/ISESE.2003.1237981
5. Jørgensen, M., Teigen, K. H., & Ribu, K. (2004). Better sure than safe? Over-confidence in judgement based software development effort prediction intervals. *Journal of Systems and Software*, 70(1–2), 79–93. https://doi.org/10.1016/S0164-1212(02)00160-7
6. Kahneman, D. (2011). *Thinking, Fast and Slow*. Farrar, Straus and Giroux — khususnya bab "The Outside View".
7. Flyvbjerg, B., & Gardner, D. (2023). *How Big Things Get Done*. Currency / Penguin Random House.
8. Wikipedia: "Planning fallacy", "Reference class forecasting", "Cone of uncertainty", dan "Software development effort estimation" (diakses Desember 2026). https://en.wikipedia.org/wiki/Planning_fallacy
