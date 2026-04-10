# Interview Co-Pilot

A private AI assistant that listens to your live interview and gives instant answers.
Only visible to you — safe to use while sharing a browser tab/window.

## Setup

### 1. Get a free Anthropic API key
Go to https://console.anthropic.com → sign up → create an API key (free tier available)

### 2. Clone the repo
```bash
git clone https://github.com/SanketRaj-15/interview-copilot.git
cd interview-copilot
```

### 3. Open in Chrome
Just double-click `index.html` OR run:
```bash
# Mac/Linux
open index.html


# Windows
start index.html
```

No server needed. No npm install. No build step.

## How to use during an interview

1. Open `index.html` in Chrome
2. Paste your API key in the sidebar (saved locally, never sent anywhere except Anthropic)
3. Upload your resume (.txt) or paste it in the text box
4. In your Zoom/Meet/Teams call → share a **specific window or tab** (NOT your whole screen)
5. Click **Start Listening**
6. The AI hears the interviewer through your mic/speakers and answers automatically
7. Read the answer naturally — it's written to sound like you

## Tips

- Use **Natural & simple** mode for HR questions
- Use **STAR method** for "tell me about a time when..." questions  
- Use **Technical depth** for coding/system design rounds
- If audio detection misses something, just type it manually and hit Enter
- API key and resume are saved in localStorage — you won't need to re-enter them

## Privacy

- Your API key is stored only in your browser's localStorage
- Resume text is stored only in your browser's localStorage
- Nothing is stored on any server
- All API calls go directly from your browser to Anthropic

## Cost

- Claude Haiku (used here) costs ~$0.001 per answer — basically free
- Anthropic gives free credits when you sign up
