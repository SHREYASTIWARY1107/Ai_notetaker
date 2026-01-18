# Quick Start Guide

## You're Almost Ready! 🚀

Your AI Notetaker for Google Meet is now installed and configured.

## ✅ What's Done

1. ✅ All code files created
2. ✅ Dependencies installed
3. ✅ OpenAI API key configured
4. ✅ Google account (tranquilnotetaker@gmail.com) set up

## 🎯 How to Use

### Step 1: Start the Server

```bash
npm start
```

The server will start at http://localhost:3000

### Step 2: Open the Web Interface

Open your browser and go to:
```
http://localhost:3000
```

### Step 3: Join a Meeting

1. Copy a Google Meet URL (e.g., `https://meet.google.com/xxx-xxxx-xxx`)
2. Paste it in the "Google Meet URL" field
3. Click "🎙️ Start Recording"
4. Watch the Puppeteer browser window open (DON'T CLOSE IT!)
5. The bot will:
   - Login to Google with tranquilnotetaker@gmail.com
   - Join the meeting
   - Appear as a participant

### Step 4: Record the Audio (IMPORTANT!)

⚠️ **You need to manually record the audio during the meeting**

**macOS Users:**
```bash
# Install BlackHole (virtual audio device)
brew install blackhole-2ch

# Then use QuickTime:
# File > New Audio Recording > Select BlackHole as input
# Record while meeting is active
```

**Windows Users:**
- Enable "Stereo Mix" in Sound Settings
- Use Windows Voice Recorder
- Record system audio

**Easy Alternative - Browser Extension:**
- Install "Loom" or "Screen Recorder" Chrome extension
- Record the Meet tab's audio
- Export as WAV file

### Step 5: Save the Audio File

After recording, save the audio file as:
```
recordings/<SESSION_ID>.wav
```

The session ID is shown in the web interface when you start recording.

### Step 6: Stop Recording

1. Click "⏹️ Stop Recording" in the web interface
2. The bot will leave the meeting

### Step 7: Process the Audio

1. In the "Process Recorded Audio" section
2. Enter the Session ID (or it's auto-filled)
3. Click "⚡ Process Audio"
4. Wait 1-2 minutes per hour of audio
5. View your transcript and AI-generated notes!

## 📁 Where Everything is Saved

```
recordings/        # Your audio files (.wav)
notes/            # Generated transcripts and notes
  - <id>_transcript.txt
  - <id>_notes.json
  - <id>_notes.md
```

## 💰 Costs (OpenAI API)

- **1-hour meeting**: ~$0.40-0.50
  - Whisper (transcription): $0.006/minute
  - GPT-4 (notes): ~$0.03-0.06

## ⚠️ Important Notes

1. **Bot is Visible**: All participants will see "tranquilnotetaker@gmail.com" join the meeting
2. **Manual Recording**: Audio must be recorded separately (system limitation)
3. **Waiting Rooms**: Host must approve bot entry if waiting room is enabled
4. **2FA**: If you enabled 2FA on the Gmail account, you'll need to use an App Password

## 🐛 Troubleshooting

### "Login failed"
- Check .env file has correct password
- Disable 2FA on tranquilnotetaker@gmail.com
- Or use an App Password if 2FA is required

### "Bot can't join meeting"
- Make sure meeting URL is correct
- Check if waiting room is enabled (host must approve)
- Try refreshing and joining again

### "Audio processing failed"
- Ensure audio file is .wav format
- File must be < 25MB
- Check OpenAI API key has credits
- Verify file is named: <session-id>.wav

## 🎉 Tips for Best Results

1. **Test First**: Try with a test meeting before important calls
2. **Inform Participants**: Let people know a bot is recording
3. **Good Audio**: Use good quality microphones for better transcription
4. **Clear Speech**: AI works best with clear, uninterrupted speech

## 🔧 Advanced Configuration

Edit `.env` to change settings:
```env
PORT=3000              # Change web interface port
OPENAI_API_KEY=...     # Your API key
GOOGLE_EMAIL=...       # Bot's email
GOOGLE_PASSWORD=...    # Bot's password
```

## 📞 Need Help?

Check the full README.md for detailed documentation.

---

**You're all set! Run `npm start` to begin! 🚀**
