# AI Notetaker for Google Meet

An automated AI-powered notetaker that joins Google Meet as a bot participant, records meetings, and generates transcripts and notes using OpenAI's Whisper and GPT-4.

## Features

- 🤖 **Automated Bot**: Joins Google Meet as a visible participant
- 🎙️ **Audio Recording**: Records meeting audio
- 📝 **AI Transcription**: Uses OpenAI Whisper for accurate transcription
- 🧠 **Smart Notes**: GPT-4 generates structured meeting notes
- 💾 **Local Storage**: All recordings and notes saved locally
- 🌐 **Web Interface**: Simple browser-based control panel

## Prerequisites

### 1. System Requirements
- **Node.js 18+** installed on your machine
- **Chrome/Chromium** browser (installed automatically by Puppeteer)
- **macOS, Windows, or Linux**
- **2GB+ free RAM**
- **Stable internet connection**

### 2. OpenAI API Key
- Create an account at [OpenAI](https://platform.openai.com/)
- Add credits to your account
- Generate an API key from the dashboard
- **Cost estimate**: ~$0.40-0.50 per 1-hour meeting

### 3. Google Account
- Create a dedicated Gmail account for the bot (e.g., `notetaker-bot@gmail.com`)
- **Important**: Disable 2-factor authentication OR use an App Password
- This account will be visible to meeting participants

## Installation

1. **Install dependencies**:
```bash
npm install
```

2. **Configure environment variables**:
Create a `.env` file in the project root (already done):
```env
OPENAI_API_KEY=your_openai_api_key_here
GOOGLE_EMAIL=tranquilnotetaker@gmail.com
GOOGLE_PASSWORD=your_password_here
PORT=3000
```

3. **Create required directories** (automatic):
The app will automatically create:
- `recordings/` - For audio files
- `notes/` - For transcripts and notes

## Usage

### 1. Start the Server

```bash
npm start
```

The server will start at `http://localhost:3000`

### 2. Join a Meeting

1. Open `http://localhost:3000` in your browser
2. Enter the Google Meet URL
3. Click "Start Recording"
4. The bot will:
   - Launch a Chrome browser window
   - Login to Google
   - Join the meeting
   - Appear as a visible participant

### 3. Record Audio

**Important**: Due to technical limitations, you need to manually record the audio:

**Option A: macOS (QuickTime)**
```bash
# Open QuickTime Player
# File > New Audio Recording
# Select "Google Chrome" as the microphone source (using BlackHole or similar)
# Save as: recordings/<session-id>.wav
```

**Option B: Windows (Sound Settings)**
```
1. Open Sound Settings
2. Enable "Stereo Mix" or similar
3. Use Windows Voice Recorder
4. Save as: recordings/<session-id>.wav
```

**Option C: Browser Extension**
- Install a screen/audio recording extension (e.g., Loom, Screen Recorder)
- Record tab audio during the meeting
- Export as WAV and save with session ID

### 4. Stop Recording

1. Click "Stop Recording" in the web interface
2. The bot will leave the meeting
3. Note the Session ID displayed

### 5. Process Audio

1. Make sure your audio file is saved as: `recordings/<session-id>.wav`
2. Enter the Session ID in the "Process Audio" section
3. Click "Process Audio"
4. Wait for processing (1-2 minutes per hour of audio)
5. View the transcript and notes!

## Project Structure

```
ai_notetaker/
├── src/
│   ├── bot/
│   │   ├── meetBot.js          # Google Meet bot logic
│   │   └── audioRecorder.js    # Audio capture utilities
│   ├── api/
│   │   ├── transcription.js    # OpenAI Whisper integration
│   │   └── noteGenerator.js    # GPT-4 note generation
│   ├── utils/
│   │   └── storage.js          # File storage utilities
│   └── server.js               # Express server
├── public/
│   ├── index.html              # Web interface
│   └── app.js                  # Frontend JavaScript
├── recordings/                  # Audio files (auto-created)
├── notes/                      # Generated notes (auto-created)
├── .env                        # Environment variables
├── package.json
└── README.md
```

## API Endpoints

- `GET /api/health` - Health check
- `POST /api/start-recording` - Start bot and join meeting
- `POST /api/stop-recording` - Stop bot and leave meeting
- `POST /api/process-audio` - Transcribe and generate notes
- `GET /api/sessions` - List all sessions
- `GET /api/session/:id/data` - Get session details

## Notes & Limitations

### Current Version
- ✅ Bot joins Google Meet automatically
- ✅ Post-meeting processing (not real-time)
- ✅ Full transcript with timestamps
- ✅ AI-generated meeting notes
- ⚠️ **Manual audio recording required** (system limitation)
- ⚠️ Bot is **visible** to all participants

### Known Issues
- **Audio Capture**: Browser automation tools have limited access to audio streams. Manual recording required.
- **2FA**: Google accounts with 2-factor authentication may block login. Use App Passwords or disable 2FA.
- **Waiting Rooms**: Bot may need host approval to join meetings with waiting rooms enabled.

### Estimated Costs (OpenAI API)
- **Whisper**: $0.006 per minute (~$0.36 per hour)
- **GPT-4**: ~$0.03-0.06 per meeting
- **Total**: ~$0.40-0.50 per 1-hour meeting

## Troubleshooting

### Bot can't login to Google
- Check credentials in `.env`
- Disable 2FA or use an App Password
- Check for CAPTCHA challenges (may need manual intervention)

### Bot can't join meeting
- Ensure meeting URL is correct
- Check if waiting room is enabled
- Verify the bot account has permission

### Audio processing fails
- Ensure audio file is in WAV format
- Check file size (must be <25MB for Whisper)
- Verify OpenAI API key is valid and has credits

### Browser keeps closing
- Don't close the Puppeteer browser window manually
- Use the "Stop Recording" button in the web interface

## Security Notes

⚠️ **Important Security Considerations**:
- `.env` file contains sensitive credentials - never commit to git
- Google credentials are stored locally
- All recordings are stored locally (not encrypted)
- OpenAI API key has access to your account

## Future Improvements

Potential enhancements:
- [ ] Automated audio capture using system-level tools
- [ ] Real-time transcription
- [ ] Speaker identification (diarization)
- [ ] Multi-language support
- [ ] Cloud storage integration
- [ ] Email summaries
- [ ] Calendar integration

## License

MIT License - feel free to use and modify!

## Support

For issues or questions, create an issue in the repository.

---

**Made with ❤️ using OpenAI Whisper & GPT-4**
