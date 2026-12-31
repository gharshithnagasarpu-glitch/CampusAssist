import { mkdir, readdir, readFile, writeFile, copyFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
const require = createRequire(new URL('../react-app/package.json', import.meta.url));
const { build } = require('esbuild');

const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.avif': 'image/avif',
  '.md': 'text/plain; charset=utf-8',
};
const assets = {};
async function collect(directory = 'react-app/dist', prefix = '') {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = directory + '/' + entry.name;
    const route = prefix + '/' + entry.name;
    if (entry.isDirectory()) {
      await collect(path, route);
      continue;
    }
    const extension = entry.name.slice(entry.name.lastIndexOf('.'));
    if (!Object.hasOwn(types, extension)) throw new Error('Unexpected asset type: ' + path);
    const binary = extension === '.avif';
    assets[route] = [await readFile(path, binary ? 'base64' : 'utf8'), types[extension], binary];
  }
}
await collect();
if (!assets['/index.html']) throw new Error('Vite build is missing index.html');
assets['/'] = assets['/index.html'];
await mkdir('dist/server', { recursive: true });
const result = await build({
  entryPoints: ['worker/campusdesk-hosted.js'],
  bundle: true,
  write: false,
  format: 'esm',
  target: 'es2022',
  plugins: [{
    name: 'campusdesk-assets',
    setup(builder) {
      builder.onResolve({ filter: /campusdesk-assets\.generated\.js$/ }, () => ({
        path: 'campusdesk-assets', namespace: 'campusdesk',
      }));
      builder.onLoad({ filter: /.*/, namespace: 'campusdesk' }, () => ({
        contents: 'export default ' + JSON.stringify(assets) + ';', loader: 'js',
      }));
    },
  }],
});
await writeFile('dist/server/index.js', result.outputFiles[0].contents);
await mkdir('dist/.openai', { recursive: true });
try { await copyFile('.openai/hosting.json', 'dist/.openai/hosting.json'); } catch (error) { if (error.code !== 'ENOENT') throw error; }
