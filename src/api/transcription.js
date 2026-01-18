import OpenAI from 'openai';
import fs from 'fs';
import dotenv from 'dotenv';

dotenv.config();

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

/**
 * Transcribe audio/video file using OpenAI Whisper
 */
export async function transcribeAudio(audioFilePath) {
  try {
    console.log('Starting transcription with Whisper...');
    console.log(`File: ${audioFilePath}`);
    
    // Whisper accepts both audio and video files
    const audioFile = fs.createReadStream(audioFilePath);
    
    const transcription = await openai.audio.transcriptions.create({
      file: audioFile,
      model: 'whisper-1',
      language: 'en',
      response_format: 'verbose_json',
      timestamp_granularities: ['segment']
    });
    
    console.log('Transcription completed!');
    
    // Format transcript with timestamps
    let formattedTranscript = '';
    
    if (transcription.segments) {
      formattedTranscript = transcription.segments.map(segment => {
        const timestamp = formatTimestamp(segment.start);
        return `[${timestamp}] ${segment.text}`;
      }).join('\n');
    } else {
      formattedTranscript = transcription.text;
    }
    
    return {
      text: transcription.text,
      formatted: formattedTranscript,
      duration: transcription.duration,
      language: transcription.language
    };
    
  } catch (error) {
    console.error('Transcription error:', error);
    throw new Error(`Failed to transcribe audio: ${error.message}`);
  }
}

/**
 * Format seconds to MM:SS
 */
function formatTimestamp(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}
