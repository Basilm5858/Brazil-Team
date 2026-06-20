/* =========================================================
   script.js — منطق تحدي منتخب البرازيل
   ========================================================= */

(() => {
  'use strict';

  /* =========================================================
     إعداد قابل للتعديل: ضع هنا رابط الفورم الخاص بالتسجيل
     ========================================================= */
  const GOOGLE_FORM_URL = 'https://chat.whatsapp.com/L9E7ZcCIrffFfCvf4eLVFn';

  /* ===================== الحالة العامة ===================== */
  const state = {
    playerName: '',
    order: [],
    currentIndex: 0,
    score: 0,
    locked: false,
  };

  /* ===================== عناصر DOM ===================== */
  const screens = {
    start: document.getElementById('screen-start'),
    quiz: document.getElementById('screen-quiz'),
    result: document.getElementById('screen-result'),
  };

  const nameInput = document.getElementById('nameInput');
  const startBtn = document.getElementById('startBtn');
  const nameHint = document.getElementById('nameHint');

  const categoryPill = document.getElementById('categoryPill');
  const ledCounter = document.getElementById('ledCounter');
  const ledTrack = document.getElementById('ledTrack');
  const questionText = document.getElementById('questionText');
  const optionsGrid = document.getElementById('optionsGrid');
  const feedbackLine = document.getElementById('feedbackLine');

  const resultIcon = document.getElementById('resultIcon');
  const resultHeadline = document.getElementById('resultHeadline');
  const jerseyScore = document.getElementById('jerseyScore');
  const resultText = document.getElementById('resultText');
  const resultBreakdown = document.getElementById('resultBreakdown');
  const resultActions = document.getElementById('resultActions');

  /* ===================== أيقونات SVG جاهزة ===================== */
  const TROPHY_SVG = `
    <svg viewBox="0 0 100 100" class="result-trophy" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path d="M20 22 C4 22 4 46 22 50" fill="none" stroke="#f0b400" stroke-width="6" stroke-linecap="round"/>
      <path d="M80 22 C96 22 96 46 78 50" fill="none" stroke="#f0b400" stroke-width="6" stroke-linecap="round"/>
      <path d="M22 18 H78 C78 46 66 60 50 60 C34 60 22 46 22 18 Z" fill="#ffd400" stroke="#0e1f14" stroke-width="3"/>
      <rect x="45" y="60" width="10" height="14" fill="#ffd400" stroke="#0e1f14" stroke-width="3"/>
      <rect x="32" y="74" width="36" height="9" rx="2" fill="#006b3c" stroke="#0e1f14" stroke-width="3"/>
      <rect x="26" y="83" width="48" height="10" rx="2" fill="#1b3f8b" stroke="#0e1f14" stroke-width="3"/>
      <path d="M50 25 l3.5 7.2 7.9 1.1-5.7 5.6 1.3 7.9-7-3.7-7 3.7 1.3-7.9-5.7-5.6 7.9-1.1z" fill="#0e1f14"/>
    </svg>`;

  const RETRY_ICON_SVG = `
    <svg viewBox="0 0 100 100" class="result-trophy" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <circle cx="50" cy="50" r="40" fill="#1b3f8b" stroke="#0e1f14" stroke-width="3"/>
      <path d="M50 22 a28 28 0 1 1 -19.8 8.2" fill="none" stroke="#ffd400" stroke-width="7" stroke-linecap="round"/>
      <path d="M28 16 L31 32 L15 30 Z" fill="#ffd400"/>
    </svg>`;

  /* ===================== شريط التقدم LED ===================== */
  function buildLedTrack(total) {
    ledTrack.innerHTML = '';
    for (let i = 0; i < total; i++) {
      const seg = document.createElement('div');
      seg.className = 'led-segment';
      ledTrack.appendChild(seg);
    }
  }

  function updateLedTrack(answeredCount) {
    const segs = ledTrack.children;
    for (let i = 0; i < segs.length; i++) {
      segs[i].classList.toggle('lit', i < answeredCount);
    }
  }

  /* ===================== أدوات مساعدة ===================== */
  function shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  function showScreen(name) {
    Object.values(screens).forEach((el) => el.classList.remove('active'));
    screens[name].classList.add('active');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* ===================== الصوت (Web Audio API) ===================== */
  let audioCtx = null;

  function getAudioCtx() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!audioCtx) audioCtx = new AC();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    return audioCtx;
  }

  function tone(freq, start, duration, type = 'sine', gainPeak = 0.18) {
    const ctx = getAudioCtx();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime + start);
    gain.gain.setValueAtTime(0, ctx.currentTime + start);
    gain.gain.linearRampToValueAtTime(gainPeak, ctx.currentTime + start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + start + duration);
    osc.connect(gain).connect(ctx.destination);
    osc.start(ctx.currentTime + start);
    osc.stop(ctx.currentTime + start + duration + 0.05);
  }

  // يحاول تشغيل ملف صوتي حقيقي من assets/sounds أولاً،
  // وإن لم يكن موجودًا (أو فشل التحميل) يستخدم صوتًا مُولَّدًا بديلاً
  function playFileThenFallback(path, fallbackFn) {
    try {
      const audio = new Audio(path);
      audio.volume = 0.7;
      let handled = false;
      const onFail = () => {
        if (handled) return;
        handled = true;
        fallbackFn();
      };
      audio.addEventListener('error', onFail, { once: true });
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(onFail);
      }
    } catch (e) {
      fallbackFn();
    }
  }

  function playCorrectSound() {
    playFileThenFallback('assets/sounds/correct.mp3', () => {
      tone(523.25, 0, 0.15, 'triangle');
      tone(659.25, 0.12, 0.15, 'triangle');
      tone(784.0, 0.24, 0.25, 'triangle');
    });
  }

  function playWrongSound() {
    playFileThenFallback('assets/sounds/wrong.mp3', () => {
      tone(220, 0, 0.18, 'sawtooth', 0.13);
      tone(164.8, 0.14, 0.3, 'sawtooth', 0.13);
    });
  }

  function playCelebrationSound() {
    playFileThenFallback('assets/sounds/celebration.mp3', () => {
      const notes = [523.25, 587.33, 659.25, 698.46, 784.0, 880.0, 1046.5];
      notes.forEach((f, i) => tone(f, i * 0.09, 0.22, 'triangle', 0.15));
    });
  }

  /* ===================== الكونفيتي ===================== */
  function launchConfetti() {
    const canvas = document.getElementById('confettiCanvas');
    if (!canvas || !canvas.getContext) return;
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const ctx = canvas.getContext('2d');

    const colors = ['#ffd400', '#006b3c', '#1b3f8b', '#fff7e3', '#e2483b'];
    const count = 140;
    const pieces = [];

    for (let i = 0; i < count; i++) {
      pieces.push({
        x: Math.random() * canvas.width,
        y: -20 - Math.random() * canvas.height * 0.6,
        size: 6 + Math.random() * 6,
        color: colors[Math.floor(Math.random() * colors.length)],
        speedY: 2 + Math.random() * 3,
        speedX: -1.5 + Math.random() * 3,
        rotation: Math.random() * 360,
        rotationSpeed: -8 + Math.random() * 16,
        shape: Math.random() > 0.5 ? 'rect' : 'circle',
      });
    }

    let frame = 0;
    const maxFrames = 260;

    function draw() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      pieces.forEach((p) => {
        p.x += p.speedX;
        p.y += p.speedY;
        p.rotation += p.rotationSpeed;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate((p.rotation * Math.PI) / 180);
        ctx.fillStyle = p.color;
        if (p.shape === 'rect') {
          ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, p.size / 2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      });

      frame++;
      if (frame < maxFrames) {
        requestAnimationFrame(draw);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    }
    draw();
  }

  window.addEventListener('resize', () => {
    const canvas = document.getElementById('confettiCanvas');
    if (canvas) {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    }
  });

  /* ===================== منطق الأسئلة ===================== */
  function renderQuestion() {
    state.locked = false;
    const qIndex = state.order[state.currentIndex];
    const q = QUIZ_QUESTIONS[qIndex];

    categoryPill.textContent = q.category === 'brazil' ? '⚽ سؤال برازيل' : '👕 سؤال فرز';
    categoryPill.classList.toggle('cat-sorting', q.category === 'sorting');

    ledCounter.textContent = `${state.currentIndex + 1}/${QUIZ_QUESTIONS.length}`;
    updateLedTrack(state.currentIndex);

    questionText.textContent = q.question;
    feedbackLine.textContent = '';
    feedbackLine.className = 'feedback-line';

    const shuffledOptions = shuffle([...q.options]);
    optionsGrid.innerHTML = '';
    shuffledOptions.forEach((optText) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'option-btn';
      btn.textContent = optText;
      btn.addEventListener('click', () => handleAnswer(btn, optText, q.correct));
      optionsGrid.appendChild(btn);
    });
  }

  function handleAnswer(btn, chosenText, correctText) {
    if (state.locked) return;
    state.locked = true;

    const allBtns = optionsGrid.querySelectorAll('.option-btn');
    allBtns.forEach((b) => { b.disabled = true; });

    const isCorrect = chosenText === correctText;

    if (isCorrect) {
      btn.classList.add('correct');
      state.score += 1;
      feedbackLine.textContent = 'إجابة صحيحة! 👏';
      feedbackLine.classList.add('is-correct');
      playCorrectSound();
    } else {
      btn.classList.add('wrong');
      feedbackLine.textContent = 'إجابة غير صحيحة';
      feedbackLine.classList.add('is-wrong');
      playWrongSound();
      allBtns.forEach((b) => {
        if (b.textContent === correctText) b.classList.add('correct');
      });
    }

    updateLedTrack(state.currentIndex + 1);

    setTimeout(() => {
      goToNextQuestion();
    }, 1100);
  }

  function goToNextQuestion() {
    state.currentIndex += 1;
    if (state.currentIndex >= QUIZ_QUESTIONS.length) {
      showResult();
    } else {
      renderQuestion();
    }
  }

  /* ===================== البدء والنتيجة ===================== */
  function startQuiz() {
    const name = nameInput.value.trim();
    if (!name) {
      nameHint.textContent = 'من فضلك اكتب اسمك أولاً ✍️';
      nameHint.classList.add('error');
      nameInput.focus();
      return;
    }
    nameHint.textContent = '';
    nameHint.classList.remove('error');

    state.playerName = name;
    state.order = QUIZ_QUESTIONS.map((_, i) => i);
    state.currentIndex = 0;
    state.score = 0;

    buildLedTrack(QUIZ_QUESTIONS.length);
    showScreen('quiz');
    renderQuestion();
  }

  function showResult() {
    const total = QUIZ_QUESTIONS.length;
    const percentage = Math.round((state.score / total) * 100);
    const passed = percentage >= PASS_PERCENTAGE;

    jerseyScore.textContent = `${percentage}%`;
    resultBreakdown.textContent = `✅ ${state.score} من ${total} إجابة صحيحة`;
    resultActions.innerHTML = '';

    if (passed) {
      resultIcon.innerHTML = TROPHY_SVG;
      resultHeadline.textContent = `🏆 مبروك يا ${state.playerName}!`;
      resultText.innerHTML =
        `أنت الآن <strong>لاعب رسمي</strong> في منتخب البرازيل<br>لنشاط فرز الملابس التطوعي 🇧🇷`;

      const certBtn = document.createElement('button');
      certBtn.type = 'button';
      certBtn.className = 'btn btn-primary';
      certBtn.textContent = '📜 احصل على شهادتك';
      certBtn.addEventListener('click', goToCertificate);

      const joinBtn = document.createElement('a');
      joinBtn.className = 'btn btn-secondary';
      joinBtn.textContent = '🇧🇷 انضم لفريق البرازيل الآن';
      joinBtn.href = GOOGLE_FORM_URL;
      joinBtn.target = '_blank';
      joinBtn.rel = 'noopener noreferrer';

      const retryBtn = document.createElement('button');
      retryBtn.type = 'button';
      retryBtn.className = 'btn btn-ghost';
      retryBtn.textContent = 'إعادة التحدي 🔁';
      retryBtn.addEventListener('click', resetQuiz);

      resultActions.append(certBtn, joinBtn, retryBtn);

      saveResultToStorage(percentage);
      playCelebrationSound();
      launchConfetti();
    } else {
      resultIcon.innerHTML = RETRY_ICON_SVG;
      resultHeadline.textContent = `محاولة جيدة يا ${state.playerName}! 💪`;
      resultText.innerHTML =
        `تحتاج إلى <strong>${PASS_PERCENTAGE}%</strong> على الأقل لتصبح لاعبًا رسميًا.<br>جرّب مرة أخرى، أنت قادر تنجح! ⚽`;

      const retryBtn = document.createElement('button');
      retryBtn.type = 'button';
      retryBtn.className = 'btn btn-primary';
      retryBtn.textContent = 'حاول مرة أخرى ⚽';
      retryBtn.addEventListener('click', resetQuiz);
      resultActions.append(retryBtn);
    }

    showScreen('result');
  }

  function resetQuiz() {
    state.currentIndex = 0;
    state.score = 0;
    nameInput.value = state.playerName;
    showScreen('start');
  }

  function saveResultToStorage(percentage) {
    try {
      localStorage.setItem('brazilQuiz_playerName', state.playerName);
      localStorage.setItem('brazilQuiz_score', String(state.score));
      localStorage.setItem('brazilQuiz_total', String(QUIZ_QUESTIONS.length));
      localStorage.setItem('brazilQuiz_percentage', String(percentage));
      localStorage.setItem('brazilQuiz_date', new Date().toISOString());
    } catch (e) {
      /* تجاهل بهدوء إن لم يكن التخزين المحلي متاحًا */
    }
  }

  function goToCertificate() {
    window.location.href = 'certificate.html';
  }

  /* ===================== التهيئة ===================== */
  function init() {
    startBtn.addEventListener('click', startQuiz);
    nameInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') startQuiz();
    });
    nameInput.addEventListener('input', () => {
      nameHint.textContent = '';
      nameHint.classList.remove('error');
    });
  }

  document.addEventListener('DOMContentLoaded', init);
})();
