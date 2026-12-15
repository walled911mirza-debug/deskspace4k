import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { fileURLToPath } from 'url';
import { defineConfig, loadEnv } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const fallbackUrl =
    !env.VITE_SUPABASE_URL && env.SUPABASE_URL ? env.SUPABASE_URL.trim() : '';
  const fallbackKey =
    !env.VITE_SUPABASE_ANON_KEY &&
    env.SUPABASE_ANON_KEY &&
    !env.SUPABASE_ANON_KEY.trim().startsWith('sb_secret_')
      ? env.SUPABASE_ANON_KEY.trim()
      : '';

  const define: Record<string, string> = {};
  if (fallbackUrl) {
    define['import.meta.env.VITE_SUPABASE_URL'] = JSON.stringify(fallbackUrl);
  }
  if (fallbackAnonKeySafe(fallbackKey)) {
    define['import.meta.env.VITE_SUPABASE_ANON_KEY'] = JSON.stringify(fallbackKey);
  }

  return {
    plugins: [react(), tailwindcss()],
    define,
    optimizeDeps: {
      exclude: ['@ffmpeg/ffmpeg', '@ffmpeg/util'],
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});

function fallbackAnonKeySafe(val: string): boolean {
  return Boolean(val && !val.startsWith('sb_secret_'));
}
