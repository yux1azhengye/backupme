import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';

const personaId = process.argv[2] ?? 'cmpqonxt90000t7lwkev9dem1';
const profileJson = readFileSync('scripts/last-profile.json', 'utf8');
const dbPath = process.argv[3] ?? 'dev.db';

const db = new DatabaseSync(dbPath);
const stmt = db.prepare(
  `UPDATE Persona SET profile = ?, status = 'completed', completedAt = datetime('now') WHERE id = ?`,
);
stmt.run(profileJson, personaId);
const row = db.prepare('SELECT publicId, displayName, status FROM Persona WHERE id = ?').get(personaId);
console.log('Updated:', row);
