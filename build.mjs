// Prépare www/ : la même page que dans Claude, avec le pont iPhone et la police embarquée.
import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { readFile, writeFile, mkdir, rm, copyFile } from 'node:fs/promises';
await rm('www', { recursive: true, force: true }); await mkdir('www');
await build({ entryPoints: ['src/native.js'], bundle: true, format: 'iife', target: 'safari17', outfile: 'www/native.js' });
await copyFile('src/ios.css', 'www/ios.css');
await copyFile('node_modules/@fontsource-variable/schibsted-grotesk/files/schibsted-grotesk-latin-wght-normal.woff2', 'www/font.woff2');
let h = await readFile('web/index.html', 'utf8');
const swap = (a, b) => { if (h.split(a).length !== 2) throw new Error('Repère introuvable dans web/index.html : ' + a); h = h.replace(a, () => b); };
swap('content="width=device-width,initial-scale=1"', 'content="width=device-width,initial-scale=1,viewport-fit=cover"');
h = h.replace(/<link rel="stylesheet" href="https:\/\/fonts\.googleapis[^>]*>\n?/, '');
swap('</head>', '<link rel="stylesheet" href="ios.css">\n<script src="native.js"></script>\n<link rel="manifest" href="manifest.webmanifest">\n<link rel="apple-touch-icon" href="icon.png">\n<meta name="apple-mobile-web-app-title" content="Cap épargne">\n</head>');
await writeFile('www/index.html', h);
// version installable depuis Safari : manifeste, icône, fonctionnement hors ligne
await copyFile('ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png', 'www/icon.png');
await writeFile('www/manifest.webmanifest', JSON.stringify({ name: 'Cap épargne', short_name: 'Cap épargne', lang: 'fr', start_url: './', scope: './', display: 'standalone', background_color: '#00a86b', theme_color: '#ffffff', icons: [{ src: 'icon.png', sizes: '1024x1024', type: 'image/png', purpose: 'any maskable' }] }));
const version = createHash('sha256').update(h).update(await readFile('www/native.js')).update(await readFile('www/ios.css')).digest('hex').slice(0, 12);
await writeFile('www/sw.js', (await readFile('src/sw.js', 'utf8')).replace('__VERSION__', version));
console.log('www/ prêt');
