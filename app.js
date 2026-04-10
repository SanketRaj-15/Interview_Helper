// ── State ──────────────────────────────────────────────
let resumeContent = '';
let answerMode = 'natural';
let isListening = false;
let recognition = null;
let silenceTimer = null;
let pendingText = '';
let waveInterval = null;
let history = [];

// ── On load: restore saved data ────────────────────────
window.onload = () => {
  const savedKey = localStorage.getItem('copilot_apikey');
  if (savedKey) document.getElementById('apiKeyInput').value = savedKey;

  const savedResume = localStorage.getItem('copilot_resume');
  if (savedResume) {
    resumeContent = savedResume;
    document.getElementById('resumePaste').value = savedResume;
    document.getElementById('resumeBox').classList.add('ok');
    document.getElementById('resumeLabel').textContent = '✓ Resume loaded from last session';
    document.getElementById('resumeLabel').classList.add('ok');
  }
};

// ── API Key ─────────────────────────────────────────────
function saveApiKey() {
  const key = document.getElementById('apiKeyInput').value.trim();
  localStorage.setItem('copilot_apikey', key);
}

function getApiKey() {
  return document.getElementById('apiKeyInput').value.trim();
}

// ── Resume ──────────────────────────────────────────────
function loadResume(e) {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = ev => {
    resumeContent = ev.target.result;
    localStorage.setItem('copilot_resume', resumeContent);
    document.getElementById('resumeBox').classList.add('ok');
    const lbl = document.getElementById('resumeLabel');
    lbl.classList.add('ok');
    lbl.textContent = '✓ ' + file.name;
    addMsg('a', 'Resume loaded! Every answer will now be tailored to your background.');
  };
  reader.readAsText(file);
}

function saveResumePaste() {
  resumeContent = document.getElementById('resumePaste').value.trim();
  localStorage.setItem('copilot_resume', resumeContent);
}

// ── Mode ────────────────────────────────────────────────
function setMode(btn, mode) {
  document.querySelectorAll('.mode-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  answerMode = mode;
}

// ── Chat helpers ────────────────────────────────────────
function addMsg(role, text, thinking = false) {
  const chat = document.getElementById('chat');
  const div = document.createElement('div');
  div.className = 'msg ' + role;
  const lbl = document.createElement('div');
  lbl.className = 'msg-lbl';
  lbl.textContent = role === 'q' ? 'Interviewer (heard)' : 'Co-Pilot';
  const bub = document.createElement('div');
  bub.className = 'bubble' + (thinking ? ' thinking' : '');
  bub.innerHTML = text;
  div.appendChild(lbl);
  div.appendChild(bub);
  chat.appendChild(div);
  chat.scrollTop = chat.scrollHeight;
  return bub;
}

// ── Listening ───────────────────────────────────────────
function toggleListening() {
  if (isListening) stopListening();
  else startListening();
}

function startListening() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) {
    addMsg('a', 'Your browser does not support speech recognition. Please use Google Chrome. You can still type questions manually.');
    return;
  }
  if (!getApiKey()) {
    addMsg('a', 'Please enter your Anthropic API key in the sidebar first.');
    return;
  }

  recognition = new SR();
  recognition.continuous = true;
  recognition.interimResults = true;
  recognition.lang = 'en-US';

  recognition.onstart = () => {
    isListening = true;
    const btn = document.getElementById('micBtn');
    btn.textContent = '⏹ Stop Listening';
    btn.classList.remove('start');
    btn.classList.add('stop');
    document.getElementById('liveDot').classList.add('active');
    document.getElementById('statusPill').textContent = 'Listening...';
    document.getElementById('waveform').classList.add('visible');
    startWave();
    document.getElementById('heardText').textContent = 'Listening to meeting audio...';
  };

  recognition.onresult = (e) => {
    let interim = '', final = '';
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const t = e.results[i][0].transcript;
      if (e.results[i].isFinal) final += t;
      else interim += t;
    }
    document.getElementById('heardText').textContent = interim || final || '...';
    if (final) {
      pendingText += ' ' + final;
      clearTimeout(silenceTimer);
      silenceTimer = setTimeout(() => {
        const q = pendingText.trim();
        pendingText = '';
        if (q.split(' ').length >= 5 && isLikelyQuestion(q)) {
          processQuestion(q);
        }
      }, 2000);
    }
  };

  recognition.onerror = (e) => {
    if (e.error === 'not-allowed') {
      addMsg('a', 'Microphone access was denied. Please allow microphone in Chrome settings (click the lock icon in address bar) and reload the page.');
      stopListening();
    }
  };

  recognition.onend = () => {
    if (isListening) recognition.start();
  };

  recognition.start();
}

function stopListening() {
  isListening = false;
  if (recognition) { recognition.onend = null; recognition.stop(); }
  const btn = document.getElementById('micBtn');
  btn.textContent = '🎙 Start Listening';
  btn.classList.add('start');
  btn.classList.remove('stop');
  document.getElementById('liveDot').classList.remove('active');
  document.getElementById('statusPill').textContent = 'Ready';
  document.getElementById('waveform').classList.remove('visible');
  document.getElementById('heardText').textContent = 'Not listening — click Start Listening';
  stopWave();
}

function startWave() {
  const ids = ['b1','b2','b3','b4','b5'];
  waveInterval = setInterval(() => {
    ids.forEach(id => {
      document.getElementById(id).style.height = (4 + Math.random() * 18) + 'px';
    });
  }, 120);
}

function stopWave() { clearInterval(waveInterval); }

// ── Question detection ──────────────────────────────────
function isLikelyQuestion(text) {
  const lower = text.toLowerCase();
  const keywords = [
    'tell me','describe','explain','what','why','how','where','when','who','which',
    'can you','have you','do you','are you','would you','could you','walk me through',
    'share','give me','talk about','experience','challenge','strength','weakness',
    'yourself','background','previous','project','team','handle','approach',
    'why should','hire you','salary','available','notice period','goal','future'
  ];
  return keywords.some(k => lower.includes(k));
}

function processQuestion(text) {
  addMsg('q', text);
  getAnswer(text);
}

function quickAsk(q) {
  addMsg('q', q);
  getAnswer(q);
}

function sendManual() {
  const el = document.getElementById('manualInput');
  const q = el.value.trim();
  if (!q) return;
  el.value = '';
  el.style.height = 'auto';
  addMsg('q', q);
  getAnswer(q);
}

// ── AI Answer ───────────────────────────────────────────
async function getAnswer(question) {
  const apiKey = getApiKey();
  if (!apiKey) {
    addMsg('a', 'Please add your Anthropic API key in the sidebar. Get one free at console.anthropic.com');
    return;
  }

  const thinkingBubble = addMsg('a', 'Thinking...', true);
  document.getElementById('statusPill').textContent = 'Answering...';

  const styles = {
    natural: 'Answer naturally and simply like a confident, real candidate speaking. Use easy words. Be warm and genuine. 3-5 sentences.',
    star:    'Answer using STAR format: Situation, Task, Action, Result. Keep it conversational, not robotic. Label each part briefly.',
    technical: 'Give a technically detailed, accurate answer. Show real depth. Use specific examples and terminology where relevant.',
    short:   'Answer in maximum 2 sentences. Super confident and direct.'
  };

  const systemPrompt = `You are a private AI assistant helping someone in a LIVE job interview RIGHT NOW.

CANDIDATE RESUME / BACKGROUND:
${resumeContent || 'No resume provided — give strong, general best-practice answers.'}

ANSWER STYLE: ${styles[answerMode]}

STRICT RULES:
- Write in first person, as if YOU are the candidate speaking out loud
- Use simple, natural, human words — no corporate buzzwords or AI-sounding phrases
- No bullet points — write in flowing sentences only
- Do NOT start with "Great question", "Certainly", "Of course", or any filler phrase
- Just give the answer directly and confidently
- Sound like a real person, not a chatbot
- If resume is provided, reference actual experience from it when relevant
- Keep answers concise enough to speak aloud naturally`;

  history.push({ role: 'user', content: 'Interview question: ' + question });
  if (history.length > 20) history = history.slice(-20);

  try {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true'
      },
      body: JSON.stringify({
        model: 'claude-haiku-4-5-20251001',
        max_tokens: 600,
        system: systemPrompt,
        messages: history
      })
    });

    const data = await res.json();

    if (data.error) {
      thinkingBubble.classList.remove('thinking');
      thinkingBubble.textContent = 'API error: ' + data.error.message;
      history.pop();
    } else {
      const answer = data.content?.[0]?.text || 'Could not generate answer.';
      history.push({ role: 'assistant', content: answer });
      thinkingBubble.classList.remove('thinking');
      thinkingBubble.textContent = answer;
    }
  } catch (err) {
    thinkingBubble.classList.remove('thinking');
    thinkingBubble.textContent = 'Network error. Check your internet connection and try again.';
    history.pop();
  }

  document.getElementById('statusPill').textContent = isListening ? 'Listening...' : 'Ready';
  document.getElementById('chat').scrollTop = document.getElementById('chat').scrollHeight;
}
