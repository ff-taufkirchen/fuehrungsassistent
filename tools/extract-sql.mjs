// Gibt das SQL der App (export const SQL in js/sync.js) aus – für die Action „Supabase-SQL ausführen“.
// Aufruf: node tools/extract-sql.mjs > app.sql
import fs from 'fs';
const s = fs.readFileSync(new URL('../js/sync.js', import.meta.url), 'utf8');
const start = 'export const SQL = `';
const i = s.indexOf(start);
if (i < 0) throw new Error('SQL nicht gefunden');
const j = s.indexOf('`;', i + start.length);
const body = s.slice(i + start.length, j);
if (body.includes('${')) throw new Error('SQL enthält Platzhalter – bitte prüfen');
// Wie im Template-Literal: \\ und \` zurückwandeln (kommen im SQL normalerweise nicht vor)
process.stdout.write(body.replace(/\\`/g, '`').replace(/\\\\/g, '\\') + '\n');
