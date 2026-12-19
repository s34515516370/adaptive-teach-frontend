import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const shared = fileURLToPath(new URL('../shared/src', import.meta.url));

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@edu-kb/shared/preview': `${shared}/preview/DocumentPreview.tsx`,
      '@edu-kb/shared/skills': `${shared}/skills/contracts.ts`,
      '@edu-kb/shared/skills-docx': `${shared}/skills/engines/markdown-docx.ts`,
      '@edu-kb/shared/skills-xlsx': `${shared}/skills/engines/markdown-xlsx.ts`,
      '@edu-kb/shared/skills-grading': `${shared}/skills/engines/grading-sheet.ts`,
      '@edu-kb/shared/skills-votes': `${shared}/skills/engines/vote-stats.ts`,
      '@edu-kb/shared/skills-course': `${shared}/skills/engines/course-package.ts`,
      '@edu-kb/shared/skills-rasch': `${shared}/skills/engines/rasch-client.ts`,
      '@edu-kb/shared/skills-video': `${shared}/skills/engines/video-webm.ts`,
      '@edu-kb/shared/skills-ocr': `${shared}/skills/engines/ocr-tesseract.ts`,
      '@edu-kb/shared/skills-talkinghead': `${shared}/skills/engines/talkinghead-webm.ts`,
      '@edu-kb/shared/skills-pptx': `${shared}/skills/engines/deck-pptx.ts`,
      '@edu-kb/shared/skills-three': `${shared}/skills/engines/scene-three.tsx`,
      '@edu-kb/shared/skills-zip': `${shared}/skills/engines/scene-zip.ts`,
      '@edu-kb/shared': `${shared}/index.ts`,
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    port: 5173,
    strictPort: true,
    host: '0.0.0.0',
  },
  preview: {
    port: 5173,
    strictPort: true,
    host: '0.0.0.0',
  },
  build: {
    chunkSizeWarningLimit: 1200,
    rollupOptions: {
      output: {
        manualChunks: {
          react: ['react', 'react-dom', 'react-router-dom'],
          antd: ['antd', '@ant-design/icons'],
          query: ['@tanstack/react-query'],
        },
      },
    },
  },
});
