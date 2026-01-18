import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { v4 as uuidv4 } from 'uuid';
import fs from 'fs-extra';
import { MeetBot } from './bot/meetBot.js';
import { transcribeAudio } from './api/transcription.js';
import { generateNotes } from './api/noteGenerator.js';
import {
  saveRecording,
  saveTranscript,
  saveNotes,
  listSessions,
  getSession,
  getRecordingPath,
  deleteRecording
} from './utils/storage.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'public')));

// Store active sessions
const activeSessions = new Map();

/**
 * Health check
 */
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'AI Notetaker is running' });
});

/**
 * Start recording a meeting
 */
app.post('/api/start-recording', async (req, res) => {
  try {
    const { meetingUrl } = req.body;

    if (!meetingUrl) {
      return res.status(400).json({ error: 'Meeting URL is required' });
    }

    if (!meetingUrl.includes('meet.google.com')) {
      return res.status(400).json({ error: 'Invalid Google Meet URL' });
    }

    const sessionId = uuidv4();
    console.log(`\n=== Starting new session: ${sessionId} ===`);

    // Initialize bot
    const bot = new MeetBot(
      process.env.GOOGLE_EMAIL,
      process.env.GOOGLE_PASSWORD
    );

    await bot.initialize();
    // Login with credentials
    await bot.login();
    await bot.joinMeeting(meetingUrl);

    // Start recording the meeting
    const recordingPath = getRecordingPath(sessionId).replace('.wav', '.mp4');
    const { AudioRecorder } = await import('./bot/audioRecorder.js');
    const recorder = new AudioRecorder(bot.page, recordingPath);
    await recorder.start();
    
    bot.audioRecorder = recorder;

    // Store session
    activeSessions.set(sessionId, {
      bot,
      recorder,
      meetingUrl,
      startTime: new Date(),
      status: 'recording',
      recordingPath
    });

    res.json({
      success: true,
      sessionId,
      message: 'Bot is ready! Please login in the browser window that opened, then it will join the meeting automatically.',
      status: 'recording',
      instructions: 'Complete the Google login in the Puppeteer browser window within 60 seconds'
    });

  } catch (error) {
    console.error('Failed to start recording:', error);
    res.status(500).json({
      error: 'Failed to start recording',
      details: error.message
    });
  }
});

/**
 * Stop recording and process
 */
app.post('/api/stop-recording', async (req, res) => {
  try {
    const { sessionId } = req.body;

    if (!sessionId) {
      return res.status(400).json({ error: 'Session ID is required' });
    }

    const session = activeSessions.get(sessionId);
    if (!session) {
      return res.status(404).json({ error: 'Session not found' });
    }

    console.log(`\n=== Stopping session: ${sessionId} ===`);

    // Stop recording first
    if (session.recorder) {
      console.log('Stopping recording...');
      await session.recorder.stop();
    }

    // Leave meeting
    await session.bot.leaveMeeting();
    await session.bot.close();

    session.status = 'processing';
    activeSessions.set(sessionId, session);

    res.json({
      success: true,
      message: 'Recording stopped. Processing will continue in the background.',
      sessionId
    });

    // Process in background
    processRecording(sessionId, session).catch(console.error);

  } catch (error) {
    console.error('Failed to stop recording:', error);
    res.status(500).json({
      error: 'Failed to stop recording',
      details: error.message
    });
  }
});

/**
 * Process recording (transcribe + generate notes)
 */
async function processRecording(sessionId, session) {
  try {
    console.log(`\n=== Processing session: ${sessionId} ===`);

    // Note: Since we're using a simple browser automation approach,
    // we'll need to use Chrome's built-in recording or a screen capture tool
    // For this MVP, we'll show a message about manual recording

    // For now, we'll create a placeholder message
    const placeholderMessage = `
Recording session completed.

Due to technical limitations with automated audio capture from Google Meet,
please use one of these methods to record the audio:

1. **Chrome's Built-in Tab Audio Capture**:
   - Use an extension like "Screen Recorder" or "Loom"
   - Record the tab audio during the meeting
   - Save the audio file as: ${sessionId}.wav
   - Place it in the recordings/ folder

2. **System Audio Capture**:
   - Use macOS: QuickTime Player > New Audio Recording
   - Use Windows: Sound settings > Recording
   - Save as: ${sessionId}.wav in recordings/ folder

3. **Manual Upload**:
   - Once saved, the system will automatically process it

Meeting Details:
- Session ID: ${sessionId}
- Meeting URL: ${session.meetingUrl}
- Duration: ${Math.round((new Date() - session.startTime) / 1000 / 60)} minutes
`;

    await saveTranscript(sessionId, placeholderMessage);
    await saveNotes(sessionId, placeholderMessage, {
      meetingUrl: session.meetingUrl,
      duration: new Date() - session.startTime
    });

    session.status = 'completed';
    activeSessions.set(sessionId, session);

    console.log(`Session ${sessionId} processing completed`);

  } catch (error) {
    console.error('Error processing recording:', error);
    session.status = 'error';
    session.error = error.message;
    activeSessions.set(sessionId, session);
  }
}

/**
 * Process uploaded audio file
 */
app.post('/api/process-audio', async (req, res) => {
  try {
    const { sessionId } = req.body;

    if (!sessionId) {
      return res.status(400).json({ error: 'Session ID is required' });
    }

    // Check for both .wav and .mp4 files
    let audioPath = getRecordingPath(sessionId).replace('.wav', '.mp4');
    if (!await fs.pathExists(audioPath)) {
      audioPath = getRecordingPath(sessionId); // Try .wav
    }
    
    console.log(`\n=== Processing audio for session: ${sessionId} ===`);

    // Transcribe with Whisper
    const transcriptionResult = await transcribeAudio(audioPath);
    await saveTranscript(sessionId, transcriptionResult.formatted);

    // Generate notes with GPT-4
    const notes = await generateNotes(transcriptionResult.text);
    await saveNotes(sessionId, notes, {
      duration: transcriptionResult.duration,
      language: transcriptionResult.language
    });

    // Optional: Clean up recording file
    // await deleteRecording(sessionId);

    res.json({
      success: true,
      sessionId,
      message: 'Audio processed successfully',
      transcript: transcriptionResult.formatted,
      notes
    });

  } catch (error) {
    console.error('Failed to process audio:', error);
    res.status(500).json({
      error: 'Failed to process audio',
      details: error.message
    });
  }
});

/**
 * Get session status
 */
app.get('/api/session/:sessionId', (req, res) => {
  const { sessionId } = req.params;
  const session = activeSessions.get(sessionId);

  if (!session) {
    return res.status(404).json({ error: 'Session not found' });
  }

  res.json({
    sessionId,
    status: session.status,
    meetingUrl: session.meetingUrl,
    startTime: session.startTime,
    error: session.error
  });
});

/**
 * List all sessions
 */
app.get('/api/sessions', async (req, res) => {
  try {
    const sessions = await listSessions();
    res.json({ sessions });
  } catch (error) {
    console.error('Failed to list sessions:', error);
    res.status(500).json({ error: 'Failed to list sessions' });
  }
});

/**
 * Get session data (notes + transcript)
 */
app.get('/api/session/:sessionId/data', async (req, res) => {
  try {
    const { sessionId } = req.params;
    const data = await getSession(sessionId);
    res.json(data);
  } catch (error) {
    console.error('Failed to get session data:', error);
    res.status(500).json({ error: 'Failed to get session data' });
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`\n🚀 AI Notetaker Server Running`);
  console.log(`📝 Open http://localhost:${PORT} in your browser`);
  console.log(`\n✅ Configuration:`);
  console.log(`   - OpenAI API Key: ${process.env.OPENAI_API_KEY ? '✓ Set' : '✗ Missing'}`);
  console.log(`   - Google Email: ${process.env.GOOGLE_EMAIL || '✗ Missing'}`);
  console.log(`   - Google Password: ${process.env.GOOGLE_PASSWORD ? '✓ Set' : '✗ Missing'}`);
  console.log(`\n`);
});
