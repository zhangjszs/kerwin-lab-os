import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import mdx from '@mdx-js/rollup';
// Production CSP remains in index.html; Vite's development-only HMR preamble needs inline scripts.
export default defineConfig({base:'./',plugins:[{name:'development-csp',apply:'serve',transformIndexHtml(html){return html.replace(/<meta http-equiv="Content-Security-Policy"[^>]*\/>/,'')}},mdx(),react()]});
