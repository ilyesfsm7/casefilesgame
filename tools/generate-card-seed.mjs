import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const input = process.argv[2];
const output = process.argv[3];
if (!input || !output) {
  console.error('Usage: node tools/generate-card-seed.mjs <cards.json> <migration.sql>');
  process.exit(1);
}

const cards = JSON.parse(await readFile(input, 'utf8'));
if (!Array.isArray(cards) || cards.length === 0) {
  throw new Error('Card seed must be a non-empty JSON array.');
}

const required = ['caseId', 'characterId', 'name', 'publicRole', 'publicRelation', 'secretTruth', 'isKiller', 'oath'];
for (const [index, card] of cards.entries()) {
  if (!card || typeof card !== 'object' || required.some((key) => !(key in card))) {
    throw new Error(`Card ${index + 1} is missing a required field.`);
  }
  if (typeof card.isKiller !== 'boolean') {
    throw new Error(`Card ${index + 1} has an invalid isKiller value.`);
  }
  for (const field of ['name', 'publicRole', 'publicRelation', 'secretTruth', 'oath']) {
    if (!isLocalizedText(card[field])) {
      throw new Error(`Card ${index + 1} field "${field}" must contain non-empty localized text.`);
    }
  }
}

const workspaceRoot = resolve(fileURLToPath(new URL('..', import.meta.url)));
const outputPath = resolve(workspaceRoot, output);
const publicRoot = resolve(workspaceRoot, 'case-files-pwa');
if (outputPath === publicRoot || outputPath.startsWith(`${publicRoot}\\`) || outputPath.startsWith(`${publicRoot}/`)) {
  throw new Error('Refusing to write private card data into the public client directory.');
}

const sql = cards.map((card) => `insert into public.case_cards
  (case_id, character_id, name, public_role, public_relation, secret_truth, is_killer, oath)
values
  (${quote(card.caseId)}, ${quote(card.characterId)}, ${json(card.name)}, ${json(card.publicRole)},
   ${json(card.publicRelation)}, ${json(card.secretTruth)}, ${card.isKiller}, ${json(card.oath)})
on conflict (case_id, character_id) do update set
  name = excluded.name,
  public_role = excluded.public_role,
  public_relation = excluded.public_relation,
  secret_truth = excluded.secret_truth,
  is_killer = excluded.is_killer,
  oath = excluded.oath;`).join('\n\n');

await writeFile(outputPath, `${sql}\n`, 'utf8');
console.log(`Generated trusted card migration for ${cards.length} cards.`);

function quote(value) {
  return `'${String(value).replaceAll("'", "''")}'`;
}

function json(value) {
  return `${quote(JSON.stringify(value))}::jsonb`;
}

function isLocalizedText(value) {
  return value && typeof value === 'object' && !Array.isArray(value)
    && Object.values(value).length > 0
    && Object.values(value).every((text) => typeof text === 'string' && text.length > 0);
}
