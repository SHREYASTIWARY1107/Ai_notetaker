import fs from 'fs-extra';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PROJECT_ROOT = path.join(__dirname, '..', '..');
const RECORDINGS_DIR = path.join(PROJECT_ROOT, 'recordings');
const NOTES_DIR = path.join(PROJECT_ROOT, 'notes');

// Ensure directories exist
await fs.ensureDir(RECORDINGS_DIR);
await fs.ensureDir(NOTES_DIR);

/**
 * Save audio recording
 */
export async function saveRecording(sessionId, audioBuffer) {
  const filePath = path.join(RECORDINGS_DIR, `${sessionId}.wav`);
  await fs.writeFile(filePath, audioBuffer);
  return filePath;
}

/**
 * Get recording path
 */
export function getRecordingPath(sessionId) {
  return path.join(RECORDINGS_DIR, `${sessionId}.wav`);
}

/**
 * Save transcript
 */
export async function saveTranscript(sessionId, transcript) {
  const filePath = path.join(NOTES_DIR, `${sessionId}_transcript.txt`);
  await fs.writeFile(filePath, transcript, 'utf-8');
  return filePath;
}

/**
 * Save meeting notes
 */
export async function saveNotes(sessionId, notes, metadata = {}) {
  const notesData = {
    sessionId,
    timestamp: new Date().toISOString(),
    ...metadata,
    notes
  };
  
  // Save as JSON
  const jsonPath = path.join(NOTES_DIR, `${sessionId}_notes.json`);
  await fs.writeJSON(jsonPath, notesData, { spaces: 2 });
  
  // Save as readable markdown
  const mdPath = path.join(NOTES_DIR, `${sessionId}_notes.md`);
  const markdown = formatNotesAsMarkdown(notesData);
  await fs.writeFile(mdPath, markdown, 'utf-8');
  
  return { jsonPath, mdPath };
}

/**
 * Format notes as markdown
 */
function formatNotesAsMarkdown(notesData) {
  return `# Meeting Notes
  
**Session ID**: ${notesData.sessionId}
**Date**: ${new Date(notesData.timestamp).toLocaleString()}
${notesData.meetingUrl ? `**Meeting URL**: ${notesData.meetingUrl}` : ''}

---

${notesData.notes}
`;
}

/**
 * List all sessions
 */
export async function listSessions() {
  const files = await fs.readdir(NOTES_DIR);
  const sessions = new Set();
  
  files.forEach(file => {
    const match = file.match(/^(.+)_(notes|transcript)\./);
    if (match) {
      sessions.add(match[1]);
    }
  });
  
  return Array.from(sessions).sort().reverse();
}

/**
 * Get session data
 */
export async function getSession(sessionId) {
  const notesPath = path.join(NOTES_DIR, `${sessionId}_notes.json`);
  const transcriptPath = path.join(NOTES_DIR, `${sessionId}_transcript.txt`);
  
  const data = { sessionId };
  
  if (await fs.pathExists(notesPath)) {
    data.notes = await fs.readJSON(notesPath);
  }
  
  if (await fs.pathExists(transcriptPath)) {
    data.transcript = await fs.readFile(transcriptPath, 'utf-8');
  }
  
  return data;
}

/**
 * Delete recording (cleanup after processing)
 */
export async function deleteRecording(sessionId) {
  const filePath = getRecordingPath(sessionId);
  if (await fs.pathExists(filePath)) {
    await fs.remove(filePath);
  }
}
