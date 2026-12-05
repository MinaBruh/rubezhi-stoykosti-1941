/**
 * js/morse.js
 * Интерактивная мини-игра «Пост радиста 1941 — Шифрограмма Морзе»
 * Синтез телеграфного ключа CW и радиоэфира через Web Audio API
 */

document.addEventListener("DOMContentLoaded", () => {
  if (window.lucide && typeof window.lucide.createIcons === "function") {
    window.lucide.createIcons();
  }

  const RUSSIAN_MORSE = [
    { ch: "А", code: ".-", mnemonic: "ай-да" },
    { ch: "Б", code: "-...", mnemonic: "ба-ки-те-кут" },
    { ch: "В", code: ".--", mnemonic: "ви-да-ла" },
    { ch: "Г", code: "--.", mnemonic: "га-ра-жи" },
    { ch: "Д", code: "-..", mnemonic: "до-ми-ки" },
    { ch: "Е", code: ".", mnemonic: "есть" },
    { ch: "Ж", code: "...-", mnemonic: "жи-ви-те-так" },
    { ch: "З", code: "--..", mnemonic: "за-ка-ти-ки" },
    { ch: "И", code: "..", mnemonic: "и-ди" },
    { ch: "Й", code: ".---", mnemonic: "й-о-да-лой" },
    { ch: "К", code: "-.-", mnemonic: "как-же-так" },
    { ch: "Л", code: ".-..", mnemonic: "лу-на-ти-ки" },
    { ch: "М", code: "--", mnemonic: "ма-ма" },
    { ch: "Н", code: "-.", mnemonic: "но-мер" },
    { ch: "О", code: "---", mnemonic: "о-ко-ло" },
    { ch: "П", code: ".--.", mnemonic: "пи-ла-по-ёт" },
    { ch: "Р", code: ".-.", mnemonic: "ре-ша-ет" },
    { ch: "С", code: "...", mnemonic: "си-не-е" },
    { ch: "Т", code: "-", mnemonic: "так" },
    { ch: "У", code: "..-", mnemonic: "у-нес-ло" },
    { ch: "Ф", code: "..-.", mnemonic: "фи-ли-мон-чик" },
    { ch: "Х", code: "....", mnemonic: "хи-ми-чи-те" },
    { ch: "Ц", code: "-.-.", mnemonic: "ца-пли-ца-пли" },
    { ch: "Ч", code: "---.", mnemonic: "че-ло-ве-чик" },
    { ch: "Ш", code: "----", mnemonic: "ша-ро-ва-ры" },
    { ch: "Щ", code: "--.-", mnemonic: "ща-вам-не-тут" },
    { ch: "Ь", code: "-..-", mnemonic: "знак-мяг-кий-знак" },
    { ch: "Ы", code: "-.--", mnemonic: "ы-не-на-до" },
    { ch: "Э", code: "..-..", mnemonic: "э-ле-ро-ни-ки" },
    { ch: "Ю", code: "..--", mnemonic: "ю-ли-а-на" },
    { ch: "Я", code: ".-.-", mnemonic: "я-мал-я-мал" }
  ];

  const MORSE_MAP = {};
  RUSSIAN_MORSE.forEach((item) => {
    MORSE_MAP[item.ch] = item.code;
  });

  // 5 исторических шифрограмм по теме Битвы за Москву (1941–1942)
  const CHALLENGES = [
    {
      id: 1,
      freq: 188,
      band: "ДВ",
      answer: "ТУЛА",
      briefing: "Перехват с Южного направления (50-я армия). Название города-оружейника, выдержавшего 43 дня боёв в полуокружении.",
      structure: "1 СЛОВО • 4 БУКВЫ",
      successNote: "Верно! Тула стала неприступным южным бастионом на пути 2-й танковой армии Гудериана."
    },
    {
      id: 2,
      freq: 242,
      band: "ДВ",
      answer: "РУБЕЖ",
      briefing: "Срочная шифрограмма Западного фронта. Тактическая линия обороны на подступах к столице.",
      structure: "1 СЛОВО • 5 БУКВ",
      successNote: "Верно! Семь подмосковных и тульских рубежей остановили врага осенью 1941 года."
    },
    {
      id: 3,
      freq: 315,
      band: "СВ",
      answer: "ТАЙФУН",
      briefing: "Разведдонесение. Кодовое название немецкой операции по захвату Москвы осенью 1941 года.",
      structure: "1 СЛОВО • 6 БУКВ",
      successNote: "Верно! План вермахта «Тайфун» провалился в декабре 1941 года под Москвой."
    },
    {
      id: 4,
      freq: 412,
      band: "СВ",
      answer: "КЛИН ВЗЯТ",
      briefing: "Боевое донесение 15 декабря 1941 года от штаба 30-й и 1-й ударной армий с Ленинградского шоссе.",
      structure: "2 СЛОВА • 4 + 4 БУКВЫ",
      successNote: "Верно! Освобождение Клина в декабре 1941 года открыло путь к разгрому вражеских танковых групп."
    },
    {
      id: 5,
      freq: 495,
      band: "СВ",
      answer: "ПОЗАДИ МОСКВА",
      briefing: "Главная радиограмма ноября 1941 года с Волоколамского рубежа (знаменитые слова политрука В. Г. Клочкова).",
      structure: "2 СЛОВА • 6 + 6 БУКВ",
      successNote: "Верно! «Отступать некуда — позади Москва!» — боевой клич защитников столицы."
    }
  ];

  // Элементы DOM
  const etherToggleBtn = document.getElementById("morse-ether-toggle");
  const progressPill = document.getElementById("morse-progress-pill");
  const scorePill = document.getElementById("morse-score-pill");
  const channelPillsEl = document.getElementById("morse-channel-pills");
  const channelCodeEl = document.getElementById("receiver-channel-code");
  const dialBandEl = document.getElementById("dial-band-label");
  const dialFreqEl = document.getElementById("dial-freq-value");
  const dialMarkersEl = document.getElementById("morse-dial-markers");
  const dialNeedleEl = document.getElementById("morse-dial-needle");
  const briefingEl = document.getElementById("receiver-briefing");
  const tapeEl = document.getElementById("telegraph-tape");
  const tapeCountEl = document.getElementById("tape-letter-count");
  const magicEyeEl = document.getElementById("morse-magic-eye");
  const cwLampEl = document.getElementById("morse-cw-lamp");
  const playBtn = document.getElementById("morse-play-btn");
  const speedBtns = document.querySelectorAll(".speed-btn");
  const hintBtn = document.getElementById("morse-hint-btn");
  const blankNumEl = document.getElementById("blank-num");
  const blankStructureEl = document.getElementById("blank-structure-hint");
  const blankSlotsEl = document.getElementById("blank-slots");
  const answerForm = document.getElementById("morse-answer-form");
  const answerInput = document.getElementById("morse-answer-input");
  const clearBtn = document.getElementById("morse-clear-btn");
  const submitBtn = document.getElementById("morse-submit-btn");
  const nextBtn = document.getElementById("morse-next-btn");
  const feedbackEl = document.getElementById("morse-feedback");
  const alphabetGridEl = document.getElementById("morse-alphabet-grid");
  const manualModeBtns = document.querySelectorAll(".manual-mode-btn");
  const cwKeyBtn = document.getElementById("manual-cw-key");
  const workspaceEl = document.getElementById("morse-workspace");
  const completeEl = document.getElementById("morse-complete-screen");
  const finalTitleEl = document.getElementById("morse-final-title");
  const finalDescEl = document.getElementById("morse-final-desc");
  const completeLogEl = document.getElementById("complete-decoded-log");
  const restartBtn = document.getElementById("morse-restart-btn");

  let currentIdx = 0;
  let speedScale = 0.72;
  let etherNoiseOn = true;
  let manualClickMode = "listen";
  let isTransmitting = false;
  let transmissionTimers = [];
  let hintedIndices = new Set();
  const solvedIds = new Set();

  // Web Audio API синтезатор телеграфа 1941
  let audioCtx = null;
  let masterGain = null;
  let etherGain = null;
  let etherSrc = null;
  let manualKeyOsc = null;
  let manualKeyGain = null;

  function ensureAudio() {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      audioCtx = new Ctx();
      masterGain = audioCtx.createGain();
      masterGain.gain.value = 0.72;
      masterGain.connect(audioCtx.destination);
    }
    if (audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function ensureEtherHiss() {
    const ctx = ensureAudio();
    if (!ctx || etherSrc) return;

    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      last = (last + 0.05 * w) / 1.05;
      const crackle = Math.random() > 0.9985 ? (Math.random() * 0.4 - 0.2) : 0;
      ch[i] = last * 0.8 + crackle;
    }

    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;

    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 1150;
    bp.Q.value = 0.9;

    const g = ctx.createGain();
    g.gain.value = etherNoiseOn ? 0.04 : 0;

    src.connect(bp);
    bp.connect(g);
    g.connect(masterGain);
    src.start();

    etherSrc = src;
    etherGain = g;
  }

  function updateEtherVolume(activePlay) {
    if (!etherGain || !audioCtx) return;
    const target = etherNoiseOn ? (activePlay ? 0.08 : 0.025) : 0;
    etherGain.gain.setTargetAtTime(target, audioCtx.currentTime, 0.05);
  }

  function playMorseBeep(startTime, durationSec, freq = 760) {
    const ctx = ensureAudio();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, startTime);

    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(0.24, startTime + 0.008);
    env.gain.setValueAtTime(0.24, Math.max(startTime + 0.01, startTime + durationSec - 0.008));
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + durationSec);

    osc.connect(env);
    env.connect(masterGain);
    osc.start(startTime);
    osc.stop(startTime + durationSec + 0.015);
  }

  function playTelemetryConfirm(ok) {
    const ctx = ensureAudio();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (ok) {
      [587.33, 880].forEach((f, i) => playMorseBeep(now + i * 0.1, 0.16, f));
    } else {
      playMorseBeep(now, 0.22, 220);
    }
  }

  function formatPrettyMorse(code) {
    return code.replace(/\./g, "•").replace(/-/g, "—");
  }

  function normalizeText(str) {
    return (str || "")
      .toUpperCase()
      .replace(/Ё/g, "Е")
      .replace(/[^А-Я\s]/g, "")
      .replace(/\s+/g, " ")
      .trim();
  }

  function setBeamState(lit) {
    if (magicEyeEl) magicEyeEl.classList.toggle("is-beaming", lit);
    if (cwLampEl) cwLampEl.classList.toggle("is-lit", lit);
  }

  function stopTransmission() {
    transmissionTimers.forEach((t) => clearTimeout(t));
    transmissionTimers = [];
    isTransmitting = false;
    setBeamState(false);
    updateEtherVolume(false);
    if (tapeEl) {
      tapeEl.querySelectorAll(".tape-token").forEach((el) => el.classList.remove("is-transmitting"));
    }
    if (playBtn) {
      playBtn.innerHTML = '<i data-lucide="play"></i><span>ПРИНЯТЬ ПЕРЕДАЧУ</span>';
      if (window.lucide) window.lucide.createIcons();
    }
  }

  function playLetterSequence(letters, tokenEls = []) {
    stopTransmission();
    const ctx = ensureAudio();
    if (!ctx) return;
    ensureEtherHiss();

    isTransmitting = true;
    updateEtherVolume(true);
    if (playBtn) {
      playBtn.innerHTML = '<i data-lucide="square"></i><span>ОСТАНОВИТЬ ПРИЁМ</span>';
      if (window.lucide) window.lucide.createIcons();
    }

    const dotSec = 0.082 / speedScale;
    const dashSec = dotSec * 3;
    const symGap = dotSec;
    const charGap = dotSec * 3.2;
    const wordGap = dotSec * 6.5;

    let offset = 0.08;
    const startClock = ctx.currentTime;

    letters.forEach((entry, idx) => {
      if (entry.isSpace) {
        offset += wordGap;
        return;
      }
      const tokenEl = tokenEls[idx];
      const charStart = offset;
      const code = MORSE_MAP[entry.ch] || "";

      if (tokenEl) {
        transmissionTimers.push(
          setTimeout(() => {
            tokenEls.forEach((el) => el && el.classList.remove("is-transmitting"));
            tokenEl.classList.add("is-transmitting");
          }, charStart * 1000)
        );
      }

      for (let i = 0; i < code.length; i++) {
        const dur = code[i] === "-" ? dashSec : dotSec;
        playMorseBeep(startClock + offset, dur, 760);

        const onMs = offset * 1000;
        const offMs = (offset + dur) * 1000;
        transmissionTimers.push(setTimeout(() => setBeamState(true), onMs));
        transmissionTimers.push(setTimeout(() => setBeamState(false), offMs));

        offset += dur + symGap;
      }

      offset += charGap;
    });

    transmissionTimers.push(
      setTimeout(() => {
        stopTransmission();
      }, (offset + 0.15) * 1000)
    );
  }

  function playChallengeTransmission() {
    if (isTransmitting) {
      stopTransmission();
      return;
    }
    const ch = CHALLENGES[currentIdx];
    const entries = ch.answer.split("").map((c) => ({ ch: c, isSpace: c === " " }));
    const tokenNodes = Array.from(tapeEl ? tapeEl.children : []);
    playLetterSequence(entries, tokenNodes);
  }

  function renderChannelPillsAndDial() {
    if (channelPillsEl) {
      channelPillsEl.innerHTML = CHALLENGES.map(
        (item, idx) => `
          <button
            type="button"
            class="morse-chan-btn${idx === currentIdx ? " is-active" : ""}${solvedIds.has(item.id) ? " is-solved" : ""}"
            data-idx="${idx}"
          >
            №0${idx + 1} • ${item.freq} кГц
          </button>`
      ).join("");

      channelPillsEl.querySelectorAll(".morse-chan-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          loadChallenge(Number(btn.dataset.idx));
        });
      });
    }

    if (dialMarkersEl) {
      const minF = 160;
      const maxF = 520;
      dialMarkersEl.innerHTML = CHALLENGES.map((item, idx) => {
        const pct = ((item.freq - minF) / (maxF - minF)) * 100;
        return `<span class="dial-freq-marker${idx === currentIdx ? " is-active" : ""}" style="left: ${pct.toFixed(1)}%">${item.freq}</span>`;
      }).join("");

      const activePct = ((CHALLENGES[currentIdx].freq - minF) / (maxF - minF)) * 100;
      if (dialNeedleEl) dialNeedleEl.style.left = `${activePct.toFixed(1)}%`;
    }
  }

  function renderBlankSlots() {
    const ch = CHALLENGES[currentIdx];
    const typed = normalizeText(answerInput ? answerInput.value : "").replace(/\s/g, "");
    let letterSlotPos = 0;

    if (!blankSlotsEl) return;
    blankSlotsEl.innerHTML = ch.answer
      .split("")
      .map((char, rawIdx) => {
        if (char === " ") {
          return '<span class="blank-slot-space" aria-hidden="true"></span>';
        }
        const isHint = hintedIndices.has(rawIdx);
        const displayChar = isHint ? char : (typed[letterSlotPos] || "");
        letterSlotPos += 1;
        return `<span class="blank-slot${isHint ? " is-hinted" : ""}">${displayChar}</span>`;
      })
      .join("");
  }

  function renderTelegraphTape() {
    const ch = CHALLENGES[currentIdx];
    if (!tapeEl) return;

    const letterCount = ch.answer.replace(/\s/g, "").length;
    if (tapeCountEl) {
      tapeCountEl.textContent = `${letterCount} ЗНАКОВ`;
    }

    tapeEl.innerHTML = ch.answer
      .split("")
      .map((char, idx) => {
        if (char === " ") {
          return '<span class="tape-word-gap" aria-hidden="true">/</span>';
        }
        const code = formatPrettyMorse(MORSE_MAP[char] || "");
        const hintLabel = hintedIndices.has(idx) ? char : "?";
        return `
          <button type="button" class="tape-token" data-char="${char}" title="Прослушать этот знак">
            <span class="tape-code">${code}</span>
            <span class="tape-hint-char">${hintLabel}</span>
          </button>`;
      })
      .join("");

    tapeEl.querySelectorAll(".tape-token").forEach((tok) => {
      tok.addEventListener("click", () => {
        playLetterSequence([{ ch: tok.dataset.char, isSpace: false }], [tok]);
      });
    });
  }

  function loadChallenge(idx) {
    stopTransmission();
    currentIdx = Math.max(0, Math.min(CHALLENGES.length - 1, idx));
    hintedIndices = new Set();

    const ch = CHALLENGES[currentIdx];
    if (progressPill) progressPill.textContent = `РАДИОГРАММА ${currentIdx + 1} ИЗ ${CHALLENGES.length}`;
    if (scorePill) scorePill.textContent = `РАСШИФРОВАНО: ${solvedIds.size} / ${CHALLENGES.length}`;
    if (channelCodeEl) channelCodeEl.textContent = `КАНАЛ №0${currentIdx + 1} • ${ch.band} ${ch.freq} кГц`;
    if (dialBandEl) dialBandEl.textContent = `ДИАПАЗОН: ${ch.band} • ТЕЛЕГРАФ`;
    if (dialFreqEl) dialFreqEl.textContent = `${ch.freq} кГц`;
    if (briefingEl) briefingEl.textContent = ch.briefing;
    if (blankNumEl) blankNumEl.textContent = `0${currentIdx + 1}`;
    if (blankStructureEl) blankStructureEl.textContent = ch.structure;

    const alreadySolved = solvedIds.has(ch.id);
    if (answerInput) {
      answerInput.value = alreadySolved ? ch.answer : "";
      answerInput.disabled = alreadySolved;
    }
    if (feedbackEl) {
      feedbackEl.className = `blank-feedback${alreadySolved ? " is-ok" : ""}`;
      feedbackEl.textContent = alreadySolved ? ch.successNote : "";
    }
    if (nextBtn) {
      nextBtn.classList.toggle("is-hidden", !alreadySolved);
      nextBtn.querySelector("span").textContent =
        currentIdx === CHALLENGES.length - 1 && solvedIds.size === CHALLENGES.length
          ? "ПОДВЕСТИ ИТОГ СМЕНЫ"
          : "СЛЕДУЮЩАЯ РАДИОГРАММА";
    }
    if (submitBtn) {
      submitBtn.disabled = alreadySolved;
    }

    renderChannelPillsAndDial();
    renderTelegraphTape();
    renderBlankSlots();
  }

  function renderAlphabetTable() {
    if (!alphabetGridEl) return;
    alphabetGridEl.innerHTML = RUSSIAN_MORSE.map(
      (item) => `
        <button type="button" class="morse-letter-card" data-char="${item.ch}" title="${item.ch} (${item.mnemonic})">
          <span class="morse-char">${item.ch}</span>
          <span class="morse-dots">${formatPrettyMorse(item.code)}</span>
          <span class="morse-mnemonic">${item.mnemonic}</span>
        </button>`
    ).join("");

    alphabetGridEl.querySelectorAll(".morse-letter-card").forEach((card) => {
      card.addEventListener("click", () => {
        const letter = card.dataset.char;
        playLetterSequence([{ ch: letter, isSpace: false }], []);
        if (manualClickMode === "input" && answerInput && !answerInput.disabled) {
          answerInput.value = (answerInput.value + letter).toUpperCase();
          answerInput.focus();
          renderBlankSlots();
        }
      });
    });
  }

  function showCompletionScreen() {
    stopTransmission();
    if (workspaceEl) workspaceEl.classList.add("is-hidden");
    if (completeEl) completeEl.classList.remove("is-hidden");

    const count = solvedIds.size;
    let title = "НАЧАЛЬНИК УЗЛА СВЯЗИ СТАВКИ";
    let desc = "Безупречная работа! Все 5 перехваченных радиограмм 1941 года приняты и расшифрованы без ошибок.";
    if (count < 5) {
      title = "СТАРШИЙ РАДИСТ ЗАПАДНОГО ФРОНТА";
      desc = `Расшифровано ${count} из ${CHALLENGES.length} донесений. Вы уверенно владеете телеграфным ключом и таблицей РККА.`;
    }
    if (finalTitleEl) finalTitleEl.textContent = title;
    if (finalDescEl) finalDescEl.textContent = desc;

    if (completeLogEl) {
      completeLogEl.innerHTML = CHALLENGES.map(
        (ch, i) => `
          <div class="decoded-log-row">
            <span>№0${i + 1} (${ch.freq} кГц)</span>
            <span class="decoded-log-word">${ch.answer}</span>
          </div>`
      ).join("");
    }
  }

  // Обработчики событий
  if (playBtn) playBtn.addEventListener("click", playChallengeTransmission);

  speedBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      speedScale = Number(btn.dataset.speed) || 0.72;
      speedBtns.forEach((b) => b.classList.toggle("is-active", b === btn));
      if (isTransmitting) playChallengeTransmission();
    });
  });

  if (hintBtn) {
    hintBtn.addEventListener("click", () => {
      const ch = CHALLENGES[currentIdx];
      const chars = ch.answer.split("");
      const nextHintIdx = chars.findIndex((c, idx) => c !== " " && !hintedIndices.has(idx));
      if (nextHintIdx !== -1) {
        hintedIndices.add(nextHintIdx);
        renderTelegraphTape();
        renderBlankSlots();
        playLetterSequence([{ ch: chars[nextHintIdx], isSpace: false }], []);
      }
    });
  }

  if (answerInput) {
    answerInput.addEventListener("input", renderBlankSlots);
  }

  if (clearBtn) {
    clearBtn.addEventListener("click", () => {
      if (answerInput && !answerInput.disabled) {
        answerInput.value = "";
        answerInput.focus();
        renderBlankSlots();
      }
    });
  }

  if (answerForm) {
    answerForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const ch = CHALLENGES[currentIdx];
      const userAnswer = normalizeText(answerInput.value);
      const expected = normalizeText(ch.answer);

      if (userAnswer === expected) {
        solvedIds.add(ch.id);
        playTelemetryConfirm(true);
        if (scorePill) scorePill.textContent = `РАСШИФРОВАНО: ${solvedIds.size} / ${CHALLENGES.length}`;
        if (feedbackEl) {
          feedbackEl.className = "blank-feedback is-ok";
          feedbackEl.textContent = ch.successNote;
        }
        answerInput.disabled = true;
        if (submitBtn) submitBtn.disabled = true;
        renderChannelPillsAndDial();

        if (nextBtn) {
          nextBtn.classList.remove("is-hidden");
          nextBtn.querySelector("span").textContent =
            solvedIds.size === CHALLENGES.length
              ? "ПОДВЕСТИ ИТОГ СМЕНЫ"
              : "СЛЕДУЮЩАЯ РАДИОГРАММА";
        }
      } else {
        playTelemetryConfirm(false);
        if (feedbackEl) {
          feedbackEl.className = "blank-feedback is-err";
          feedbackEl.textContent = "Ошибка расшифровки. Сверьте точки и тире по таблице РККА (или используйте подсказку).";
        }
      }
    });
  }

  if (nextBtn) {
    nextBtn.addEventListener("click", () => {
      if (solvedIds.size === CHALLENGES.length) {
        showCompletionScreen();
        return;
      }
      const nextUnsolved = CHALLENGES.findIndex((c, idx) => idx > currentIdx && !solvedIds.has(c.id));
      const fallbackIdx = CHALLENGES.findIndex((c) => !solvedIds.has(c.id));
      loadChallenge(nextUnsolved !== -1 ? nextUnsolved : (fallbackIdx !== -1 ? fallbackIdx : (currentIdx + 1) % CHALLENGES.length));
    });
  }

  manualModeBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      manualClickMode = btn.dataset.mode || "listen";
      manualModeBtns.forEach((b) => b.classList.toggle("is-active", b === btn));
    });
  });

  if (etherToggleBtn) {
    etherToggleBtn.addEventListener("click", () => {
      etherNoiseOn = !etherNoiseOn;
      etherToggleBtn.classList.toggle("is-muted", !etherNoiseOn);
      etherToggleBtn.setAttribute("aria-pressed", String(etherNoiseOn));
      etherToggleBtn.innerHTML = `
        <i data-lucide="${etherNoiseOn ? "volume-2" : "volume-x"}"></i>
        <span>ШУМ ЭФИРА: ${etherNoiseOn ? "ВКЛ" : "ВЫКЛ"}</span>
      `;
      if (window.lucide) window.lucide.createIcons();
      updateEtherVolume(isTransmitting);
    });
  }

  // Ручной телеграфный ключ (нажатие мышью или клавишей Пробел, если фокус не в поле ввода)
  function startManualKey() {
    const ctx = ensureAudio();
    if (!ctx || manualKeyOsc) return;
    ensureEtherHiss();
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(760, ctx.currentTime);
    g.gain.setValueAtTime(0.0001, ctx.currentTime);
    g.gain.linearRampToValueAtTime(0.24, ctx.currentTime + 0.008);
    osc.connect(g);
    g.connect(masterGain);
    osc.start();
    manualKeyOsc = osc;
    manualKeyGain = g;
    setBeamState(true);
    if (cwKeyBtn) cwKeyBtn.classList.add("is-pressed");
  }

  function stopManualKey() {
    if (!manualKeyOsc || !audioCtx) return;
    const now = audioCtx.currentTime;
    try {
      manualKeyGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.015);
      manualKeyOsc.stop(now + 0.02);
    } catch (_) {}
    manualKeyOsc = null;
    manualKeyGain = null;
    setBeamState(false);
    if (cwKeyBtn) cwKeyBtn.classList.remove("is-pressed");
  }

  if (cwKeyBtn) {
    cwKeyBtn.addEventListener("pointerdown", startManualKey);
    cwKeyBtn.addEventListener("pointerup", stopManualKey);
    cwKeyBtn.addEventListener("pointerleave", stopManualKey);
    cwKeyBtn.addEventListener("pointercancel", stopManualKey);
  }

  document.addEventListener("keydown", (e) => {
    if (e.code === "Space" && document.activeElement !== answerInput && !e.repeat) {
      e.preventDefault();
      startManualKey();
    }
  });
  document.addEventListener("keyup", (e) => {
    if (e.code === "Space" && manualKeyOsc) {
      stopManualKey();
    }
  });

  if (restartBtn) {
    restartBtn.addEventListener("click", () => {
      solvedIds.clear();
      if (completeEl) completeEl.classList.add("is-hidden");
      if (workspaceEl) workspaceEl.classList.remove("is-hidden");
      loadChallenge(0);
    });
  }

  renderAlphabetTable();
  loadChallenge(0);
});
