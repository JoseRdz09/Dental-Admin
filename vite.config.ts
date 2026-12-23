import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode }) => {
  const { DENTAL_API_TARGET = 'http://127.0.0.1:8000' } = loadEnv(mode, process.cwd(), 'DENTAL_')
  const proxy = { '/api': DENTAL_API_TARGET, '/sanctum': DENTAL_API_TARGET }

  return {
    plugins: [react()],
    server: { host: '127.0.0.1', port: 5174, strictPort: true, proxy },
    preview: { host: '127.0.0.1', port: 4174, strictPort: true, proxy },
  }
})
