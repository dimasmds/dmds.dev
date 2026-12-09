import {
  FaGithub,
  FaLinkedin,
  FaCode,
  FaAws,
  FaChrome,
  FaGraduationCap,
  FaGithubAlt,
  FaReact,
  FaNodeJs,
} from 'react-icons/fa';

export const navigation = {
  title: '',
  menus: [
    {
      name: 'home',
      url: '/',
    },
    {
      name: 'notebooks',
      url: '/notebooks',
    },
    {
      name: 'talks',
      url: '/talks',
    },
    {
      name: 'about',
      url: '/about',
    },
  ],
};

export const personalInformation = {
  name: 'Dimas Maulana Dwi Saputra',
  description: `
Hi there! 👋

Welcome to my profile. Nice to meet you! My name is Dimas, I'm an independent Software Engineer with 5+ years of experience. I'm doing my best to make high-quality content for Dicoding Academy. I have contributed to many courses with more than 100K students enrolled. My passion in the engineering world is web development and software testing. Also, I'm a long-live learner in the Software Architecture field.

Apart from the engineering world, I am passionate about music and history. In the slack time, I read a lot of historical facts while listening to music.
  `,
  mention: 'dimasmds',
  location: 'Bandung',
  currentJob: {
    role: 'Engineering Manager',
    at: 'Dicoding',
  },
  pictureUrl: '/assets/images/profile.jpg',
};

export const tags = [
  {
    name: 'Software Engineer',
    icon: FaCode,
  },
  {
    name: 'AWS Certified',
    icon: FaAws,
  },
  {
    name: 'Web Developer',
    icon: FaChrome,
  },
  {
    name: '5+ years experience',
    icon: FaGraduationCap,
  },
  {
    name: 'Github Star',
    icon: FaGithubAlt,
  },
  {
    name: 'React Developer',
    icon: FaReact,
  },
  {
    name: 'Node.js',
    icon: FaNodeJs,
  },
];

export const socialMedias = [
  {
    name: 'Github',
    url: 'https://github.com/dimasmds',
    icon: FaGithub,
  },
  {
    name: 'LinkedIn',
    url: 'https://www.linkedin.com/in/dimasmds/',
    icon: FaLinkedin,
  },
];

export const techStack = {
  'Cloud Storage': [
    {
      name: 'Amazon S3',
      icon: '/assets/images/icons/tech-stack/amazon-s3.png',
    },
  ],
  'State Management': [
    {
      name: 'Redux',
      icon: '/assets/images/icons/tech-stack/redux.png',
    },
  ],
  'Code Review': [
    {
      name: 'ESLint',
      icon: '/assets/images/icons/tech-stack/eslint.png',
    },
  ],
  'JavaScript Testing': [
    {
      name: 'Jest',
      icon: '/assets/images/icons/tech-stack/jest.png',
    },
    {
      name: 'Jasmine',
      icon: '/assets/images/icons/tech-stack/jasmine.png',
    },
  ],
  IDE: [
    {
      name: 'VSCode',
      icon: '/assets/images/icons/tech-stack/vscode.png',
    },
    {
      name: 'WebStorm',
      icon: '/assets/images/icons/tech-stack/webstorm.png',
    },
  ],
  'API Tools': [
    {
      name: 'Amazon API Gateway',
      icon: '/assets/images/icons/tech-stack/amazon-api-gateway.png',
    },
  ],
  'Mobile Development': [
    {
      name: 'React Native',
      icon: '/assets/images/icons/tech-stack/react-native.png',
    },
    {
      name: 'Android Native',
      icon: '/assets/images/icons/tech-stack/android-native.png',
    },
  ],
  'In-Memory Database': [
    {
      name: 'Redis',
      icon: '/assets/images/icons/tech-stack/redis.png',
    },
  ],
  'Web Server': [
    {
      name: 'nginx',
      icon: '/assets/images/icons/tech-stack/nginx.png',
    },
  ],
  'Frameworks (Full Stack)': [
    {
      name: 'Next.js',
      icon: '/assets/images/icons/tech-stack/nextjs.png',
    },
    {
      name: 'Node.js',
      icon: '/assets/images/icons/tech-stack/nodejs.png',
    },
  ],
  Languages: [
    {
      name: 'JavaScript',
      icon: '/assets/images/icons/tech-stack/javascript.png',
    },
    {
      name: 'Kotlin',
      icon: '/assets/images/icons/tech-stack/kotlin.png',
    },
  ],
  'Task Processing': [
    {
      name: 'AWS Lambda',
      icon: '/assets/images/icons/tech-stack/aws-lambda.png',
    },
    {
      name: 'Serverless Framework',
      icon: '/assets/images/icons/tech-stack/serverless.png',
    },
  ],
  'Static Web Hosting': [
    {
      name: 'Netlify',
      icon: '/assets/images/icons/tech-stack/netlify.png',
    },
  ],
  'Virtual Machine Platforms': [
    {
      name: 'Docker',
      icon: '/assets/images/icons/tech-stack/docker.png',
    },
  ],
  'NoSQL Database': [
    {
      name: 'DynamoDB',
      icon: '/assets/images/icons/tech-stack/dynamodb.png',
    },
  ],
  Databases: [
    {
      name: 'PostgreSQL',
      icon: '/assets/images/icons/tech-stack/postgresql.png',
    },
  ],
  'Message Queue': [
    {
      name: 'RabbitMQ',
      icon: '/assets/images/icons/tech-stack/rabbitmq.png',
    },
  ],
  'Build Tools': [
    {
      name: 'Webpack',
      icon: '/assets/images/icons/tech-stack/webpack.png',
    },
  ],
  'Templating Languages': [
    {
      name: 'TypeScript',
      icon: '/assets/images/icons/tech-stack/typescript.png',
    },
  ],
  Microframeworks: [
    {
      name: 'Hapi',
      icon: '/assets/images/icons/tech-stack/hapi.png',
    },
  ],
  'JavaScript UI': [
    {
      name: 'React',
      icon: '/assets/images/icons/tech-stack/react.png',
    },
  ],
};

export const workHistories = [
  {
    name: 'Engineering Manager',
    company: 'Dicoding',
    logo: '/assets/images/icons/company/dicoding.png',
    startDate: '2025-11-01',
    endDate: null,
  },
  {
    name: 'Lead Web and Cloud Curriculum',
    company: 'Dicoding',
    logo: '/assets/images/icons/company/dicoding.png',
    startDate: '2022-01-01',
    endDate: '2025-10-31',
  },
  {
    name: 'Web Curriculum Developer',
    company: 'Dicoding',
    logo: '/assets/images/icons/company/dicoding.png',
    startDate: '2019-09-01',
    endDate: '2022-01-01',
  },
  {
    name: 'Submission Project Reviewer',
    company: 'Dicoding',
    logo: '/assets/images/icons/company/dicoding.png',
    startDate: '2019-02-01',
    endDate: '2019-08-31',
  },
];

export const credentials = {};

export const techTalks = [
  {
    title: 'AWS X Dicoding LIVE : Storage dan Database di AWS',
    videoId: 'eaSoKJJ67yE',
  },
  {
    title: 'Web Developer From Zero to Hero',
    videoId: 'LTIaYXvz__4',
  },
  {
    title: 'AWS X Dicoding LIVE: Automation on AWS',
    videoId: 'NC8TswA7PiM',
  },
  {
    title: 'Dicoding Developer Coaching #56: Back-End | Pengenalan Bahasa Pemrograman JavaScript',
    videoId: 'axFB3XOE_y8',
  },
  {
    title: 'Dicoding Dev Coaching #60: Back-End | Mengenal Operator, Control Flow, dan Perulangan di JavaScript',
    videoId: 'FaWGkWB59vA',
  },
  {
    title: 'Dicoding Developer Coaching #62 : Back-End | Object, Array, Map, dan Sets di JavaScript',
    videoId: 'YjSPw9aZFZg',
  },
  {
    title: 'Dicoding Developer Coaching #70 : Back-End | Package Manager di JavaScript',
    videoId: '_GYr7G7NCKE',
  },
  {
    title: 'Dicoding Developer Coaching #76 : Back-End | JavaScript Concurrency',
    videoId: 'QyXqZqJhInc',
  },
  {
    title: 'Dicoding Developer Coaching #78 : Back-End | Menulis Unit Testing di JavaScript',
    videoId: 'UdQpwR1ub7E',
  },
  {
    title: 'AWS x Dicoding LIVE : "Agile vs DevOps"',
    videoId: 'mo391NjVx4U',
  },
  {
    title: 'Developer Coaching #83 : Back-End | Ketahui Node.js API yang Penting untuk Pengembangan Back-End',
    videoId: 'sDXZqe2rGuM',
  },
  {
    title: 'Dicoding Developer Coaching #86 : Back-End | Membuat HTTP Server dengan Node.js',
    videoId: 'GaWlgj6QrP8',
  },
  {
    title: 'Dicoding Developer Coaching #91: Back-End | Membuat HTTP Server di berbagai Framework Node.js',
    videoId: 'Y2EV1vRBE3A',
  },
  {
    title: 'Dicoding Developer Coaching #92 : Back-End | Deploy Aplikasi Node.js di AWS',
    videoId: '9QzA1rULMQo',
  },
  {
    title: 'AWS x Dicoding LIVE : "Serverless Microservices, Container, dan Orchestration"',
    videoId: 'PbZyl4IE35M',
  },
  {
    title: 'Dicoding Developer Coaching #99 : Back-End | Automation Testing dengan Postman',
    videoId: '7ao-9pWDRUs',
  },
  {
    title: 'Dicoding Developer Coaching #100 | Special Episode',
    videoId: '5HAu7hJ3oYY',
  },
  {
    title: 'Dicoding Developer Coaching #101: Back-End | Hapi Plugin dan Data Validation',
    videoId: 'zwN3NRPlrsI',
  },
  {
    title: '#DevCoach 175: React | Kenalan dengan React: UI Web Masa Kini!',
    videoId: '-0kstDNdhA8',
  },
  {
    title: '#DevCoach 178: React | Teknik React Menghidupkan UI dengan State',
    videoId: 'ltOervtEmHc',
  },
  {
    title: '#DevCoach 193: React | Hooks Mengubah Segalanya!',
    videoId: 'gtQ_QqC7vfQ',
  },
  {
    title: '#DevCoach 189: React | Kenalan dengan Lifecycle Component',
    videoId: 'icsirDtMu1o',
  },
  {
    title: 'DevCoach 210: React | JANGAN LANGSUNG RTK! Pahami Dulu Redux Fundamental Di Sini.',
    videoId: 'Wb5WxpFguVg',
  },
  {
    title: 'DevCoach 212: New Course | Belajar Pemrograman Rust untuk Pemula',
    videoId: 'KOK0qGasby0',
  },
  {
    title: 'Baparekraf Developer Day 2021',
    videoId: 'VXFvAthCSqQ',
  },
  {
    title: 'Baparekraf Developer Day 2022',
    videoId: 'W5soN70ajb0',
  },
  {
    title: 'Baparekraf Developer Day 2023',
    videoId: 'aLCc9XG-Uqk',
  },
  {
    title: 'Back End Track - BDD 2024',
    videoId: 'zlfGihNfRSo',
  },
];

export const notebooks = [
  {
    slug: 'kapan-selesai-planning-fallacy-dan-sains-estimasi-software',
    title: 'Kapan Selesai? Sains di Balik Estimasi yang Selalu Terlalu Optimis',
    tags: ['Engineering Leadership', 'Planning Fallacy', 'Estimasi', 'Engineering Management', 'Psikologi'],
    date: '2026-12-09',
    content: '/contents/notebooks/26/12/09_01.md',
  },
  {
    slug: 'syukur-bukan-perasaan-tapi-pekerjaan',
    title: 'Syukur Bukan Perasaan, Tapi Pekerjaan: Dari Kitab Ihya ke Lab Psikologi',
    tags: ['Islami', 'Syukur', 'Psikologi', 'Gratitude', 'Spiritual'],
    date: '2026-12-04',
    content: '/contents/notebooks/26/12/04_01.md',
  },
  {
    slug: 'seratus-pertanyaan-sebelum-tidur-sains-di-balik-fase-kenapa-anak',
    title: 'Seratus Pertanyaan Sebelum Tidur: Sains di Balik Fase "Kenapa" pada Anak',
    tags: ['Parenting', 'Psikologi Anak', 'Rasa Ingin Tahu', 'Fatherhood', 'Sains'],
    date: '2026-11-29',
    content: '/contents/notebooks/26/11/29_01.md',
  },
  {
    slug: 'lebih-cepat-kalau-saya-sendiri-sains-di-balik-anak-dan-pekerjaan-rumah',
    title: 'Lebih Cepat Kalau Saya Sendiri: Sains di Balik Anak dan Pekerjaan Rumah',
    tags: ['Parenting', 'Pekerjaan Rumah', 'Psikologi Anak', 'Fatherhood', 'Sains'],
    date: '2026-11-22',
    content: '/contents/notebooks/26/11/22_01.md',
  },
  {
    slug: 'percaya-diri-bukan-akurat-sains-wawancara-terstruktur',
    title: 'Percaya Diri Bukan Berarti Akurat: Sains di Balik Wawancara Kerja Terstruktur',
    tags: ['Engineering Leadership', 'Hiring', 'Structured Interview', 'Recruitment', 'Engineering Management'],
    date: '2026-11-18',
    content: '/contents/notebooks/26/11/18_01.md',
  },
  {
    slug: 'webgpu-ai-on-device-di-dalam-tab',
    title: 'AI di Dalam Tab: WebGPU dan Gelombang Inference On-Device di Browser',
    tags: ['Tech', 'WebGPU', 'AI', 'Web Development', 'On-Device AI'],
    date: '2026-11-16',
    content: '/contents/notebooks/26/11/16_01.md',
  },
  {
    slug: 'anak-yang-boleh-jatuh-sains-di-balik-permainan-berisiko',
    title: 'Anak yang Boleh Jatuh: Sains di Balik Permainan Berisiko',
    tags: ['Parenting', 'Perkembangan Anak', 'Risky Play', 'Psikologi Anak'],
    date: '2026-11-15',
    content: '/contents/notebooks/26/11/15_01.md',
  },
  {
    slug: 'satu-rapat-sore-yang-hilang-jadwal-maker-vs-jadwal-manajer',
    title: 'Satu Rapat, Sore yang Hilang: Jadwal Maker vs Jadwal Manajer',
    tags: ['Engineering Leadership', 'Manajemen Waktu', 'Produktivitas'],
    date: '2026-11-11',
    content: '/contents/notebooks/26/11/11_01.md',
  },
  {
    slug: 'local-first-software-aplikasi-cepat-yang-tidak-takut-koneksi-putus',
    title: 'Local-First Software: Aplikasi Cepat yang Tidak Takut Koneksi Putus',
    tags: ['Software Architecture', 'Web Development', 'Local-First', 'CRDT'],
    date: '2026-11-09',
    content: '/contents/notebooks/26/11/09_01.md',
  },
  {
    slug: 'dua-jam-di-bawah-langit-epidemi-miopi-dan-sains-cahaya-untuk-mata-anak',
    title: 'Dua Jam di Bawah Langit: Epidemi Miopi dan Sains Cahaya untuk Mata Anak',
    tags: ['Parenting', 'Kesehatan Anak', 'Sains', 'Miopi'],
    date: '2026-11-08',
    content: '/contents/notebooks/26/11/08_01.md',
  },
  {
    slug: 'puasa-bukan-diet-autophagi-dan-sains-lapar-terjadwal',
    title: 'Puasa Bukan Diet: Autophagi, Jendela Waktu, dan Sains di Balik Lapar yang Terjadwal',
    tags: ['Islami', 'Puasa', 'Kesehatan', 'Sains', 'Autophagi'],
    date: '2026-11-06',
    content: '/contents/notebooks/26/11/06_01.md',
  },
  {
    slug: 'paradoks-tim-terbaik-psychological-safety-dan-blameless-postmortem',
    title: 'Paradoks Tim Terbaik: Mengapa Tim yang Sehat Justru Paling Banyak Melaporkan Kesalahan',
    tags: ['Engineering Leadership', 'Psychological Safety', 'Blameless Postmortem', 'Incident Management'],
    date: '2026-10-28',
    content: '/contents/notebooks/26/10/28_01.md',
  },
  {
    slug: 'proyek-konstruksi-tengah-malam-sains-tidur-anak',
    title: 'Proyek Konstruksi Tengah Malam: Apa yang Sebenarnya Dibangun Otak Saat Anak Tidur',
    tags: ['Parenting', 'Tidur', 'Perkembangan Anak', 'Neurosains'],
    date: '2026-10-25',
    content: '/contents/notebooks/26/10/25_01.md',
  },
  {
    slug: 'prinsip-peter-tangga-karier-yang-bercabang',
    title: 'Prinsip Peter dan Tangga Karier yang Bercabang: Mengapa Engineer Terbaik Tidak Harus Jadi Manager',
    tags: ['Engineering Leadership', 'Prinsip Peter', 'Career Ladder', 'Engineering Management', 'Staff Engineer'],
    date: '2026-10-21',
    content: '/contents/notebooks/26/10/21_01.md',
  },
  {
    slug: 'ghibah-dan-sains-gosip',
    title: 'Ghibah dan Sains Gosip: 52 Menit Sehari yang Tidak Kita Sadari',
    tags: ['Islami', 'Psikologi', 'Akhlaq', 'Komunikasi'],
    date: '2026-10-16',
    content: '/contents/notebooks/26/10/16_01.md',
  },
  {
    slug: 'ruang-kosong-yang-subur-mengapa-anak-perlu-bosan',
    title: 'Ruang Kosong yang Subur: Mengapa Anak Perlu Bosan',
    tags: ['Parenting', 'Psikologi Anak', 'Kreativitas', 'Fatherhood'],
    date: '2026-10-11',
    content: '/contents/notebooks/26/10/11_01.md',
  },
  {
    slug: 'ikhlas-riya-dan-sains-motivasi-intrinsik',
    title: 'Ikhlas dan Riya: Ketika Sorotan Menulis Ulang Alasan Kita Berbuat',
    tags: ['Islami', 'Ikhlas', 'Psikologi', 'Motivasi'],
    date: '2026-10-09',
    content: '/contents/notebooks/26/10/09_01.md',
  },
  {
    slug: 'sejuta-kata-sebelum-sekolah-sains-membacakan-buku-untuk-anak',
    title: 'Sejuta Kata Sebelum Sekolah: Sains di Balik Membacakan Buku untuk Anak',
    tags: ['Parenting', 'Psikologi Anak', 'Fatherhood', 'Literasi'],
    date: '2026-10-04',
    content: '/contents/notebooks/26/10/04_01.md',
  },
  {
    slug: 'sedekah-tidak-mengurangi-harta-sains-dibalik-kebahagiaan-berbagi',
    title: 'Sedekah Tidak Mengurangi Harta — dan Sains Psikologi Ternyata Setuju',
    tags: ['Islami', 'Sedekah', 'Psikologi'],
    date: '2026-10-02',
    content: '/contents/notebooks/26/10/02_01.md',
  },
  {
    slug: 'ai-amplifier-bukan-penyelamat-memimpin-tim-engineering-di-era-ai',
    title: 'Amplifier, Bukan Penyelamat: Memimpin Tim Engineering di Era AI Menulis Kode',
    tags: ['Engineering Leadership', 'AI', 'Engineering Management', 'Developer Productivity', 'Team Management'],
    date: '2026-09-30',
    content: '/contents/notebooks/26/09/30_01.md',
  },
  {
    slug: 'marshmallow-test-yang-goyah-kesabaran-anak-tumbuh-dari-kepercayaan-bukan-tekad',
    title: 'Marshmallow Test yang Goyah: Kesabaran Anak Tumbuh dari Kepercayaan, Bukan Sekadar Tekad',
    tags: ['Parenting', 'Psikologi Anak', 'Fatherhood', 'Sains'],
    date: '2026-09-27',
    content: '/contents/notebooks/26/09/27_01.md',
  },
  {
    slug: 'bohong-pertama-anak-tanda-perkembangan-yang-sering-disalahpahami',
    title: 'Bohong Pertama Anak: Tanda Perkembangan yang Sering Disalahpahami',
    tags: ['Parenting', 'Psikologi Anak', 'Fatherhood', 'Perkembangan Kognitif'],
    date: '2026-09-13',
    content: '/contents/notebooks/26/09/13_01.md',
  },
  {
    slug: 'menyambung-yang-terputus-silaturahmi-dan-epidemi-kesepian',
    title: 'Menyambung yang Terputus: Silaturahmi di Tengah Epidemi Kesepian',
    tags: ['Islami', 'Silaturahmi', 'Kesehatan Mental', 'Psikologi'],
    date: '2026-09-11',
    content: '/contents/notebooks/26/09/11_01.md',
  },
  {
    slug: 'ketika-node-js-belajar-membaca-typescript-type-stripping-dan-akhir-zaman-ts-node',
    title: 'Ketika Node.js Belajar Membaca TypeScript: Type Stripping dan Akhir Zaman ts-node',
    tags: ['Tech', 'Node.js', 'TypeScript', 'JavaScript', 'Web Development'],
    date: '2026-08-31',
    content: '/contents/notebooks/26/08/31_01.md',
  },
  {
    slug: 'efek-mozart-yang-runtuh-lullaby-yang-bertahan',
    title: 'Efek Mozart yang Runtuh, Lullaby yang Bertahan: Sains Musik untuk Anak',
    tags: ['Parenting', 'Musik', 'Psikologi Perkembangan', 'Sains'],
    date: '2026-08-30',
    content: '/contents/notebooks/26/08/30_01.md',
  },
  {
    slug: 'anak-dua-bahasa-sains-dibalik-mitos-bilingualisme',
    title: 'Anak Dua Bahasa: Sains di Balik Mitos Bilingualisme',
    tags: ['Parenting', 'Bilingual', 'Perkembangan Bahasa', 'Fatherhood'],
    date: '2026-08-23',
    content: '/contents/notebooks/26/08/23_01.md',
  },
  {
    slug: 'menghitung-diri-sebelum-dihitung-muhasabah-dan-sains-refleksi',
    title: 'Menghitung Diri Sebelum Dihitung: Muhasabah, Retrospektif, dan Sains Refleksi',
    tags: ['Islami', 'Muhasabah', 'Psikologi', 'Spiritual'],
    date: '2026-08-21',
    content: '/contents/notebooks/26/08/21_01.md',
  },
  {
    slug: 'kecepatan-sebagai-fitur-ketika-tooling-javascript-ditulis-ulang-dalam-rust-dan-go',
    title: 'Kecepatan sebagai Fitur: Ketika Tooling JavaScript Ditulis Ulang dalam Rust dan Go',
    tags: ['Tech', 'JavaScript', 'Rust', 'Vite', 'Web Development'],
    date: '2026-08-17',
    content: '/contents/notebooks/26/08/17_01.md',
  },
  {
    slug: 'childhood-amnesia-ilmu-di-balik-kenangan-yang-hilang',
    title: 'Childhood Amnesia: Ilmu di Balik Kenangan Masa Kecil yang Hilang',
    tags: ['Parenting', 'Psikologi Perkembangan', 'Neurosains'],
    date: '2026-08-16',
    content: '/contents/notebooks/26/08/16_01.md',
  },
  {
    slug: 'qanaah-dan-hedonic-treadmill-mengapa-rasa-sudah-cukup-selalu-berpindah',
    title: 'Qana\'ah dan Hedonic Treadmill: Mengapa Rasa "Sudah Cukup" Selalu Berpindah',
    tags: ['Islami', 'Qanaah', 'Psikologi'],
    date: '2026-08-14',
    content: '/contents/notebooks/26/08/14_01.md',
  },
  {
    slug: 'signals-primitive-reactivity-yang-diam-diam-menyatukan-frontend-javascript',
    title: 'Signals: Primitive Reactivity yang Diam-diam Menyatukan Frontend JavaScript',
    tags: ['JavaScript', 'Signals', 'Reactivity', 'Frontend', 'Web Development'],
    date: '2026-08-10',
    content: '/contents/notebooks/26/08/10_01.md',
  },
  {
    slug: 'serve-and-return-sains-di-balik-interaksi-yang-membangun-otak-anak',
    title: 'Serve and Return: Sains di Balik Interaksi yang Membangun Otak Anak',
    tags: ['Parenting', 'Neuroscience', 'Brain Development', 'Fatherhood'],
    date: '2026-07-26',
    content: '/contents/notebooks/26/07/26_01.md',
  },
  {
    slug: 'pujian-yang-menjadi-jebakan-growth-mindset-dan-cara-memuji-anak-yang-tepat',
    title: 'Pujian yang Menjadi Jebakan: Growth Mindset dan Cara Memuji Anak yang Tepat',
    tags: ['Parenting', 'Growth Mindset', 'Psikologi Anak', 'Fatherhood'],
    date: '2026-07-12',
    content: '/contents/notebooks/26/07/12_01.md',
  },
  {
    slug: 'barakah-dalam-waktu-ketika-kehadiran-mengalahkan-jumlah-jam',
    title: 'Barakah dalam Waktu: Ketika Kehadiran Mengalahkan Jumlah Jam',
    tags: ['Islami', 'Barakah', 'Produktivitas', 'Spiritual', 'Time Management'],
    date: '2026-07-10',
    content: '/contents/notebooks/26/07/10_01.md',
  },
  {
    slug: 'team-topologies-mengapa-struktur-tim-menentukan-software-yang-dibangun',
    title: 'Team Topologies: Mengapa Struktur Tim Menentukan Software yang Dibangun',
    tags: ['Engineering Leadership', 'Team Topologies', 'Cognitive Load', 'Conway\'s Law', 'Organizational Design'],
    date: '2026-07-01',
    content: '/contents/notebooks/26/07/01_01.md',
  },
  {
    slug: 'react-compiler-akhir-dari-manual-memoization-dan-awal-optimasi-otomatis',
    title: 'React Compiler: Akhir dari Manual Memoization dan Awal Optimasi Otomatis',
    tags: ['React', 'React Compiler', 'Frontend', 'Web Development', 'Performance'],
    date: '2026-06-30',
    content: '/contents/notebooks/26/06/30_01.md',
  },
  {
    slug: 'htmx-kembali-ke-html-ketika-kompleksitas-javascript-mencapai-batas',
    title: 'htmx: Kembali ke HTML Ketika Kompleksitas JavaScript Mencapai Batas',
    tags: ['htmx', 'Frontend', 'Web Development', 'Software Architecture', 'Hypermedia'],
    date: '2026-06-22',
    content: '/contents/notebooks/26/06/22_01.md',
  },
  {
    slug: 'memasang-claude-code-cli-di-macos-tutorial-lengkap',
    title: 'Memasang Claude Code CLI di macOS: Tutorial Lengkap dari Nol',
    tags: ['AI', 'Claude Code', 'Tutorial', 'macOS', 'Developer Tools'],
    date: '2026-06-18',
    content: '/contents/notebooks/26/06/18_01.md',
  },
  {
    slug: 'mcp-model-context-protocol-usb-c-untuk-ai-panduan-belajar-mandiri',
    title: 'MCP (Model Context Protocol): USB-C untuk AI—Panduan Belajar Mandiri',
    tags: ['AI', 'Model Context Protocol', 'Learning Design', 'Produktivitas'],
    date: '2026-06-16',
    content: '/contents/notebooks/26/06/16_01.md',
  },
  {
    slug: 'tegas-bukan-keras-empat-gaya-pengasuhan-dari-penelitian-diana-baumrind',
    title: 'Tegas Bukan Keras: Empat Gaya Pengasuhan dari Penelitian Diana Baumrind',
    tags: ['Parenting', 'Psikologi Anak', 'Fatherhood', 'Parenting Styles'],
    date: '2026-06-14',
    content: '/contents/notebooks/26/06/14_01.md',
  },
  {
    slug: 'tawakkal-bukan-pasrah-ketika-ikhtiar-dan-penyerahan-diri-berjalan-bersama',
    title: 'Tawakkal Bukan Pasrah: Ketika Ikhtiar dan Penyerahan Diri Berjalan Bersama',
    tags: ['Islami', 'Tawakkal', 'Psikologi', 'Spiritual'],
    date: '2026-06-12',
    content: '/contents/notebooks/26/06/12_01.md',
  },
  {
    slug: 'architecture-decision-records-mengapa-tim-anda-perlu-mendokumentasikan-why-bukan-hanya-what',
    title: 'Architecture Decision Records: Mengapa Tim Anda Perlu Mendokumentasikan "Why", Bukan Hanya "What"',
    tags: ['Engineering Leadership', 'Software Architecture', 'ADR', 'Team Management'],
    date: '2026-06-10',
    content: '/contents/notebooks/26/06/10_01.md',
  },
  {
    slug: 'bermain-bukan-buang-waktu-sains-di-balik-pentingnya-play-untuk-perkembangan-anak',
    title: 'Bermain Bukan Buang Waktu: Sains di Balik Pentingnya Play untuk Perkembangan Anak',
    tags: ['Parenting', 'Psikologi Anak', 'Play', 'Fatherhood'],
    date: '2026-06-07',
    content: '/contents/notebooks/26/06/07_01.md',
  },
  {
    slug: 'sabar-dan-sains-mengapa-islam-sudah-mengajarkan-resiliensi-jauh-sebelum-psikologi-menemukannya',
    title: 'Sabar dan Sains: Mengapa Islam Sudah Mengajarkan Resiliensi Jauh Sebelum Psikologi Menemukannya',
    tags: ['Islami', 'Psikologi', 'Resiliensi', 'Sabar'],
    date: '2026-06-05',
    content: '/contents/notebooks/26/06/05_01.md',
  },
  {
    slug: 'deno-2-8-dari-eksperimen-menjadi-pesaing-serius-nodejs',
    title: 'Deno 2.8: Dari Eksperimen Menjadi Pesaing Serius Node.js',
    tags: ['JavaScript', 'Deno', 'Node.js', 'Web Development'],
    date: '2026-06-01',
    content: '/contents/notebooks/26/06/01_01.md',
  },
  {
    slug: 'parental-burnout-ketika-kelelahan-bukan-sekadar-lelah',
    title: 'Parental Burnout: Ketika Kelelahan Bukan Sekadar Lelah',
    tags: ['Parenting', 'Psikologi', 'Burnout', 'Fatherhood'],
    date: '2026-05-31',
    content: '/contents/notebooks/26/05/31_01.md',
  },
  {
    slug: 'emotion-coaching-mengapa-cara-kita-merespons-emosi-anak-lebih-penting-dari-masalahnya',
    title: 'Emotion Coaching: Mengapa Cara Kita Merespons Emosi Anak Lebih Penting dari Masalahnya',
    tags: ['Parenting', 'Psikologi Anak', 'Emotion Coaching', 'Fatherhood'],
    date: '2026-05-24',
    content: '/contents/notebooks/26/05/24_01.md',
  },
  {
    slug: '90-hari-pertama-engineer-baru-mengapa-onboarding-menentukan-masa-depan-tim',
    title: '90 Hari Pertama Engineer Baru: Mengapa Onboarding Menentukan Masa Depan Tim',
    tags: ['Engineering Leadership', 'Onboarding', 'Team Management', 'Developer Experience'],
    date: '2026-05-20',
    content: '/contents/notebooks/26/05/20_01.md',
  },
  {
    slug: 'layar-vs-dunia-nyata-mengapa-screen-time-anak-bukan-sekadar-soal-durasi',
    title: 'Layar vs. Dunia Nyata: Mengapa Screen Time Anak Bukan Sekadar Soal Durasi',
    tags: ['Parenting', 'Screen Time', 'Digital Parenting', 'Fatherhood'],
    date: '2026-05-17',
    content: '/contents/notebooks/26/05/17_01.md',
  },
  {
    slug: 'husnudzan-di-ruang-kerja-dari-dalil-ke-data',
    title: 'Husnudzan di Ruang Kerja: Dari Dalil ke Data',
    tags: ['Islami', 'Engineering Leadership', 'Psychological Safety'],
    date: '2026-05-15',
    content: '/contents/notebooks/26/05/15_01.md',
  },
  {
    slug: 'good-enough-parenting-mengapa-menjadi-cukup-justru-lebih-baik',
    title: 'Good Enough Parenting: Mengapa Menjadi Orang Tua yang "Cukup" Justru Lebih Baik',
    tags: ['Parenting', 'Psikologi Anak', 'Fatherhood'],
    date: '2026-05-10',
    content: '/contents/notebooks/26/05/10_01.md',
  },
  {
    slug: 'bun-runtime-javascript-yang-menantang-dominasi-nodejs',
    title: 'Bun: Runtime JavaScript yang Menantang Dominasi Node.js',
    tags: ['JavaScript', 'Bun', 'Node.js', 'Web Development'],
    date: '2026-05-04',
    content: '/contents/notebooks/26/05/04_01.md',
  },
  {
    slug: 'tadabbur-al-quran-membaca-dengan-hati-bukan-sadar-huruf',
    title: 'Tadabbur Al-Quran: Membaca dengan Hati, Bukan Sekadar Sadar Huruf',
    tags: ['Islami', 'Al-Quran', 'Tadabbur'],
    date: '2026-05-01',
    content: '/contents/notebooks/26/05/01_01.md',
  },
  {
    slug: 'penyakit-ain-pada-anak-antara-keyakinan-dan-keseimbangan',
    title: 'Penyakit Ain pada Anak: Antara Keyakinan, Kewaspadaan, dan Keseimbangan',
    tags: ['Islam', 'Parenting', 'Kesehatan Anak'],
    date: '2026-04-28',
    content: '/contents/notebooks/26/04/28_01.md',
  },
  {
    slug: 'mengukur-produktivitas-tim-engineering-tanpa-menyakiti',
    title: 'Mengukur Produktivitas Tim Engineering Tanpa Menyakiti',
    tags: ['Engineering Management', 'DORA Metrics', 'Developer Experience'],
    date: '2026-04-22',
    content: '/contents/notebooks/26/04/22_01.md',
  },
  {
    slug: 'webassembly-bahasa-apapun-jalan-di-browser',
    title: 'WebAssembly: Bahasa Apapun, Jalan di Browser',
    tags: ['WebAssembly', 'Frontend', 'Web Development'],
    date: '2026-04-21',
    content: '/contents/notebooks/26/04/21_01.md',
  },
  {
    slug: 'server-components-dan-paradigma-baru-arsitektur-frontend',
    title: 'Server Components dan Paradigma Baru Arsitektur Frontend',
    tags: ['React', 'Frontend', 'Software Architecture'],
    date: '2026-04-20',
    content: '/contents/notebooks/26/04/20_01.md',
  },
  {
    slug: 'dua-anak-dua-dunia-mengapa-adil-tidak-selalu-berarti-sama',
    title: 'Dua Anak, Dua Dunia: Mengapa "Adil" Tidak Selalu Berarti "Sama"',
    tags: ['Parenting', 'Fatherhood', 'Family'],
    date: '2026-04-19',
    content: '/contents/notebooks/26/04/19_01.md',
  },
  {
    slug: 'tiga-belas-tahun-di-makkah',
    title: 'Tiga Belas Tahun di Makkah: Pelajaran dari Seerah yang Mengubah Cara Saya Melihat Perjalanan Spiritual',
    tags: ['Islami', 'Seerah', 'Spiritual'],
    date: '2026-04-17',
    content: '/contents/notebooks/26/04/17_01.md',
  },
  {
    slug: 'lima-detik-yang-lebih-berharga-dari-lima-jam',
    title: 'Lima Detik yang Lebih Berharga dari Lima Jam',
    tags: ['Parenting', 'Fatherhood', 'Engineering Manager'],
    date: '2026-04-16',
    content: '/contents/notebooks/26/04/16_01.md',
  },
  {
    slug: 'mengenal-clawdbot-asisten-ai-pribadi',
    title: 'Mengenal ClawDBot: Asisten AI Pribadi',
    tags: ['AI', 'OpenClaw', 'Zai'],
    date: '2026-03-08',
    content: '/contents/notebooks/26/03/08_01.md',
  },
  {
    slug: 'seru-seruan-bareng-ai-pakai-node-js',
    title: 'Seru-seruan bareng AI pakai Node.js',
    tags: ['AI', 'Developer', 'Node.js'],
    date: '2024-02-28',
    content: '/contents/notebooks/24/02/28_01.md',
  },
  {
    slug: 'bulan-unordinary-woman-bab-1',
    title: 'Bulan, Unordinary Woman - Bab 1: Dahaga',
    tags: ['story', 'bulan'],
    date: '2022-02-24',
    content: '/contents/notebooks/22/02/24_01.md',
  },
  {
    slug: 'bulan-unordinary-woman-pengantar',
    title: 'Bulan, Unordinary Woman - Pengantar',
    tags: ['story', 'bulan'],
    date: '2022-02-23',
    content: '/contents/notebooks/22/02/23_01.md',
  },
];

export const badges = [
  {
    name: 'OpenJS Node.js Services Developer',
    image: '/assets/images/badges/openjs-nodejs-services-developer.png',
    link: 'https://www.credly.com/badges/8168076b-d532-4f3b-b987-b3571e046b1d/public_url',
  },
  {
    name: 'OpenJS Node.js Application Developer',
    image: '/assets/images/badges/openjs-nodejs-application-developer.png',
    link: 'https://www.credly.com/badges/bdcf10e4-ecc2-496a-bd2c-b74a00034297/public_url',
  },
  {
    name: 'Associate Android Developer',
    image: '/assets/images/badges/associate-android-developer.png',
    link: 'https://www.credential.net/bb599703-294b-4c07-bbf0-f892a6225c85',
  },
  {
    name: 'Cloud Practitioner Essentials',
    image: '/assets/images/badges/cloud-practitioner-essentials.png',
    link: 'https://www.credly.com/badges/33dd24c0-142c-40c0-b986-f600a068b07c/public_url',
  },
  {
    name: 'React Developer Nanodegree',
    image: '/assets/images/badges/react-nanodegree.jpg',
    link: 'https://graduation.udacity.com/confirm/2C9QTMM',
  },
  {
    name: 'Cloud Developer Nanodegree',
    image: '/assets/images/badges/cloud-developer-nanodegree.jpg',
    link: 'https://graduation.udacity.com/confirm/55HC7FE9',
  },
  {
    name: 'Node.js Service Development',
    image: '/assets/images/badges/nodejs-service-development.jpg',
    link: '/assets/others/nodejs-service-development-certificate.pdf',
  },
  {
    name: 'Node.js Application Development',
    image: '/assets/images/badges/nodejs-application-development.jpg',
    link: '/assets/others/nodejs-application-development-certificate.pdf',
  },
];
