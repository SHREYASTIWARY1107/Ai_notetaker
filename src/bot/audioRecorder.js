import { PuppeteerScreenRecorder } from 'puppeteer-screen-recorder';
import path from 'path';
import fs from 'fs-extra';

/**
 * Record audio/video from Puppeteer page
 */
export class AudioRecorder {
  constructor(page, outputPath) {
    this.page = page;
    this.outputPath = outputPath;
    this.recorder = null;
    this.isRecording = false;
  }

  async start() {
    try {
      console.log('🎙️ Starting screen and audio recording...');
      
      // Ensure output directory exists
      await fs.ensureDir(path.dirname(this.outputPath));
      
      // Configure recorder for audio + video
      const config = {
        followNewTab: false,
        fps: 15,
        aspectRatio: '16:9',
        recordDurationLimit: 3600, // 1 hour max
        videoCrf: 30,
        videoCodec: 'libx264',
        videoPreset: 'ultrafast',
        videoBitrate: 1000,
        autopad: {
          color: 'black'
        }
      };

      this.recorder = new PuppeteerScreenRecorder(this.page, config);
      
      // Start recording
      await this.recorder.start(this.outputPath);
      
      this.isRecording = true;
      console.log('✅ Recording started successfully!');
      console.log(`📁 Saving to: ${this.outputPath}`);
      
      return true;
    } catch (error) {
      console.error('❌ Failed to start recording:', error);
      throw error;
    }
  }

  async stop() {
    if (!this.isRecording || !this.recorder) {
      console.log('No active recording to stop');
      return null;
    }

    try {
      console.log('⏹️ Stopping recording...');
      
      await this.recorder.stop();
      
      this.isRecording = false;
      this.recorder = null;
      
      console.log('✅ Recording stopped successfully');
      console.log(`📁 Video saved at: ${this.outputPath}`);
      
      return this.outputPath;
    } catch (error) {
      console.error('❌ Failed to stop recording:', error);
      throw error;
    }
  }

  getStatus() {
    return {
      isRecording: this.isRecording,
      outputPath: this.outputPath
    };
  }
}
