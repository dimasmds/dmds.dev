/** What the pages tell about Dimas, apart from what is in content/. Talks and the calendar were collected on 2026-12-24. */
import collected from './collected.json'

export const { talks, calendar } = collected

export const LINKS = {
  github: 'https://github.com/dimasmds',
  linkedin: 'https://www.linkedin.com/in/dimasmds/',
  notebooks: '/notebooks/',
}

export const REPOS = [
  { name: 'instances-container', about: 'A simple container for services and instances in JavaScript, published on npm. We also use it at Dicoding.', language: 'TypeScript', stars: 19 },
  { name: 'hapi-typescript-ddd-boilerplate', about: 'A starting point for domain-driven design with Hapi and TypeScript.', language: 'TypeScript', stars: 4 },
  { name: 'campdos', about: 'A GNOME extension for quick Basecamp to-dos and time tracking. It works offline and syncs later.', language: 'JavaScript', stars: 0 },
  { name: 'notes-app-serverless', about: 'A sample of a larger REST API, built fully serverless.', language: 'TypeScript', stars: 2 },
]

export const JOBS = [
  { years: 'Now', role: 'Engineering Manager', at: 'Dicoding Indonesia' },
  { years: 'From 2022', role: 'Curriculum Developer Lead', at: 'Dicoding Indonesia', text: 'Leading the team that creates the courses.' },
  { years: '2019 – 2023', role: 'Curriculum Developer', at: 'Dicoding Indonesia', text: 'Creating front-end and back-end courses.' },
  { years: '2019 – 2023', role: 'Academy Reviewer', at: 'Dicoding Indonesia', text: 'Reviewing student code by hand, mostly for Android and web courses.' },
  { years: '2020', role: 'Product Developer, intern', at: 'Dicoding Indonesia' },
  { years: '2016 – 2018', role: 'IT Specialist', at: 'Yayasan Inkubasi Bisnis Usaha Kecil' },
  { years: '2015 – 2016', role: 'Forest-area permits, intern', at: 'Ministry of Environment and Forestry' },
]
export const SCHOOLS = [
  { years: '2018 – 2020', role: 'Bachelor’s degree, Information Technology', at: 'Universitas Widyatama' },
  { years: '2014 – 2017', role: 'Diploma, Computer Engineering', at: 'Universitas Bina Sarana Informatika' },
]
export const CERTIFICATES = [
  'OpenJS Node.js Services Developer (JSNSD)',
  'OpenJS Node.js Application Developer (JSNAD)',
  'AWS Certified Cloud Practitioner',
  'Associate Android Developer, Kotlin',
  'Gemini Certified Educator',
]
