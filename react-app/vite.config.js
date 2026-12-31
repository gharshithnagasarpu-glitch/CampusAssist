import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:8787',
        changeOrigin: true,
        configure(proxy) {
          proxy.on('error', (_err, req, res) => {
            if (!res || res.headersSent) return;
            res.setHeader('Content-Type', 'application/json');
            if (
              req.url &&
              (req.url.startsWith('/api/health') || req.url.startsWith('/api/auth/session'))
            ) {
              res.writeHead(200);
              res.end(
                JSON.stringify({
                  available: false,
                  googleConfigured: false,
                  googleClientId: '',
                  aiConfigured: false,
                  hasServerKey: false,
                  user: null,
                })
              );
              return;
            }
            if (req.url && req.url.startsWith('/api/transport')) {
              res.writeHead(200);
              res.end(
                JSON.stringify({
                  available: false,
                  source: 'offline',
                  vehicle: 'TG15U5800_CAM',
                  starts: null,
                  expires: null,
                  url: null,
                  isLive: false,
                  timetableUrl: 'https://iith.ac.in/bus_schedule/',
                })
              );
              return;
            }
            if (req.url && req.url.startsWith('/api/guest-availability')) {
              res.writeHead(200);
              res.end(
                JSON.stringify({
                  available: false,
                  status: 'unknown',
                  sheetUrl:
                    'https://docs.google.com/spreadsheets/d/1StBqv0qma0k7a69bDPoYXogcGIPvwwmEFi9IXJmX--w/edit?gid=0',
                  formUrl: 'https://forms.gle/S7PwY6UdPfjZTJtD7',
                })
              );
              return;
            }
            res.writeHead(503);
            res.end(JSON.stringify({ error: 'Local AI proxy server is offline' }));
          });
        },
      },
    },
  },
});
