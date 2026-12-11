/* =========================================================
   Acadify AI — Static UI interactions
   All data lives in memory (theme is remembered locally).
   ========================================================= */

(function () {
  "use strict";

  const DATA = window.ACADIFY_DATA;
  const $ = (id) => document.getElementById(id);
  const clone = (value) => JSON.parse(JSON.stringify(value));

  const FALLBACK_DISTRACTORS = [
    "A process that occurs only in non-living systems",
    "An unrelated structural component with no metabolic role",
    "A deprecated method replaced in modern implementations",
    "None of the above"
  ];

  const state = {
    inputMode: "paste",
    currentSample: "biology",
    deck: {
      id: "demo_biology",
      title: DATA.samples.biology.title,
      cards: clone(DATA.samples.biology.cards),
      quiz: []
    },
    study: { queue: [], index: 0, flipped: false },
    quiz: { questions: [], index: 0, score: 0, streak: 0, bestStreak: 0, missed: [] },
    rewards: { coins: 240, streak: 3, claimedToday: false },
    reminder: {
      enabled: false,
      time: "19:00",
      message: "Time to study! Are you ready for the game?"
    },
    savedDecks: [
      {
        id: "saved_history",
        title: DATA.samples.history.title,
        cards: clone(DATA.samples.history.cards),
        quiz: []
      }
    ],
    activeHeroTopic: "biology"
  };

  state.deck.quiz = buildQuiz(state.deck.cards);
  state.savedDecks[0].quiz = buildQuiz(state.savedDecks[0].cards);

  /* =========================================================
     Utilities
     ========================================================= */
  function shuffle(list) {
    const copy = list.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function clean(value) {
    return String(value).replace(/\s+/g, " ").trim();
  }

  /* =========================================================
     Quiz builder (from flashcards)
     ========================================================= */
  function buildQuiz(cards) {
    if (!cards.length) return [];
    const backs = cards.map((card) => card.back);

    return cards.map((card, index) => {
      const useTrueFalse = cards.length >= 2 && index % 3 === 2;

      if (useTrueFalse) {
        const showTrue = index % 2 === 0;
        let shownAnswer = card.back;

        if (!showTrue) {
          const others = backs.filter((back) => back !== card.back);
          shownAnswer = others.length
            ? others[index % others.length]
            : "An unrelated statement";
        }

        return {
          id: "q_" + card.id,
          type: "tf",
          question: `True or False: "${card.front}" → ${shownAnswer}`,
          options: ["True", "False"],
          correctAnswer: showTrue ? "True" : "False",
          explanation: `${card.front} — ${card.back}`
        };
      }

      const distractors = shuffle(backs.filter((back) => back !== card.back)).slice(0, 3);
      let fallbackIndex = 0;
      while (distractors.length < 3) {
        const fallback = FALLBACK_DISTRACTORS[fallbackIndex++];
        if (fallback && fallback !== card.back && !distractors.includes(fallback)) {
          distractors.push(fallback);
        } else if (!fallback) {
          distractors.push(`Option ${distractors.length + 1}`);
        }
      }

      return {
        id: "q_" + card.id,
        type: "mcq",
        question: card.front,
        options: shuffle([card.back, ...distractors]),
        correctAnswer: card.back,
        explanation: card.back
      };
    });
  }

  /* =========================================================
     Local notes parser (static demo substitute for AI)
     ========================================================= */
  function parseNotes(rawText, maxCards) {
    const lines = rawText.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
    const cards = [];
    const seen = new Set();
    let category = "General";

    function addCard(front, back, tag) {
      const frontText = clean(front);
      const backText = clean(back);
      if (!frontText || !backText || frontText.length < 2 || backText.length < 3) return;
      const key = frontText.toLowerCase();
      if (seen.has(key)) return;
      seen.add(key);
      cards.push({
        id: "card_" + Math.random().toString(36).slice(2, 10),
        front: frontText,
        back: backText,
        category: tag || category,
        mastery: "new"
      });
    }

    for (let i = 0; i < lines.length; i++) {
      let line = lines[i];

      const heading = line.match(/^#{1,4}\s+(.+)$/);
      if (heading) {
        category = clean(heading[1]);
        continue;
      }

      line = line.replace(/^(?:[-*•]|\d+[.)])\s+/, "");

      const question = line.match(/^Q(?:uestion)?\s*[:.-]\s*(.+)$/i);
      if (question && i + 1 < lines.length) {
        const answer = lines[i + 1].match(/^A(?:nswer)?\s*[:.-]\s*(.+)$/i);
        if (answer) {
          addCard(question[1], answer[1]);
          i++;
          continue;
        }
      }

      const inlineQuestion = line.match(/^([^?]{6,140}\?)\s+(.{4,})$/);
      if (inlineQuestion) {
        addCard(inlineQuestion[1], inlineQuestion[2]);
        continue;
      }

      const definition = line.match(/^([A-Za-z0-9()/'&\s-]{2,70}?)\s*(?::|—|–|\s-\s)\s*(.{6,})$/);
      if (definition) {
        const term = definition[1].trim();
        if (!/^https?$/i.test(term)) {
          addCard(`What is ${term}?`, definition[2].trim());
          continue;
        }
      }
    }

    if (cards.length < maxCards) {
      const sentences = rawText
        .replace(/^#{1,4}\s+.*$/gm, "")
        .split(/(?<=[.!?])\s+/)
        .map(clean)
        .filter((sentence) => sentence.length >= 25 && sentence.length <= 280);

      for (const sentence of sentences) {
        if (cards.length >= maxCards) break;
        const relation = sentence.match(
          /^([A-Z][^,.;:]{2,55}?)\s+(is|are|refers to|means|represents)\s+(.{8,})$/
        );
        if (relation) {
          const subject = relation[1].trim();
          const predicate = relation[3].replace(/[.!?]+$/, "").trim();
          addCard(`Explain: ${subject}`, `${subject} ${relation[2]} ${predicate}.`, "Concept");
        }
      }
    }

    return cards.slice(0, maxCards);
  }

  /* =========================================================
     Theme
     ========================================================= */
  function initTheme() {
    let saved = "light";
    try {
      saved = localStorage.getItem("acadify_theme") || "light";
    } catch {
      saved = "light";
    }
    applyTheme(saved);

    $("themeToggleBtn").addEventListener("click", () => {
      const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
      applyTheme(next);
    });

    document.querySelectorAll("[data-theme-choice]").forEach((button) => {
      button.addEventListener("click", () => applyTheme(button.dataset.themeChoice));
    });
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    try {
      localStorage.setItem("acadify_theme", theme);
    } catch {
      /* ignore storage restrictions */
    }
    $("themeToggleBtn").textContent = theme === "dark" ? "☀️" : "🌙";
    document.querySelectorAll("[data-theme-choice]").forEach((button) => {
      button.classList.toggle("active", button.dataset.themeChoice === theme);
    });
  }

  /* =========================================================
     Navigation
     ========================================================= */
  function bindNavigation() {
    document.querySelectorAll(".nav-tab").forEach((button) => {
      button.addEventListener("click", () => switchView(button.dataset.view));
    });
    document.querySelectorAll("[data-goto]").forEach((button) => {
      button.addEventListener("click", () => switchView(button.dataset.goto));
    });
  }

  function switchView(name) {
    document.querySelectorAll(".nav-tab").forEach((button) => {
      const isActive = button.dataset.view === name;
      button.classList.toggle("active", isActive);
      button.setAttribute("aria-selected", String(isActive));
    });

    document.querySelectorAll(".view").forEach((view) => {
      view.classList.toggle("active", view.id === `view-${name}`);
    });

    if (name === "flashcards") setupFlashcardView();
    if (name === "quiz") setupQuizView();

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  /* =========================================================
     Hero preview
     ========================================================= */
  function initHeroPreview() {
    const card = $("heroMiniCard");
    if (!card) return;

    const flip = () => card.classList.toggle("flipped");

    card.addEventListener("click", flip);
    card.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        flip();
      }
    });

    renderHeroTopic("biology");

    document.querySelectorAll("[data-hero-topic]").forEach((button) => {
      button.addEventListener("click", () => {
        renderHeroTopic(button.dataset.heroTopic);
      });
    });

    $("heroLaunchQuizBtn").addEventListener("click", () => {
      const topic = DATA.heroTopics[state.activeHeroTopic] || DATA.heroTopics.biology;
      const sample = DATA.samples[topic.sampleKey];
      if (!sample) return;
      loadSample(topic.sampleKey);
      state.deck = {
        id: "demo_" + topic.sampleKey + "_" + Date.now(),
        title: sample.title,
        cards: clone(sample.cards),
        quiz: []
      };
      state.deck.quiz = buildQuiz(state.deck.cards);
      renderDeckPreview();
      switchView("quiz");
    });
  }

  function renderHeroTopic(topicKey) {
    const topic = DATA.heroTopics[topicKey];
    if (!topic) return;

    state.activeHeroTopic = topicKey;
    $("heroMiniCard").classList.remove("flipped");
    $("heroCardTopicPill").textContent = topic.badge;
    $("heroCardFrontText").textContent = topic.front;
    $("heroCardBackText").textContent = topic.back;

    document.querySelectorAll("[data-hero-topic]").forEach((button) => {
      button.classList.toggle("active", button.dataset.heroTopic === topicKey);
    });

    renderHeroQuiz(topic);
  }

  function renderHeroQuiz(topic) {
    $("heroQuizQuestion").textContent = topic.quiz.question;
    $("heroQuizFeedback").textContent = "Pick an answer to test yourself!";

    const optionsBox = $("heroQuizOptions");
    optionsBox.innerHTML = "";

    topic.quiz.options.forEach((option) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "mini-quiz-opt";
      button.textContent = option;

      button.addEventListener("click", () => {
        optionsBox.querySelectorAll("button").forEach((optionButton) => {
          optionButton.disabled = true;
          if (optionButton.textContent === topic.quiz.answer) {
            optionButton.classList.add("correct");
          }
        });

        if (option === topic.quiz.answer) {
          $("heroQuizFeedback").textContent = "✅ Spot on! +5 🪙";
          awardCoins(5, "Quick check");
        } else {
          button.classList.add("wrong");
          $("heroQuizFeedback").textContent = `❌ Answer: ${topic.quiz.answer}`;
        }
      });

      optionsBox.appendChild(button);
    });
  }

  /* =========================================================
     Create view
     ========================================================= */
  function bindCreateInputs() {
    document.querySelectorAll(".mode-tab").forEach((tab) => {
      tab.addEventListener("click", () => {
        state.inputMode = tab.dataset.inputMode;
        document.querySelectorAll(".mode-tab").forEach((other) => {
          const active = other === tab;
          other.classList.toggle("active", active);
          other.setAttribute("aria-selected", String(active));
        });
        $("input-paste").classList.toggle("active", state.inputMode === "paste");
        $("input-upload").classList.toggle("active", state.inputMode === "upload");
      });
    });

    document.querySelectorAll("[data-sample]").forEach((button) => {
      button.addEventListener("click", () => {
        loadSample(button.dataset.sample);
        showStatus("Sample notes loaded. Click “Generate Flashcards & Quiz”.", "info");
      });
    });

    $("notesTextarea").addEventListener("input", updateWordCount);

    $("clearNotesBtn").addEventListener("click", () => {
      $("notesTextarea").value = "";
      $("deckTitleInput").value = "";
      state.currentSample = null;
      updateWordCount();
      hideStatus();
    });

    const dropzone = $("fileDropzone");
    const fileInput = $("fileInput");

    $("browseFileBtn").addEventListener("click", (event) => {
      event.stopPropagation();
      fileInput.click();
    });

    dropzone.addEventListener("click", () => fileInput.click());
    dropzone.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        fileInput.click();
      }
    });
    dropzone.addEventListener("dragover", (event) => {
      event.preventDefault();
      dropzone.classList.add("dragover");
    });
    dropzone.addEventListener("dragleave", () => dropzone.classList.remove("dragover"));
    dropzone.addEventListener("drop", (event) => {
      event.preventDefault();
      dropzone.classList.remove("dragover");
      if (event.dataTransfer.files.length) handleFile(event.dataTransfer.files[0]);
    });
    fileInput.addEventListener("change", () => {
      if (fileInput.files.length) handleFile(fileInput.files[0]);
    });

    $("removeFileBtn").addEventListener("click", () => {
      fileInput.value = "";
      $("fileStatusBox").classList.add("hidden");
      $("extractedPreviewBox").classList.add("hidden");
      $("extractedTextarea").value = "";
    });

    $("generateBtn").addEventListener("click", handleGenerate);

    $("startFlashcardsBtn").addEventListener("click", () => switchView("flashcards"));
    $("startQuizBtn").addEventListener("click", () => switchView("quiz"));
    $("saveDeckBtn").addEventListener("click", saveCurrentDeck);
    $("exportDeckBtn").addEventListener("click", exportDeck);
  }

  function updateWordCount() {
    const text = $("notesTextarea").value.trim();
    const words = text ? text.split(/\s+/).length : 0;
    $("charWordCount").textContent = `${words} words • ${text.length} characters`;
  }

  function loadSample(key) {
    const sample = DATA.samples[key];
    if (!sample) return;
    state.currentSample = key;
    $("deckTitleInput").value = sample.title;
    $("notesTextarea").value = sample.text;
    updateWordCount();
  }

  async function handleFile(file) {
    const extension = file.name.split(".").pop().toLowerCase();

    if (extension === "pdf") {
      showStatus(
        "PDF text extraction needs a PDF reader library. In this static demo, paste the text or use .TXT/.MD/.CSV.",
        "error"
      );
      return;
    }

    if (!["txt", "md", "csv"].includes(extension)) {
      showStatus(`Unsupported file type “.${extension}”. Use .TXT, .MD, or .CSV.`, "error");
      return;
    }

    try {
      const text = (await file.text()).trim();
      if (!text) {
        showStatus("That file looks empty.", "error");
        return;
      }

      $("fileNameLabel").textContent = file.name;
      $("fileMetaLabel").textContent =
        `${(file.size / 1024).toFixed(1)} KB • ${text.split(/\s+/).length} words extracted`;
      $("fileStatusBox").classList.remove("hidden");
      $("extractedTextarea").value = text;
      $("extractedPreviewBox").classList.remove("hidden");

      if (!$("deckTitleInput").value.trim()) {
        $("deckTitleInput").value = file.name.replace(/\.[^.]+$/, "");
      }
      state.currentSample = null;
      showStatus(`Extracted text from “${file.name}”. Ready to generate!`, "success");
    } catch {
      showStatus("Could not read that file.", "error");
    }
  }

  function handleGenerate() {
    const sourceText =
      state.inputMode === "paste"
        ? $("notesTextarea").value.trim()
        : $("extractedTextarea").value.trim();

    if (!sourceText || sourceText.length < 15) {
      showStatus("Paste some notes or upload a document first.", "error");
      return;
    }

    const maxCards = parseInt($("maxCardsSelect").value, 10) || 20;
    const title = $("deckTitleInput").value.trim() || "Study Deck";

    $("generateBtn").disabled = true;
    $("generateBtnText").textContent = "Generating...";
    hideStatus();

    // Small delay keeps the demo feeling like real work without blocking.
    window.setTimeout(() => {
      const cards = parseNotes(sourceText, maxCards);

      if (!cards.length) {
        showStatus(
          "Could not extract clear pairs. Try “Term: Definition”, “Q: … / A: …”, or full sentences.",
          "error"
        );
        $("generateBtn").disabled = false;
        $("generateBtnText").textContent = "Generate Flashcards & Quiz";
        return;
      }

      state.deck = {
        id: "deck_" + Date.now(),
        title,
        cards,
        quiz: buildQuiz(cards)
      };

      renderDeckPreview();
      showStatus(
        `Generated ${state.deck.cards.length} flashcards and ${state.deck.quiz.length} quiz questions.`,
        "success"
      );
      showToast(`✨ Generated ${state.deck.cards.length} flashcards!`);
      $("generateBtn").disabled = false;
      $("generateBtnText").textContent = "Generate Flashcards & Quiz";
    }, 420);
  }

  function showStatus(message, type) {
    const status = $("generateStatus");
    status.textContent = message;
    status.className = `status-banner ${type || "info"}`;
    status.classList.remove("hidden");
  }

  function hideStatus() {
    $("generateStatus").classList.add("hidden");
  }

  /* =========================================================
     Deck preview
     ========================================================= */
  function renderDeckPreview() {
    const { cards, quiz } = state.deck;
    $("cardCountBadge").textContent = cards.length;
    $("quizCountBadge").textContent = quiz.length;

    const hasCards = cards.length > 0;
    $("emptyDeckState").classList.toggle("hidden", hasCards);
    $("deckSummaryBox").classList.toggle("hidden", !hasCards);

    if (!hasCards) return;

    $("statTotalCards").textContent = cards.length;
    $("statMastered").textContent = cards.filter((card) => card.mastery === "mastered").length;
    $("statQuizReady").textContent = quiz.length;

    const list = $("previewCardList");
    list.innerHTML = "";

    cards.forEach((card, index) => {
      const item = document.createElement("li");
      item.className = "preview-card-item";

      const content = document.createElement("div");
      const front = document.createElement("strong");
      front.textContent = `${index + 1}. ${card.front}`;
      const back = document.createElement("span");
      back.textContent = card.back;
      content.append(front, back);

      const remove = document.createElement("button");
      remove.className = "delete-card-btn";
      remove.type = "button";
      remove.title = "Delete card";
      remove.setAttribute("aria-label", `Delete card ${index + 1}`);
      remove.textContent = "✕";
      remove.addEventListener("click", () => {
        state.deck.cards.splice(index, 1);
        state.deck.quiz = buildQuiz(state.deck.cards);
        renderDeckPreview();
      });

      item.append(content, remove);
      list.appendChild(item);
    });
  }

  function saveCurrentDeck() {
    if (!state.deck.cards.length) {
      showStatus("Generate or add cards before saving.", "error");
      return;
    }

    const snapshot = clone(state.deck);
    const existing = state.savedDecks.findIndex((deck) => deck.id === snapshot.id);

    if (existing >= 0) state.savedDecks[existing] = snapshot;
    else state.savedDecks.unshift(snapshot);

    showStatus(`Saved “${snapshot.title}” to your library.`, "success");
    showToast("💾 Deck saved");
  }

  function exportDeck() {
    if (!state.deck.cards.length) {
      showStatus("Generate or add cards before exporting.", "error");
      return;
    }

    const blob = new Blob([JSON.stringify(state.deck, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${(state.deck.title || "deck").toLowerCase().replace(/\s+/g, "-")}.json`;
    link.click();
    URL.revokeObjectURL(url);
    showToast("⬇ Deck exported");
  }

  /* =========================================================
     Flashcards
     ========================================================= */
  function bindFlashcardControls() {
    const card = $("flashcard");

    card.addEventListener("click", toggleFlip);
    card.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        toggleFlip();
      }
    });

    $("prevCardBtn").addEventListener("click", () => stepCard(-1));
    $("nextCardBtn").addEventListener("click", () => stepCard(1));

    $("shuffleCardsBtn").addEventListener("click", () => {
      state.study.queue = shuffle(state.study.queue);
      state.study.index = 0;
      renderCurrentFlashcard();
      showToast("🔀 Deck shuffled");
    });

    $("resetProgressBtn").addEventListener("click", () => {
      state.deck.cards.forEach((item) => {
        item.mastery = "new";
      });
      setupFlashcardView();
      renderDeckPreview();
      showToast("↺ Mastery reset");
    });

    document.querySelectorAll(".srs-btn").forEach((button) => {
      button.addEventListener("click", () => rateCurrentCard(button.dataset.rating));
    });

    $("reviewAgainBtn").addEventListener("click", () => {
      $("deckCompleteModal").classList.add("hidden");
      state.study.index = 0;
      renderCurrentFlashcard();
    });

    $("goToQuizSessionBtn").addEventListener("click", () => {
      $("deckCompleteModal").classList.add("hidden");
      switchView("quiz");
    });

    document.addEventListener("keydown", (event) => {
      if (!$("view-flashcards").classList.contains("active")) return;
      if (document.querySelector(".modal:not(.hidden)")) return;
      const tag = (event.target.tagName || "").toLowerCase();
      if (["input", "textarea", "select"].includes(tag)) return;

      if (event.code === "Space") {
        event.preventDefault();
        toggleFlip();
      } else if (event.key === "ArrowRight") {
        stepCard(1);
      } else if (event.key === "ArrowLeft") {
        stepCard(-1);
      } else if (event.key === "1") {
        rateCurrentCard("again");
      } else if (event.key === "2") {
        rateCurrentCard("good");
      } else if (event.key === "3") {
        rateCurrentCard("easy");
      }
    });
  }

  function setupFlashcardView() {
    const hasCards = state.deck.cards.length > 0;
    $("flashcardsEmpty").classList.toggle("hidden", hasCards);
    $("flashcardsWorkspace").classList.toggle("hidden", !hasCards);
    if (!hasCards) return;

    $("studyDeckTitle").textContent = state.deck.title;
    state.study.queue = state.deck.cards.slice();
    state.study.index = 0;
    state.study.flipped = false;
    renderCurrentFlashcard();
  }

  function renderCurrentFlashcard() {
    const queue = state.study.queue;
    if (!queue.length) return;

    const card = queue[state.study.index];
    state.study.flipped = false;
    $("flashcard").classList.remove("flipped");

    $("cardCategoryPill").textContent = card.category || "Concept";
    $("cardFrontText").textContent = card.front;
    $("cardBackText").textContent = card.back;

    $("studyProgressText").textContent = `Card ${state.study.index + 1} of ${queue.length}`;
    $("studyProgressBar").style.width = `${((state.study.index + 1) / queue.length) * 100}%`;
  }

  function toggleFlip() {
    state.study.flipped = !state.study.flipped;
    $("flashcard").classList.toggle("flipped", state.study.flipped);
  }

  function stepCard(delta) {
    const length = state.study.queue.length;
    if (!length) return;

    if (delta > 0 && state.study.index >= length - 1) {
      showDeckCompletePrompt();
      return;
    }

    state.study.index = (state.study.index + delta + length) % length;
    renderCurrentFlashcard();
  }

  function showDeckCompletePrompt() {
    $("deckCompleteMsg").textContent =
      `You've reviewed all ${state.study.queue.length} cards in “${state.deck.title}”. Ready for the quiz session?`;
    $("deckCompleteModal").classList.remove("hidden");
  }

  function rateCurrentCard(rating) {
    const queue = state.study.queue;
    const card = queue[state.study.index];
    if (!card) return;

    if (rating === "again") {
      card.mastery = "learning";
      const reinsertAt = Math.min(state.study.index + 3, queue.length);
      queue.splice(reinsertAt, 0, card);
    } else if (rating === "good") {
      card.mastery = "learning";
      awardCoins(2, "Card reviewed");
    } else if (rating === "easy") {
      card.mastery = "mastered";
      awardCoins(2, "Card mastered");
    }

    renderDeckPreview();

    if (state.study.index < queue.length - 1) {
      state.study.index++;
      renderCurrentFlashcard();
    } else {
      showDeckCompletePrompt();
    }
  }

  /* =========================================================
     Quiz
     ========================================================= */
  function bindQuizControls() {
    $("beginQuizBtn").addEventListener("click", startQuiz);
    $("quizNextBtn").addEventListener("click", nextQuestion);

    $("retakeQuizBtn").addEventListener("click", () => {
      $("quizResultsCard").classList.add("hidden");
      $("quizSetupCard").classList.remove("hidden");
    });

    $("studyMissedBtn").addEventListener("click", () => switchView("flashcards"));
  }

  function setupQuizView() {
    const hasQuiz = state.deck.quiz.length > 0;
    $("quizEmpty").classList.toggle("hidden", hasQuiz);
    $("quizWorkspace").classList.toggle("hidden", !hasQuiz);
    if (!hasQuiz) return;

    $("quizSetupCard").classList.remove("hidden");
    $("quizActiveCard").classList.add("hidden");
    $("quizResultsCard").classList.add("hidden");
  }

  function startQuiz() {
    const lengthValue = $("quizLengthSelect").value;
    const typeValue = $("quizTypeSelect").value;

    let pool = state.deck.quiz.slice();
    if (typeValue === "mcq") pool = pool.filter((question) => question.type === "mcq");
    if (typeValue === "tf") pool = pool.filter((question) => question.type === "tf");
    if (!pool.length) pool = state.deck.quiz.slice();

    pool = shuffle(pool);
    if (lengthValue !== "all") pool = pool.slice(0, parseInt(lengthValue, 10));

    state.quiz = {
      questions: pool,
      index: 0,
      score: 0,
      streak: 0,
      bestStreak: 0,
      missed: []
    };

    $("quizSetupCard").classList.add("hidden");
    $("quizResultsCard").classList.add("hidden");
    $("quizActiveCard").classList.remove("hidden");
    renderQuestion();
  }

  function renderQuestion() {
    const question = state.quiz.questions[state.quiz.index];
    const total = state.quiz.questions.length;

    $("quizQuestionCounter").textContent = `Question ${state.quiz.index + 1} of ${total}`;
    $("quizScorePill").textContent = `Score: ${state.quiz.score}`;
    $("quizStreakPill").textContent = `🔥 Streak: ${state.quiz.streak}`;
    $("quizProgressBar").style.width = `${((state.quiz.index + 1) / total) * 100}%`;

    $("quizTypeBadge").textContent = question.type === "tf" ? "True / False" : "Multiple Choice";
    $("quizQuestionText").textContent = question.question;
    $("quizFeedbackBox").classList.add("hidden");

    const options = $("quizOptionsList");
    options.innerHTML = "";

    question.options.forEach((option) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "quiz-option-btn";
      button.textContent = option;
      button.addEventListener("click", () => answerQuestion(button, option, question));
      options.appendChild(button);
    });
  }

  function answerQuestion(clicked, selected, question) {
    $("quizOptionsList").querySelectorAll("button").forEach((button) => {
      button.disabled = true;
      if (button.textContent === question.correctAnswer) button.classList.add("correct");
    });

    if (selected === question.correctAnswer) {
      state.quiz.score++;
      state.quiz.streak++;
      state.quiz.bestStreak = Math.max(state.quiz.bestStreak, state.quiz.streak);
      awardCoins(5, "Correct answer");
      $("quizFeedbackText").textContent = `✅ Correct! ${question.explanation} (+5 🪙)`;
    } else {
      clicked.classList.add("wrong");
      state.quiz.streak = 0;
      state.quiz.missed.push({
        question: question.question,
        correctAnswer: question.correctAnswer
      });
      $("quizFeedbackText").textContent = `❌ Not quite. Answer: ${question.correctAnswer}`;
    }

    $("quizScorePill").textContent = `Score: ${state.quiz.score}`;
    $("quizStreakPill").textContent = `🔥 Streak: ${state.quiz.streak}`;
    $("quizFeedbackBox").classList.remove("hidden");
  }

  function nextQuestion() {
    if (state.quiz.index < state.quiz.questions.length - 1) {
      state.quiz.index++;
      renderQuestion();
    } else {
      showQuizResults();
    }
  }

  function showQuizResults() {
    $("quizActiveCard").classList.add("hidden");
    $("quizResultsCard").classList.remove("hidden");

    const total = state.quiz.questions.length;
    const percent = total ? Math.round((state.quiz.score / total) * 100) : 0;

    $("finalScoreVal").textContent = `${percent}%`;
    $("finalCorrectVal").textContent = `${state.quiz.score}/${total}`;
    $("finalBestStreakVal").textContent = state.quiz.bestStreak;

    if (percent >= 80) {
      $("resultsEmoji").textContent = "🏆";
      $("resultsHeadline").textContent = "Outstanding Work!";
    } else if (percent >= 50) {
      $("resultsEmoji").textContent = "👏";
      $("resultsHeadline").textContent = "Solid Effort!";
    } else {
      $("resultsEmoji").textContent = "📚";
      $("resultsHeadline").textContent = "Keep Practicing!";
    }

    $("resultsSubtext").textContent =
      `You completed “${state.deck.title}” (+15 🪙 completion bonus!)`;
    awardCoins(15, "Quiz completed");

    const missedBox = $("missedReviewBox");
    const missedList = $("missedList");
    missedList.innerHTML = "";

    if (state.quiz.missed.length) {
      missedBox.classList.remove("hidden");
      state.quiz.missed.forEach((miss) => {
        const item = document.createElement("li");
        item.innerHTML =
          `<strong>${escapeHtml(miss.question)}</strong><br/>Correct: ${escapeHtml(miss.correctAnswer)}`;
        missedList.appendChild(item);
      });
    } else {
      missedBox.classList.add("hidden");
    }
  }

  /* =========================================================
     Rewards
     ========================================================= */
  function bindRewards() {
    const open = () => {
      renderRewardsModal();
      $("rewardsModal").classList.remove("hidden");
    };

    $("streakBadgeBtn").addEventListener("click", open);
    $("coinsBadgeBtn").addEventListener("click", open);
    $("bannerDailyBtn").addEventListener("click", open);
    $("claimDailyBtn").addEventListener("click", claimDailyReward);
  }

  function updateRewardsUI() {
    $("topbarStreakVal").textContent = `${state.rewards.streak}d`;
    $("topbarCoinsVal").textContent = state.rewards.coins;
  }

  function renderRewardsModal() {
    const { coins, streak, claimedToday } = state.rewards;
    $("modalStreakCount").textContent = `${streak} ${streak === 1 ? "Day" : "Days"}`;
    $("modalCoinsCount").textContent = coins;

    const completedInCycle = streak % 7 === 0 && streak > 0 && claimedToday ? 7 : streak % 7;
    const calendar = $("streakCalendar");
    calendar.innerHTML = "";

    DATA.dailyRewardSchedule.forEach((amount, index) => {
      const cell = document.createElement("div");
      cell.className = "streak-day";
      if (index < completedInCycle) cell.classList.add("claimed");
      else if (index === completedInCycle && !claimedToday) cell.classList.add("next");
      cell.innerHTML = `<strong>Day ${index + 1}</strong><span>+${amount}🪙</span>`;
      calendar.appendChild(cell);
    });

    const nextIndex = claimedToday ? Math.max(0, completedInCycle - 1) : completedInCycle;
    const nextReward = DATA.dailyRewardSchedule[nextIndex % 7];
    const button = $("claimDailyBtn");
    const status = $("dailyClaimStatus");

    if (claimedToday) {
      button.disabled = true;
      button.textContent = "✅ Claimed Today";
      status.textContent = "Come back tomorrow to keep your streak growing!";
    } else {
      button.disabled = false;
      button.textContent = `🎁 Claim +${nextReward} Coins`;
      status.textContent = "Claim your daily check-in bonus now!";
    }
  }

  function claimDailyReward() {
    if (state.rewards.claimedToday) return;

    state.rewards.streak += 1;
    const rewardIndex = (state.rewards.streak - 1) % 7;
    const amount = DATA.dailyRewardSchedule[rewardIndex];

    state.rewards.coins += amount;
    state.rewards.claimedToday = true;

    updateRewardsUI();
    renderRewardsModal();
    showToast(`+${amount} 🪙 Daily bonus (Day ${state.rewards.streak})!`);
  }

  let toastTimer = null;

  function awardCoins(amount, reason) {
    state.rewards.coins += amount;
    updateRewardsUI();
    showToast(`+${amount} 🪙 ${reason}`);
  }

  function showToast(message) {
    const toast = $("coinToast");
    toast.textContent = message;
    toast.classList.remove("hidden");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.add("hidden"), 2400);
  }

  /* =========================================================
     Modals
     ========================================================= */
  function bindModals() {
    document.querySelectorAll("[data-close-modal]").forEach((element) => {
      element.addEventListener("click", () => {
        $(element.dataset.closeModal).classList.add("hidden");
      });
    });

    $("decksDrawerBtn").addEventListener("click", () => {
      renderSavedDecks();
      $("decksModal").classList.remove("hidden");
    });

    $("settingsBtn").addEventListener("click", () => {
      $("settingsModal").classList.remove("hidden");
    });

    $("addCardModalBtn").addEventListener("click", () => {
      $("addCardModal").classList.remove("hidden");
    });

    $("addCardForm").addEventListener("submit", (event) => {
      event.preventDefault();
      const front = $("newCardFront").value.trim();
      const back = $("newCardBack").value.trim();
      if (!front || !back) return;

      state.deck.cards.push({
        id: "card_" + Date.now(),
        front,
        back,
        category: "Custom",
        mastery: "new"
      });
      state.deck.quiz = buildQuiz(state.deck.cards);

      $("newCardFront").value = "";
      $("newCardBack").value = "";
      $("addCardModal").classList.add("hidden");
      renderDeckPreview();
      showToast("+1 flashcard added");
    });

    document.addEventListener("keydown", (event) => {
      if (event.key !== "Escape") return;
      const openModal = document.querySelector(".modal:not(.hidden)");
      if (openModal) openModal.classList.add("hidden");
    });
  }

  function renderSavedDecks() {
    const list = $("savedDecksList");
    list.innerHTML = "";

    if (!state.savedDecks.length) {
      const empty = document.createElement("li");
      empty.className = "muted-label";
      empty.textContent = "No saved decks yet. Generate a deck and click “Save Deck”.";
      list.appendChild(empty);
      return;
    }

    state.savedDecks.forEach((deck, index) => {
      const item = document.createElement("li");
      item.className = "saved-deck-item";

      const info = document.createElement("div");
      const title = document.createElement("strong");
      title.textContent = deck.title;
      const meta = document.createElement("div");
      meta.className = "muted-label";
      meta.textContent = `${deck.cards.length} cards • ${buildQuiz(deck.cards).length} quiz questions`;
      info.append(title, meta);

      const actions = document.createElement("div");
      actions.className = "saved-deck-actions";

      const load = document.createElement("button");
      load.className = "secondary-btn sm";
      load.type = "button";
      load.textContent = "Load";
      load.addEventListener("click", () => {
        state.deck = clone(deck);
        state.deck.quiz = buildQuiz(state.deck.cards);
        $("deckTitleInput").value = state.deck.title;
        renderDeckPreview();
        $("decksModal").classList.add("hidden");
        switchView("create");
        showToast(`📚 Loaded “${state.deck.title}”`);
      });

      const remove = document.createElement("button");
      remove.className = "delete-card-btn";
      remove.type = "button";
      remove.title = "Delete deck";
      remove.setAttribute("aria-label", "Delete deck");
      remove.textContent = "🗑";
      remove.addEventListener("click", () => {
        state.savedDecks.splice(index, 1);
        renderSavedDecks();
      });

      actions.append(load, remove);
      item.append(info, actions);
      list.appendChild(item);
    });
  }

  /* =========================================================
     Reminder
     ========================================================= */
  function bindReminder() {
    const updateStatus = () => {
      const { enabled, time } = state.reminder;
      $("reminderStatusText").textContent = enabled
        ? `Active daily at ${time}. A pop-up will appear while this tab is open.`
        : "Reminder is off. Toggle Active & Save, or download a calendar file.";
    };

    $("bannerReminderBtn").addEventListener("click", () => {
      updateStatus();
      $("reminderModal").classList.remove("hidden");
    });

    $("saveReminderBtn").addEventListener("click", () => {
      state.reminder.enabled = $("reminderEnabledToggle").checked;
      state.reminder.time = $("reminderTimeInput").value || "19:00";
      state.reminder.message =
        $("reminderMsgInput").value.trim() || "Time to study! Are you ready for the game?";
      updateStatus();
      showToast(state.reminder.enabled ? `⏰ Reminder set for ${state.reminder.time}` : "⏰ Reminder paused");
    });

    $("testReminderBtn").addEventListener("click", () => {
      const message =
        $("reminderMsgInput").value.trim() || "Time to study! Are you ready for the game?";
      $("reminderModal").classList.add("hidden");
      $("reminderPopupMessage").textContent = message;
      $("reminderPopupModal").classList.remove("hidden");
    });

    $("downloadIcsBtn").addEventListener("click", () => {
      const time = $("reminderTimeInput").value || "19:00";
      const message =
        $("reminderMsgInput").value.trim() || "Time to study! Are you ready for the game?";
      downloadCalendarReminder(time, message);
    });

    $("reminderSnoozeBtn").addEventListener("click", () => {
      $("reminderPopupModal").classList.add("hidden");
      showToast("⏱ Snoozed for 10 minutes");
    });

    $("reminderStartBtn").addEventListener("click", () => {
      $("reminderPopupModal").classList.add("hidden");
      switchView(state.deck.cards.length ? "flashcards" : "create");
    });
  }

  function downloadCalendarReminder(time, message) {
    const [hours, minutes] = time.split(":").map((value) => parseInt(value, 10) || 0);
    const start = new Date();
    start.setHours(hours, minutes, 0, 0);
    if (start.getTime() < Date.now()) start.setDate(start.getDate() + 1);
    const end = new Date(start.getTime() + 15 * 60 * 1000);

    const format = (date) =>
      date.getFullYear() +
      String(date.getMonth() + 1).padStart(2, "0") +
      String(date.getDate()).padStart(2, "0") +
      "T" +
      String(date.getHours()).padStart(2, "0") +
      String(date.getMinutes()).padStart(2, "0") +
      "00";

    const ics = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Acadify AI//Study Reminder//EN",
      "BEGIN:VEVENT",
      `UID:acadify-${Date.now()}@acadify.local`,
      `DTSTAMP:${format(new Date())}`,
      `DTSTART:${format(start)}`,
      `DTEND:${format(end)}`,
      "RRULE:FREQ=DAILY",
      "SUMMARY:Acadify AI — Study Time!",
      `DESCRIPTION:${message.replace(/\r?\n/g, " ")}`,
      "BEGIN:VALARM",
      "TRIGGER:-PT0M",
      "ACTION:DISPLAY",
      `DESCRIPTION:${message.replace(/\r?\n/g, " ")}`,
      "END:VALARM",
      "END:VEVENT",
      "END:VCALENDAR"
    ].join("\r\n");

    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "acadify-study-reminder.ics";
    link.click();
    URL.revokeObjectURL(url);
    showToast("📅 Calendar file downloaded");
  }

  /* =========================================================
     Init
     ========================================================= */
  function init() {
    initTheme();
    bindNavigation();
    initHeroPreview();
    bindCreateInputs();
    bindModals();
    bindFlashcardControls();
    bindQuizControls();
    bindRewards();
    bindReminder();

    // Preload a sample so the static demo is populated on first paint.
    loadSample("biology");
    renderDeckPreview();
    updateRewardsUI();
    $("reminderStatusText").textContent =
      "Reminder is off. Toggle Active & Save, or download a calendar file.";
  }

  document.addEventListener("DOMContentLoaded", init);
})();
