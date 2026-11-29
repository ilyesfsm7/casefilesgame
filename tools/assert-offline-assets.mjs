import { access, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../case-files-pwa/', import.meta.url));
const indexPath = new URL('../case-files-pwa/index.html', import.meta.url);
const serviceWorkerPath = new URL('../case-files-pwa/service-worker.js', import.meta.url);
const [html, serviceWorker] = await Promise.all([
  readFile(indexPath, 'utf8'),
  readFile(serviceWorkerPath, 'utf8')
]);

const remoteImageOrFont = /https:\/\/(?:picsum\.photos|randomuser\.me|fonts\.googleapis\.com|fonts\.gstatic\.com)/;
if (remoteImageOrFont.test(html)) {
  throw new Error('Offline asset check failed: remote image or font dependency found in index.html.');
}

const requiredAssets = ['./assets/avatar.svg', './assets/scene.svg'];
const requiredScripts = ['./secure-room.js', './confidentiality-bridge.js', './save-manager.js', './localization-manager.js'];
for (const asset of requiredAssets) {
  if (!serviceWorker.includes(`'${asset}'`)) {
    throw new Error(`Offline asset check failed: ${asset} is not in the service-worker app shell.`);
  }
  await access(new URL(asset.slice(2), new URL('../case-files-pwa/', import.meta.url)));
}
for (const script of requiredScripts) {
  if (!serviceWorker.includes(`'${script}'`)) {
    throw new Error(`Offline asset check failed: ${script} is not in the service-worker app shell.`);
  }
  await access(new URL(script.slice(2), new URL('../case-files-pwa/', import.meta.url)));
}

console.log(`Offline asset check passed for ${requiredAssets.length} assets and ${requiredScripts.length} scripts.`);
