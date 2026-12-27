import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { inWords } from './vite/inWords.ts'
import { portfolio } from './vite/portfolio.ts'
import { FRAME, reading } from './vite/reading.ts'
import { roomFiles } from './vite/roomFiles.ts'

export default defineConfig({
  plugins: [react(), roomFiles(), portfolio(), reading(), inWords()],
  worker: { format: 'es' },
  build: { rolldownOptions: { input: ['index.html', FRAME] } },
})
