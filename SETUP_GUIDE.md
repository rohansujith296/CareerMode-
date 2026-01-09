# 🎓 Mock Interview System - Setup & Usage Guide

## 📋 System Overview

A **100% local**, GPU-accelerated interview system for "Mechanics of Materials" that provides:
- **Speech-to-Speech** interaction
- **Context-aware** conversation (remembers all previous answers)
- **Ultra-low latency** (runs on RTX 4090)
- **Zero cloud dependencies**

---

## 🛠️ Architecture Stack

| Component | Technology | Purpose |
|-----------|-----------|---------|
| **Backend** | FastAPI + Uvicorn | HTTP server |
| **AI Brain** | Ollama (Llama-3) | LLM reasoning |
| **Ears** | faster-whisper | Speech-to-Text (GPU) |
| **Mouth** | edge-tts | Text-to-Speech |
| **Frontend** | HTML/JS | User interface |

---

## 🚀 Installation & Setup

### Step 1: Install Python Dependencies

```bash
# Navigate to project directory
cd C:\Users\suhas\Downloads\SFDBMD

# Install all dependencies
pip install -r requirements.txt
```

### Step 2: Install & Run Ollama

1. **Download Ollama** from: https://ollama.ai/download
2. **Pull Llama-3 model**:
   ```bash
   ollama pull llama3
   ```
3. **Start Ollama server** (in a separate terminal):
   ```bash
   ollama serve
   ```

### Step 3: Verify GPU Access

Ensure your RTX 4090 is accessible:
```bash
python -c "import torch; print(f'CUDA Available: {torch.cuda.is_available()}')"
```

**Expected output**: `CUDA Available: True`

---

## ▶️ Running the System

### Start the Backend Server

Open a terminal and run:
```bash
python interview_server.py
```

You should see:
```
🔧 Loading Whisper Model (large-v3-turbo) on GPU...
✅ Whisper Model loaded successfully!
🚀 Starting Mock Interview Server...
📍 Server will be available at http://localhost:8000
```

### Open the Frontend

Simply open `index.html` in your browser (Chrome/Edge recommended):
```
C:\Users\suhas\Downloads\SFDBMD\index.html
```

Or right-click → "Open with" → Chrome/Edge

---

## 🎯 How to Use

1. **Click the microphone** button 🎤
2. **Grant microphone permission** (if prompted)
3. **Speak your answer** clearly
4. **Click again** to stop and send
5. **Wait** for Professor Truss to respond
6. **Listen** to the audio response (auto-plays)
7. **Repeat** the process for continuous conversation

### Visual Feedback States

| State | Button Color | Meaning |
|-------|-------------|---------|
| **Idle** | Red | Ready to record |
| **Recording** | Red (pulsing) | Currently listening |
| **Processing** | Blue | Transcribing & thinking |
| **Speaking** | Green (glowing) | Professor is speaking |

---

## 🔧 Technical Details

### Backend Optimizations

1. **GPU Loading**: Whisper model loads **once** on startup (not per request)
2. **Conversation Context**: All Q&A stored in `conversation_history` string
3. **Async TTS**: Uses edge-tts for high-quality neural voices
4. **Temp File Management**: Automatic cleanup after each turn

### API Endpoints

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/` | GET | Health check |
| `/process-turn` | POST | Main interview endpoint |
| `/reset` | POST | Clear conversation history |

### Conversation Flow

```
User clicks mic → Records audio → Sends to /process-turn
                                         ↓
                        Whisper transcribes (GPU)
                                         ↓
                        Appends to conversation_history
                                         ↓
                        Sends to Ollama LLM
                                         ↓
                        Receives professor's response
                                         ↓
                        edge-tts generates audio
                                         ↓
                        Returns MP3 file
                                         ↓
Frontend auto-plays response ← Audio file
```

---

## 🧪 Testing

### Test 1: Health Check
Open browser: `http://localhost:8000`

Expected response:
```json
{
  "status": "running",
  "message": "Mock Interview Server is ready!",
  "whisper_loaded": true
}
```

### Test 2: Sample Interview Question

1. Click microphone
2. Say: **"What is shear force?"**
3. Should receive a spoken response about shear force concepts

### Test 3: Reset Conversation

1. Click **"Reset Interview"** button
2. Conversation history clears
3. Professor starts fresh

---

## ⚡ Performance Expectations

With RTX 4090:
- **Whisper transcription**: ~0.5-2 seconds
- **Ollama LLM response**: ~2-5 seconds (depends on response length)
- **edge-tts generation**: ~1-2 seconds
- **Total turn time**: ~4-10 seconds

---

## 🐛 Troubleshooting

### Issue: "CUDA out of memory"
**Solution**: Reduce Whisper model size in `interview_server.py`:
```python
whisper_model = WhisperModel("medium", device="cuda", compute_type="float16")
```

### Issue: "Connection refused to Ollama"
**Solution**: Ensure Ollama is running:
```bash
ollama serve
```

### Issue: "Microphone access denied"
**Solution**: Grant microphone permissions in browser settings

### Issue: "ModuleNotFoundError: faster_whisper"
**Solution**: Reinstall dependencies:
```bash
pip install -r requirements.txt --force-reinstall
```

### Issue: Audio not playing
**Solution**: 
- Check browser console for errors
- Ensure audio is not muted
- Try with headphones/speakers

---

## 🎨 Customization

### Change the Professor's Voice

In `interview_server.py`, line with `edge-tts.Communicate`:
```python
voice="en-GB-SoniaNeural"  # British Female
```

**Other options**:
- `en-US-GuyNeural` (American Male)
- `en-GB-RyanNeural` (British Male)
- `en-AU-NatashaNeural` (Australian Female)

### Modify System Prompt

Edit the `conversation_history` initialization in `interview_server.py`:
```python
conversation_history = """You are Professor Truss...
[Your custom prompt here]
"""
```

### Change Interview Topic

Update the system prompt to any engineering topic:
```python
conversation_history = """You are Professor Newton, a physics interviewer. 
Topic: Thermodynamics and Heat Transfer.
...
"""
```

---

## 📊 System Requirements

- **GPU**: NVIDIA RTX 4090 (or any CUDA-compatible GPU with 8GB+ VRAM)
- **RAM**: 16GB+ recommended
- **Python**: 3.8+
- **OS**: Windows 10/11 (Linux/Mac compatible with minor adjustments)
- **Internet**: Required only for initial model downloads

---

## 🔒 Privacy Note

✅ **100% Local Processing**
- All audio processing happens on your machine
- No data sent to external APIs
- Conversation history stored in memory only
- Resets when server restarts

---

## 📚 File Structure

```
SFDBMD/
├── requirements.txt          # Python dependencies
├── interview_server.py       # FastAPI backend
├── index.html               # Frontend interface
└── SETUP_GUIDE.md          # This file
```

---

## 🎓 Professor Truss Interview Strategy

The AI interviewer follows this logic:

1. **Starts** with basic concepts
2. **Adapts** difficulty based on student performance
3. **Corrects** wrong answers with simplified follow-ups
4. **Escalates** difficulty when answers are correct
5. **Maintains** professional but strict tone
6. **Keeps** responses concise (3 sentences max)

---

## 💡 Pro Tips

1. **Speak clearly** and pause briefly after finishing your answer
2. **Use technical terms** - the professor expects engineering vocabulary
3. **Don't rush** - take time to think before clicking stop
4. **Reset if stuck** - use the reset button to start fresh
5. **Check Ollama logs** - see LLM reasoning in Ollama terminal

---

## 📞 Support

If you encounter issues:
1. Check terminal output for error messages
2. Verify all services are running (Ollama, FastAPI)
3. Test each component individually
4. Check GPU memory usage with `nvidia-smi`

---

**Ready to ace your interview? Click that microphone! 🎤**
