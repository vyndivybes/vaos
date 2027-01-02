#!/usr/bin/env node
/**
 * Local zero-cost Obsidian (D:\VAYUSHASTR-Knowledge) -> VAOS R2 read-only context snapshot builder.
 * - Reads only approved governance/agent/decision/lesson/memory folders.
 * - Redacts secret-like patterns before writing JSON.
 * - Defaults to --dry-run; pass --upload-r2 to upload to vaos-qualification-artifacts.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const VAULT_ROOT = process.env.VUIV_VAULT_ROOT || 'D:\\VAYUSHASTR-Knowledge';
const APPROVED_FOLDERS = ['00-Founder', '04-Agents', '06-Decisions', '08-Lessons', '09-Handovers', '12-Memory'];
const R2_OBJECT = 'vaos-qualification-artifacts/obsidian/vuiv-context-snapshot.json';
const OUT_FILE = path.resolve(process.cwd(), '.wrangler-dry-run', 'vuiv-context-snapshot.json');

const SECRET_PATTERNS = [
  /AIza[0-9A-Za-z_-]{20,}/g,
  /sk-[0-9A-Za-z_-]{16,}/g,
  /gh[pousr]_[0-9A-Za-z]{20,}/g,
  /Bearer\s+[0-9A-Za-z._-]{16,}/gi,
  /(password|secret|api[_-]?key|token)\s*[:=]\s*['"]?[^\s'"]{6,}/gi,
];

function redact(text) {
  let clean = String(text || '');
  for (const rx of SECRET_PATTERNS) clean = clean.replace(rx, '[REDACTED]');
  return clean;
}

function collectMarkdown(dir, folderName, out) {
  if (!fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectMarkdown(full, folderName, out);
    } else if (entry.isFile() && entry.name.toLowerCase().endsWith('.md')) {
      const raw = fs.readFileSync(full, 'utf8');
      const clean = redact(raw);
      const rel = path.relative(VAULT_ROOT, full).replace(/\\/g, '/');
      const titleMatch = clean.match(/^#\s+(.+)$/m);
      out.push({
        path: rel,
        folder: folderName,
        title: titleMatch ? titleMatch[1].trim() : entry.name.replace(/\.md$/i, ''),
        sha256: crypto.createHash('sha256').update(clean).digest('hex'),
        excerpt: clean.replace(/\s+/g, ' ').trim().slice(0, 600),
      });
    }
  }
}

function main() {
  const upload = process.argv.includes('--upload-r2');
  const notes = [];
  for (const folder of APPROVED_FOLDERS) {
    collectMarkdown(path.join(VAULT_ROOT, folder), folder, notes);
  }
  const snapshot = {
    schemaVersion: 'VAOS_OBSIDIAN_VUIV_SNAPSHOT_V1',
    vaultRoot: 'D:/VAYUSHASTR-Knowledge',
    readOnly: true,
    syncedAt: new Date().toISOString(),
    noteCount: notes.length,
    notes,
  };
  fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
  fs.writeFileSync(OUT_FILE, JSON.stringify(snapshot, null, 2), 'utf8');
  console.log(`Built Obsidian VUIV snapshot: ${notes.length} notes -> ${OUT_FILE}`);
  if (upload) {
    execFileSync(process.platform === 'win32' ? 'npx.cmd' : 'npx', [
      'wrangler', 'r2', 'object', 'put', R2_OBJECT, '--file', OUT_FILE, '--content-type', 'application/json', '--remote',
    ], { stdio: 'inherit', shell: process.platform === 'win32', cwd: path.resolve(path.dirname(OUT_FILE), '..') });
    console.log(`Uploaded read-only Obsidian snapshot to R2: ${R2_OBJECT}`);
  } else {
    console.log('Dry-run complete. Re-run with --upload-r2 to sync to Cloudflare R2.');
  }
}

main();
