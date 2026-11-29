import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const clientRoot = fileURLToPath(new URL('../case-files-pwa/', import.meta.url));
const forbidden = [
  /\bsecretTruth\s*:/,
  /\bisKiller\s*:/,
  /\bCASE_FILES_SECURE_CONTENT_READY\s*=\s*true\b/
];
const allowedExtensions = new Set(['.html', '.js', '.css', '.json', '.svg', '.webmanifest']);

async function collectFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) files.push(...await collectFiles(path));
    else if (allowedExtensions.has(path.slice(path.lastIndexOf('.')))) files.push(path);
  }
  return files;
}

const files = await collectFiles(clientRoot);
const violations = [];
for (const path of files) {
  const source = await readFile(path, 'utf8');
  for (const pattern of forbidden) {
    if (pattern.test(source)) violations.push(`${path}: ${pattern}`);
  }
}

if (violations.length > 0) {
  console.error('Secure-content build check failed. Public client files contain:');
  console.error(violations.join('\n'));
  process.exitCode = 1;
} else {
  console.log(`Secure-content build check passed for ${files.length} client files.`);
}
