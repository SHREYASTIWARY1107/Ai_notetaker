let currentSessionId = null;

// Elements
const meetingUrlInput = document.getElementById('meetingUrl');
const startBtn = document.getElementById('startBtn');
const stopBtn = document.getElementById('stopBtn');
const recordingIndicator = document.getElementById('recordingIndicator');
const sessionIdDisplay = document.getElementById('sessionIdDisplay');
const statusMessage = document.getElementById('statusMessage');

const processSessionIdInput = document.getElementById('processSessionId');
const processBtn = document.getElementById('processBtn');
const processStatus = document.getElementById('processStatus');
const notesDisplay = document.getElementById('notesDisplay');

const refreshBtn = document.getElementById('refreshBtn');
const sessionsList = document.getElementById('sessionsList');

/**
 * Show status message
 */
function showStatus(element, message, type = 'info') {
    element.textContent = message;
    element.className = `status ${type}`;
    element.style.display = 'block';
}

/**
 * Hide status message
 */
function hideStatus(element) {
    element.style.display = 'none';
}

/**
 * Start recording
 */
startBtn.addEventListener('click', async () => {
    const meetingUrl = meetingUrlInput.value.trim();

    if (!meetingUrl) {
        showStatus(statusMessage, 'Please enter a Google Meet URL', 'error');
        return;
    }

    if (!meetingUrl.includes('meet.google.com')) {
        showStatus(statusMessage, 'Please enter a valid Google Meet URL', 'error');
        return;
    }

    try {
        startBtn.disabled = true;
        showStatus(statusMessage, 'Starting bot and joining meeting...', 'info');

        const response = await fetch('/api/start-recording', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ meetingUrl })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || 'Failed to start recording');
        }

        currentSessionId = data.sessionId;
        sessionIdDisplay.textContent = `Session ID: ${currentSessionId}`;
        recordingIndicator.classList.add('active');
        stopBtn.disabled = false;
        meetingUrlInput.disabled = true;

        showStatus(statusMessage, 
            `✅ Bot joined successfully! Session ID: ${currentSessionId}`, 
            'success'
        );

    } catch (error) {
        console.error('Error:', error);
        showStatus(statusMessage, `❌ Error: ${error.message}`, 'error');
        startBtn.disabled = false;
    }
});

/**
 * Stop recording
 */
stopBtn.addEventListener('click', async () => {
    if (!currentSessionId) {
        showStatus(statusMessage, 'No active session', 'error');
        return;
    }

    try {
        stopBtn.disabled = true;
        showStatus(statusMessage, 'Stopping recording...', 'info');

        const response = await fetch('/api/stop-recording', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ sessionId: currentSessionId })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || 'Failed to stop recording');
        }

        recordingIndicator.classList.remove('active');
        startBtn.disabled = false;
        meetingUrlInput.disabled = false;
        meetingUrlInput.value = '';

        showStatus(statusMessage, 
            `✅ Recording stopped! Session ID: ${currentSessionId}\n\n` +
            `📝 Next steps:\n` +
            `1. Save your audio recording as: ${currentSessionId}.wav\n` +
            `2. Place it in the recordings/ folder\n` +
            `3. Use the "Process Audio" section below to generate notes`,
            'success'
        );

        // Auto-fill process session ID
        processSessionIdInput.value = currentSessionId;

        currentSessionId = null;

    } catch (error) {
        console.error('Error:', error);
        showStatus(statusMessage, `❌ Error: ${error.message}`, 'error');
        stopBtn.disabled = false;
    }
});

/**
 * Process audio
 */
processBtn.addEventListener('click', async () => {
    const sessionId = processSessionIdInput.value.trim();

    if (!sessionId) {
        showStatus(processStatus, 'Please enter a session ID', 'error');
        return;
    }

    try {
        processBtn.disabled = true;
        notesDisplay.classList.add('hidden');
        showStatus(processStatus, 
            '⏳ Processing audio with Whisper and GPT-4... This may take a few minutes.', 
            'info'
        );

        const response = await fetch('/api/process-audio', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ sessionId })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || 'Failed to process audio');
        }

        showStatus(processStatus, '✅ Processing completed!', 'success');
        
        // Display notes
        notesDisplay.textContent = 
            '=== TRANSCRIPT ===\n\n' +
            data.transcript + '\n\n' +
            '=== MEETING NOTES ===\n\n' +
            data.notes;
        notesDisplay.classList.remove('hidden');

        // Refresh sessions list
        loadSessions();

    } catch (error) {
        console.error('Error:', error);
        showStatus(processStatus, `❌ Error: ${error.message}`, 'error');
    } finally {
        processBtn.disabled = false;
    }
});

/**
 * Load sessions list
 */
async function loadSessions() {
    try {
        const response = await fetch('/api/sessions');
        const data = await response.json();

        if (data.sessions && data.sessions.length > 0) {
            sessionsList.innerHTML = data.sessions.map(sessionId => `
                <li class="session-item" onclick="viewSession('${sessionId}')">
                    <div class="session-id">${sessionId}</div>
                    <div>Click to view notes</div>
                </li>
            `).join('');
        } else {
            sessionsList.innerHTML = '<li class="loading">No sessions found</li>';
        }
    } catch (error) {
        console.error('Error loading sessions:', error);
        sessionsList.innerHTML = '<li class="loading">Error loading sessions</li>';
    }
}

/**
 * View session details
 */
async function viewSession(sessionId) {
    try {
        processSessionIdInput.value = sessionId;
        
        showStatus(processStatus, 'Loading session data...', 'info');

        const response = await fetch(`/api/session/${sessionId}/data`);
        const data = await response.json();

        if (data.notes && data.notes.notes) {
            notesDisplay.textContent = 
                (data.transcript ? '=== TRANSCRIPT ===\n\n' + data.transcript + '\n\n' : '') +
                '=== MEETING NOTES ===\n\n' +
                data.notes.notes;
            notesDisplay.classList.remove('hidden');
            showStatus(processStatus, '✅ Session loaded', 'success');
            
            // Scroll to notes
            notesDisplay.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        } else {
            showStatus(processStatus, 'No notes found for this session', 'warning');
        }

    } catch (error) {
        console.error('Error viewing session:', error);
        showStatus(processStatus, `Error loading session: ${error.message}`, 'error');
    }
}

/**
 * Refresh sessions list
 */
refreshBtn.addEventListener('click', loadSessions);

// Initial load
loadSessions();

// Make viewSession available globally
window.viewSession = viewSession;
