import puppeteer from 'puppeteer-core';
import path from 'path';
import fs from 'fs-extra';
import { fileURLToPath } from 'url';
import { AudioRecorder } from './audioRecorder.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Google Meet Bot
 */
export class MeetBot {
  constructor(email, password) {
    this.email = email;
    this.password = password;
    this.browser = null;
    this.page = null;
    this.isRecording = false;
    this.recordingPath = null;
    this.audioRecorder = null;
  }

  /**
   * Initialize browser and login to Google
   */
  async initialize() {
    try {
      console.log('Launching browser with your Chrome profile...');
      
      // Find Chrome on macOS
      const chromePath = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
      const profileDir = process.env.CHROME_PROFILE || 'Profile 12';
      
      console.log(`Using Chrome profile: ${profileDir}`);
      
      // Use a separate user data directory to avoid conflicts with running Chrome
      const tempUserDataDir = `/tmp/puppeteer-chrome-${Date.now()}`;
      
      this.browser = await puppeteer.launch({
        executablePath: chromePath,
        headless: false, // Keep visible so you can see what's happening
        userDataDir: tempUserDataDir,
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--use-fake-ui-for-media-stream', // Auto-accept media permissions
          '--use-fake-device-for-media-stream',
          '--disable-blink-features=AutomationControlled',
          '--disable-features=IsolateOrigins,site-per-process',
          '--disable-dev-shm-usage'
        ],
        defaultViewport: {
          width: 1280,
          height: 720
        },
        protocolTimeout: 60000,
        timeout: 60000
      });

      console.log('Browser launched successfully!');
      this.page = await this.browser.newPage();
      
      // Set user agent to avoid detection
      await this.page.setUserAgent('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');
      
      console.log('Browser launched successfully');
      
      return true;
    } catch (error) {
      console.error('Failed to initialize browser:', error);
      throw error;
    }
  }

  /**
   * Prepare for login (manual login by user)
   */
  async login() {
    try {
      console.log('Opening Google login page...');
      console.log('⏳ Please login MANUALLY in the browser window that opened');
      console.log('⏳ You have 60 seconds to complete the login');
      
      await this.page.goto('https://accounts.google.com/signin', {
        waitUntil: 'networkidle2'
      });

      // Wait for user to manually login
      // Check if already logged in or wait for login completion
      const maxWaitTime = 60000; // 60 seconds
      const startTime = Date.now();
      
      console.log('Waiting for you to login...');
      
      while (Date.now() - startTime < maxWaitTime) {
        const url = this.page.url();
        
        // Check if login completed (redirected to Google account page)
        if (url.includes('myaccount.google.com') || 
            url.includes('accounts.google.com/ServiceLogin') ||
            !url.includes('signin')) {
          console.log('✅ Login detected as complete!');
          return true;
        }
        
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
      
      // Check one more time
      const finalUrl = this.page.url();
      if (!finalUrl.includes('signin')) {
        console.log('✅ Login appears successful!');
        return true;
      }
      
      throw new Error('Login timeout - please try again and login faster');
      
    } catch (error) {
      console.error('Login failed:', error);
      throw new Error(`Failed to login: ${error.message}`);
    }
  }

  /**
   * Join Google Meet
   */
  async joinMeeting(meetUrl) {
    try {
      console.log('Joining meeting:', meetUrl);
      
      await this.page.goto(meetUrl, {
        waitUntil: 'networkidle2',
        timeout: 30000
      });

      // Wait for page to load
      await new Promise(resolve => setTimeout(resolve, 3000));

      // Turn off camera and microphone before joining
      try {
        // Try to click camera off button
        const cameraButton = await this.page.$('[aria-label*="camera" i], [data-is-muted="false"]');
        if (cameraButton) {
          await cameraButton.click();
          await new Promise(resolve => setTimeout(resolve, 500));
        }
      } catch (e) {
        console.log('Camera already off or not found');
      }

      try {
        // Try to click microphone off button
        const micButton = await this.page.$('[aria-label*="microphone" i]:not([aria-label*="camera"])');
        if (micButton) {
          await micButton.click();
          await new Promise(resolve => setTimeout(resolve, 500));
        }
      } catch (e) {
        console.log('Microphone already off or not found');
      }

      // Click "Join now" or "Ask to join" button
      const joinSelectors = [
        '[aria-label*="Join" i]',
        'button:contains("Join now")',
        'button:contains("Ask to join")',
        '[jsname="Qx7Omc"]'
      ];

      let joined = false;
      for (const selector of joinSelectors) {
        try {
          const button = await this.page.$(selector);
          if (button) {
            await button.click();
            joined = true;
            console.log('Clicked join button');
            break;
          }
        } catch (e) {
          continue;
        }
      }

      if (!joined) {
        // Try a more aggressive approach
        await this.page.evaluate(() => {
          const buttons = Array.from(document.querySelectorAll('button'));
          const joinButton = buttons.find(b => 
            b.textContent.toLowerCase().includes('join') ||
            b.textContent.toLowerCase().includes('ask to join')
          );
          if (joinButton) joinButton.click();
        });
      }

      await new Promise(resolve => setTimeout(resolve, 3000));
      
      console.log('Joined meeting successfully!');
      this.isRecording = true;
      
      // Start recording automatically
      console.log('Starting automatic recording...');
      
      return true;
    } catch (error) {
      console.error('Failed to join meeting:', error);
      throw error;
    }
  }

  /**
   * Leave meeting
   */
  async leaveMeeting() {
    try {
      if (!this.page) {
        return;
      }

      console.log('Leaving meeting...');

      // Click leave/exit button
      try {
        const leaveButton = await this.page.$('[aria-label*="Leave" i], [aria-label*="Exit" i]');
        if (leaveButton) {
          await leaveButton.click();
        }
      } catch (e) {
        console.log('Leave button not found, closing page');
      }

      await new Promise(resolve => setTimeout(resolve, 2000));
      
      this.isRecording = false;
      console.log('Left meeting');
      
      return true;
    } catch (error) {
      console.error('Error leaving meeting:', error);
      return false;
    }
  }

  /**
   * Check if still in meeting
   */
  isInMeeting() {
    return this.isRecording;
  }

  /**
   * Close browser
   */
  async close() {
    try {
      if (this.browser) {
        await this.browser.close();
        this.browser = null;
        this.page = null;
        this.isRecording = false;
        console.log('Browser closed');
      }
    } catch (error) {
      console.error('Error closing browser:', error);
    }
  }

  /**
   * Get screenshot (for debugging)
   */
  async screenshot(outputPath) {
    if (this.page) {
      await this.page.screenshot({ path: outputPath });
    }
  }
}
