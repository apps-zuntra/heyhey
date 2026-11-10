import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';

export default defineConfig(({ mode }) => {
  const workspaceRoot = fileURLToPath(new URL('../', import.meta.url));
  return {
    root: fileURLToPath(new URL('./', import.meta.url)),
    envDir: workspaceRoot,
    plugins: [react()],
    resolve: {
      alias: { '@cms': fileURLToPath(new URL('./src', import.meta.url)) },
    },
    build: { outDir: 'dist', emptyOutDir: true },
    server: { port: 5181, strictPort: true, host: true },
    define: { __CMS_MODE__: JSON.stringify(loadEnv(mode, workspaceRoot, '').MODE || mode) },
  };
});
