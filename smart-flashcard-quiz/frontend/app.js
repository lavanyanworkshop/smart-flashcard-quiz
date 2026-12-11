/**
 * app.js
 * State management, localStorage persistence, flashcard spaced-repetition study,
 * and interactive quiz engine for Acadify AI.
 */

(function () {
  "use strict";

  const STORAGE_KEYS = {
    DECKS: "recallai_saved_decks_v1",
    THEME: "recallai_theme_v1",
    API_KEY: "recallai_gemini_key_v1",
    REWARDS: "recallai_rewards_v1",
    REMINDER: "acadify_reminder_v1"
  };

  const DAILY_REWARD_SCHEDULE = [20, 30, 40, 50, 60, 75, 100];

  const HERO_PREVIEW_CARDS = {
    biology: {
      badge: "🧬 Biology",
      front: "What is the powerhouse of the cell that produces ATP?",
      back: "Mitochondria — generates most of the cell's ATP through cellular respiration.",
      sampleKey: "biology",
      quiz: {
        question: "Quick Check: Which organelle produces ATP?",
        options: ["Mitochondria", "Ribosome", "Golgi Body"],
        answer: "Mitochondria"
      }
    },
    coding: {
      badge: "💻 Coding",
      front: "What is a Closure in JavaScript?",
      back: "A function bundled with its lexical environment, keeping access to outer scope variables.",
      sampleKey: "javascript",
      quiz: {
        question: "Quick Check: What does a closure retain access to?",
        options: ["Outer scope", "Only global DOM", "CSS variables"],
        answer: "Outer scope"
      }
    },
    space: {
      badge: "🚀 Space",
      front: "Which planet in our solar system has the most moons?",
      back: "Saturn — with over 140 confirmed moons, including Titan and Enceladus.",
      sampleKey: "biology",
      quiz: {
        question: "Quick Check: Which planet has the most moons?",
        options: ["Mars", "Saturn", "Venus"],
        answer: "Saturn"
      }
    },
    history: {
      badge: "🏛️ History",
      front: "Who invented the movable-type printing press around 1440?",
      back: "Johannes Gutenberg — sparking the rapid spread of knowledge across Europe.",
      sampleKey: "history",
      quiz: {
        question: "Quick Check: Who invented the printing press (~1440)?",
        options: ["Galileo", "Gutenberg", "Da Vinci"],
        answer: "Gutenberg"
      }
    }
  };

  const state = {
    inputMode: "paste", // "paste" | "upload"
    deck: {
      id: null,
      title: "Untitled Study Deck",
      cards: [],
      quiz: []
    },
    study: {
      queue: [],
      index: 0,
      flipped: false
    },
    quiz: {
      questions: [],
      index: 0,
      score: 0,
      streak: 0,
      bestStreak: 0,
      missed: []
    }
  };

  // DOM Helper
  const $ = (id) => document.getElementById(id);

  // =========================================================
  // Initialization
  // =========================================================
  function init() {
    initTheme();
    initRewards();
    initReminder();
    initHeroPreview();
    bindNavigation();
    bindCreateInputs();
    bindModals();
    bindFlashcardControls();
    bindQuizControls();
    renderDeckPreview();
  }

  function initHeroPreview() {
    const cardEl = $("heroMiniCard");
    if (!cardEl) return;

    const flipCard = () => cardEl.classList.toggle("flipped");
    cardEl.addEventListener("click", flipCard);
    cardEl.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        flipCard();
      }
    });

    let activeHeroTopic = "biology";

    function renderHeroQuiz(topicKey) {
      const data = HERO_PREVIEW_CARDS[topicKey];
      if (!data || !data.quiz) return;

      $("heroQuizQuestion").textContent = data.quiz.question;
      $("heroQuizFeedback").textContent = "Pick an answer to test yourself!";

      const optionsBox = $("heroQuizOptions");
      optionsBox.innerHTML = "";
      data.quiz.options.forEach((opt) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "mini-quiz-opt";
        btn.textContent = opt;
        btn.addEventListener("click", () => {
          const allBtns = optionsBox.querySelectorAll("button");
          allBtns.forEach((b) => {
            b.disabled = true;
            if (b.textContent === data.quiz.answer) {
              b.classList.add("correct");
            }
          });
          if (opt === data.quiz.answer) {
            $("heroQuizFeedback").textContent = "✅ Spot on! +5 🪙";
            awardCoins(5, "Quick Check");
          } else {
            btn.classList.add("wrong");
            $("heroQuizFeedback").textContent = `❌ Answer: ${data.quiz.answer}`;
          }
        });
        optionsBox.appendChild(btn);
      });
    }

    renderHeroQuiz(activeHeroTopic);

    document.querySelectorAll("[data-hero-topic]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const topicKey = btn.dataset.heroTopic;
        const data = HERO_PREVIEW_CARDS[topicKey];
        if (!data) return;

        activeHeroTopic = topicKey;
        document.querySelectorAll("[data-hero-topic]").forEach((b) => {
          b.classList.toggle("active", b === btn);
        });
        cardEl.classList.remove("flipped");
        $("heroCardTopicPill").textContent = data.badge;
        $("heroCardFrontText").textContent = data.front;
        $("heroCardBackText").textContent = data.back;
        renderHeroQuiz(topicKey);
      });
    });

    $("heroLaunchQuizBtn").addEventListener("click", () => {
      const data = HERO_PREVIEW_CARDS[activeHeroTopic] || HERO_PREVIEW_CARDS.biology;
      const sample = window.RecallParser.SAMPLE_NOTES[data.sampleKey];
      if (sample) {
        const cards = window.RecallParser.generateLocalFlashcards(sample.text, 15);
        const quiz = window.RecallParser.generateQuizFromCards(cards);
        state.deck = {
          id: "deck_" + Date.now(),
          title: sample.title,
          cards,
          quiz
        };
        $("deckTitleInput").value = sample.title;
        $("notesTextarea").value = sample.text;
        updateWordCount();
        renderDeckPreview();
      }
      switchView("quiz");
    });
  }

  // =========================================================
  // Theme Toggle
  // =========================================================
  function initTheme() {
    const saved = localStorage.getItem(STORAGE_KEYS.THEME) || "light";
    applyTheme(saved);
    $("themeToggleBtn").addEventListener("click", () => {
      const next =
        document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
      applyTheme(next);
    });
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem(STORAGE_KEYS.THEME, theme);
    $("themeToggleBtn").textContent = theme === "dark" ? "☀️" : "🌙";
  }

  // =========================================================
  // View Navigation
  // =========================================================
  function bindNavigation() {
    document.querySelectorAll(".nav-tab").forEach((btn) => {
      btn.addEventListener("click", () => switchView(btn.dataset.view));
    });
    document.querySelectorAll("[data-goto]").forEach((btn) => {
      btn.addEventListener("click", () => switchView(btn.dataset.goto));
    });
  }

  function switchView(viewName) {
    document.querySelectorAll(".nav-tab").forEach((btn) => {
      const active = btn.dataset.view === viewName;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-selected", String(active));
    });

    document.querySelectorAll(".view").forEach((v) => {
      v.classList.toggle("active", v.id === `view-${viewName}`);
    });

    if (viewName === "flashcards") {
      setupFlashcardView();
    } else if (viewName === "quiz") {
      setupQuizView();
    }
  }

  // =========================================================
  // Create / Import View
  // =========================================================
  function bindCreateInputs() {
    // Mode tabs: Paste vs Upload
    document.querySelectorAll(".mode-tab").forEach((tab) => {
      tab.addEventListener("click", () => {
        state.inputMode = tab.dataset.inputMode;
        document.querySelectorAll(".mode-tab").forEach((t) => {
          t.classList.toggle("active", t === tab);
        });
        $("input-paste").classList.toggle("active", state.inputMode === "paste");
        $("input-upload").classList.toggle("active", state.inputMode === "upload");
      });
    });

    // Sample notes
    document.querySelectorAll("[data-sample]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const sample = window.RecallParser.SAMPLE_NOTES[btn.dataset.sample];
        if (!sample) return;
        $("deckTitleInput").value = sample.title;
        $("notesTextarea").value = sample.text;
        updateWordCount();
        showStatus("Sample notes loaded! Click 'Generate Flashcards & Quiz'.", "info");
      });
    });

    $("notesTextarea").addEventListener("input", updateWordCount);

    $("clearNotesBtn").addEventListener("click", () => {
      $("notesTextarea").value = "";
      updateWordCount();
      hideStatus();
    });

    // File Upload (Browse + Drag & Drop)
    const dropzone = $("fileDropzone");
    const fileInput = $("fileInput");

    $("browseFileBtn").addEventListener("click", (e) => {
      e.stopPropagation();
      fileInput.click();
    });
    dropzone.addEventListener("click", () => fileInput.click());
    dropzone.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        fileInput.click();
      }
    });

    dropzone.addEventListener("dragover", (e) => {
      e.preventDefault();
      dropzone.classList.add("dragover");
    });
    dropzone.addEventListener("dragleave", () => dropzone.classList.remove("dragover"));
    dropzone.addEventListener("drop", (e) => {
      e.preventDefault();
      dropzone.classList.remove("dragover");
      if (e.dataTransfer.files.length) {
        handleFileSelected(e.dataTransfer.files[0]);
      }
    });

    fileInput.addEventListener("change", () => {
      if (fileInput.files.length) {
        handleFileSelected(fileInput.files[0]);
      }
    });

    $("removeFileBtn").addEventListener("click", () => {
      fileInput.value = "";
      $("fileStatusBox").classList.add("hidden");
      $("extractedPreviewBox").classList.add("hidden");
      $("extractedTextarea").value = "";
    });

    // Generate Button
    $("generateBtn").addEventListener("click", handleGenerate);

    // Preview Panel Actions
    $("startFlashcardsBtn").addEventListener("click", () => switchView("flashcards"));
    $("startQuizBtn").addEventListener("click", () => switchView("quiz"));
    $("saveDeckBtn").addEventListener("click", saveCurrentDeck);
    $("exportDeckBtn").addEventListener("click", exportCurrentDeck);
  }

  function updateWordCount() {
    const text = $("notesTextarea").value.trim();
    const words = text ? text.split(/\s+/).length : 0;
    $("charWordCount").textContent = `${words} words • ${text.length} characters`;
  }

  async function handleFileSelected(file) {
    showStatus(`Reading "${file.name}"...`, "info");
    try {
      const extracted = await window.RecallParser.extractTextFromFile(file);
      if (!extracted) {
        showStatus("No readable text found in this file.", "error");
        return;
      }

      $("fileNameLabel").textContent = file.name;
      const words = extracted.split(/\s+/).length;
      $("fileMetaLabel").textContent = `${(file.size / 1024).toFixed(1)} KB • ${words} words extracted`;
      $("fileStatusBox").classList.remove("hidden");

      $("extractedTextarea").value = extracted;
      $("extractedPreviewBox").classList.remove("hidden");

      if (!$("deckTitleInput").value.trim()) {
        $("deckTitleInput").value = file.name.replace(/\.[^.]+$/, "");
      }
      showStatus(`Extracted ${words} words from "${file.name}". Ready to generate!`, "success");
    } catch (err) {
      showStatus(err.message || "Failed to read file.", "error");
    }
  }

  async function handleGenerate() {
    const sourceText =
      state.inputMode === "paste"
        ? $("notesTextarea").value.trim()
        : $("extractedTextarea").value.trim();

    if (!sourceText || sourceText.length < 15) {
      showStatus("Please paste some notes or upload a document first.", "error");
      return;
    }

    const maxCards = parseInt($("maxCardsSelect").value, 10) || 20;
    const engine = $("engineSelect").value;
    const title = $("deckTitleInput").value.trim() || "Study Deck";

    $("generateBtn").disabled = true;
    $("generateBtnText").textContent = "Generating...";
    hideStatus();

    try {
      let cards = [];
      if (engine === "gemini") {
        const apiKey = localStorage.getItem(STORAGE_KEYS.API_KEY) || "";
        cards = await window.RecallParser.generateWithGemini(sourceText, maxCards, apiKey);
      } else {
        cards = window.RecallParser.generateLocalFlashcards(sourceText, maxCards);
      }

      if (cards.length === 0) {
        showStatus(
          "Could not extract clear pairs. Try formatting key points as 'Term: Definition' or full sentences.",
          "error"
        );
        return;
      }

      const quiz = window.RecallParser.generateQuizFromCards(cards);

      state.deck = {
        id: "deck_" + Date.now(),
        title,
        cards,
        quiz
      };

      renderDeckPreview();
      showStatus(`Generated ${cards.length} flashcards & ${quiz.length} quiz questions!`, "success");
      showCoinToast(`✨ Generated ${cards.length} flashcards!`);
      switchView("flashcards");
    } catch (err) {
      showStatus(err.message || "Generation failed.", "error");
    } finally {
      $("generateBtn").disabled = false;
      $("generateBtnText").textContent = "Generate Flashcards & Quiz";
    }
  }

  function showStatus(msg, type = "info") {
    const el = $("generateStatus");
    el.textContent = msg;
    el.className = `status-banner ${type}`;
    el.classList.remove("hidden");
  }

  function hideStatus() {
    $("generateStatus").classList.add("hidden");
  }

  // =========================================================
  // Deck Preview & Management
  // =========================================================
  function renderDeckPreview() {
    const { cards, quiz } = state.deck;
    $("cardCountBadge").textContent = cards.length;
    $("quizCountBadge").textContent = quiz.length;

    const hasCards = cards.length > 0;
    $("emptyDeckState").classList.toggle("hidden", hasCards);
    $("deckSummaryBox").classList.toggle("hidden", !hasCards);

    if (!hasCards) return;

    const mastered = cards.filter((c) => c.mastery === "mastered").length;
    $("statTotalCards").textContent = cards.length;
    $("statMastered").textContent = mastered;
    $("statQuizReady").textContent = quiz.length;

    const list = $("previewCardList");
    list.innerHTML = "";
    cards.forEach((card, idx) => {
      const li = document.createElement("li");
      li.className = "preview-card-item";

      const content = document.createElement("div");
      const strong = document.createElement("strong");
      strong.textContent = `${idx + 1}. ${card.front}`;
      const span = document.createElement("span");
      span.textContent = card.back;
      content.append(strong, span);

      const delBtn = document.createElement("button");
      delBtn.className = "delete-card-btn";
      delBtn.title = "Delete card";
      delBtn.textContent = "✕";
      delBtn.addEventListener("click", () => {
        state.deck.cards.splice(idx, 1);
        state.deck.quiz = window.RecallParser.generateQuizFromCards(state.deck.cards);
        renderDeckPreview();
      });

      li.append(content, delBtn);
      list.appendChild(li);
    });
  }

  function saveCurrentDeck() {
    if (state.deck.cards.length === 0) return;
    const saved = getSavedDecks();
    const existingIdx = saved.findIndex((d) => d.id === state.deck.id);
    const snapshot = JSON.parse(JSON.stringify(state.deck));
    snapshot.savedAt = new Date().toISOString();

    if (existingIdx >= 0) {
      saved[existingIdx] = snapshot;
    } else {
      saved.unshift(snapshot);
    }
    localStorage.setItem(STORAGE_KEYS.DECKS, JSON.stringify(saved));
    showStatus(`Saved "${snapshot.title}" to your browser library!`, "success");
  }

  function getSavedDecks() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEYS.DECKS) || "[]");
    } catch {
      return [];
    }
  }

  function exportCurrentDeck() {
    if (state.deck.cards.length === 0) {
      showStatus("Generate or add cards before exporting.", "error");
      return;
    }
    const blob = new Blob([JSON.stringify(state.deck, null, 2)], {
      type: "application/json"
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${(state.deck.title || "deck").toLowerCase().replace(/\s+/g, "-")}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  // =========================================================
  // Flashcard Study Engine (3D Flip + Spaced Repetition)
  // =========================================================
  function bindFlashcardControls() {
    const cardEl = $("flashcard");
    cardEl.addEventListener("click", toggleFlip);
    cardEl.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        toggleFlip();
      }
    });

    $("prevCardBtn").addEventListener("click", () => stepCard(-1));
    $("nextCardBtn").addEventListener("click", () => stepCard(1));

    $("shuffleCardsBtn").addEventListener("click", () => {
      state.study.queue = window.RecallParser.shuffleArray(state.study.queue);
      state.study.index = 0;
      renderCurrentFlashcard();
    });

    $("resetProgressBtn").addEventListener("click", () => {
      state.deck.cards.forEach((c) => (c.mastery = "new"));
      setupFlashcardView();
      renderDeckPreview();
    });

    document.querySelectorAll(".srs-btn").forEach((btn) => {
      btn.addEventListener("click", () => rateCurrentCard(btn.dataset.rating));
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

    // Global keyboard shortcuts when Flashcards view is active
    document.addEventListener("keydown", (e) => {
      if (!$("view-flashcards").classList.contains("active")) return;
      if (document.querySelector(".modal:not(.hidden)")) return;

      if (e.code === "Space") {
        e.preventDefault();
        toggleFlip();
      } else if (e.key === "ArrowRight") {
        stepCard(1);
      } else if (e.key === "ArrowLeft") {
        stepCard(-1);
      } else if (e.key === "1") {
        rateCurrentCard("again");
      } else if (e.key === "2") {
        rateCurrentCard("good");
      } else if (e.key === "3") {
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
    const pct = ((state.study.index + 1) / queue.length) * 100;
    $("studyProgressBar").style.width = `${pct}%`;
  }

  function toggleFlip() {
    state.study.flipped = !state.study.flipped;
    $("flashcard").classList.toggle("flipped", state.study.flipped);
  }

  function stepCard(delta) {
    const len = state.study.queue.length;
    if (!len) return;
    if (delta > 0 && state.study.index >= len - 1) {
      showDeckCompletePrompt();
      return;
    }
    state.study.index = (state.study.index + delta + len) % len;
    renderCurrentFlashcard();
  }

  function showDeckCompletePrompt() {
    $("deckCompleteMsg").textContent =
      `You've reviewed all ${state.study.queue.length} cards in "${state.deck.title}". Ready for the Quiz session?`;
    $("deckCompleteModal").classList.remove("hidden");
  }

  function rateCurrentCard(rating) {
    const queue = state.study.queue;
    const card = queue[state.study.index];
    if (!card) return;

    if (rating === "again") {
      card.mastery = "learning";
      // Re-insert card a few spots later for spaced repetition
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

  // =========================================================
  // Quiz Engine
  // =========================================================
  function bindQuizControls() {
    $("beginQuizBtn").addEventListener("click", startQuizSession);
    $("quizNextBtn").addEventListener("click", nextQuizQuestion);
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

  function startQuizSession() {
    const lengthVal = $("quizLengthSelect").value;
    const typeVal = $("quizTypeSelect").value;

    let pool = state.deck.quiz.slice();
    if (typeVal === "mcq") {
      pool = pool.filter((q) => q.type === "mcq");
    } else if (typeVal === "tf") {
      pool = pool.filter((q) => q.type === "tf");
    }

    if (pool.length === 0) {
      pool = state.deck.quiz.slice();
    }

    pool = window.RecallParser.shuffleArray(pool);
    if (lengthVal !== "all") {
      pool = pool.slice(0, parseInt(lengthVal, 10));
    }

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
    renderQuizQuestion();
  }

  function renderQuizQuestion() {
    const q = state.quiz.questions[state.quiz.index];
    const total = state.quiz.questions.length;

    $("quizQuestionCounter").textContent = `Question ${state.quiz.index + 1} of ${total}`;
    $("quizScorePill").textContent = `Score: ${state.quiz.score}`;
    $("quizStreakPill").textContent = `🔥 Streak: ${state.quiz.streak}`;
    $("quizProgressBar").style.width = `${((state.quiz.index + 1) / total) * 100}%`;

    $("quizTypeBadge").textContent = q.type === "tf" ? "True / False" : "Multiple Choice";
    $("quizQuestionText").textContent = q.question;
    $("quizFeedbackBox").classList.add("hidden");

    const optionsList = $("quizOptionsList");
    optionsList.innerHTML = "";
    q.options.forEach((opt) => {
      const btn = document.createElement("button");
      btn.className = "quiz-option-btn";
      btn.textContent = opt;
      btn.addEventListener("click", () => handleQuizAnswer(btn, opt, q));
      optionsList.appendChild(btn);
    });
  }

  function handleQuizAnswer(clickedBtn, selected, q) {
    const buttons = $("quizOptionsList").querySelectorAll("button");
    buttons.forEach((b) => {
      b.disabled = true;
      if (b.textContent === q.correctAnswer) {
        b.classList.add("correct");
      }
    });

    const isCorrect = selected === q.correctAnswer;
    if (isCorrect) {
      state.quiz.score++;
      state.quiz.streak++;
      state.quiz.bestStreak = Math.max(state.quiz.bestStreak, state.quiz.streak);
      awardCoins(5, "Correct answer");
      $("quizFeedbackText").textContent = `✅ Correct! ${q.explanation} (+5 🪙)`;
    } else {
      clickedBtn.classList.add("wrong");
      state.quiz.streak = 0;
      state.quiz.missed.push({
        question: q.question,
        yourAnswer: selected,
        correctAnswer: q.correctAnswer,
        explanation: q.explanation
      });
      $("quizFeedbackText").textContent = `❌ Not quite. Correct answer: ${q.correctAnswer} — Explanation: ${q.explanation}`;
    }

    $("quizScorePill").textContent = `Score: ${state.quiz.score}`;
    $("quizStreakPill").textContent = `🔥 Streak: ${state.quiz.streak}`;
    $("quizFeedbackBox").classList.remove("hidden");
  }

  function nextQuizQuestion() {
    if (state.quiz.index < state.quiz.questions.length - 1) {
      state.quiz.index++;
      renderQuizQuestion();
    } else {
      showQuizResults();
    }
  }

  function showQuizResults() {
    $("quizActiveCard").classList.add("hidden");
    $("quizResultsCard").classList.remove("hidden");

    const total = state.quiz.questions.length;
    const pct = total ? Math.round((state.quiz.score / total) * 100) : 0;

    $("finalScoreVal").textContent = `${pct}%`;
    $("finalCorrectVal").textContent = `${state.quiz.score}/${total}`;
    $("finalBestStreakVal").textContent = state.quiz.bestStreak;

    if (pct >= 80) {
      $("resultsEmoji").textContent = "🏆";
      $("resultsHeadline").textContent = "Outstanding Work!";
    } else if (pct >= 50) {
      $("resultsEmoji").textContent = "👏";
      $("resultsHeadline").textContent = "Solid Effort!";
    } else {
      $("resultsEmoji").textContent = "📚";
      $("resultsHeadline").textContent = "Keep Practicing!";
    }
    $("resultsSubtext").textContent = `You completed "${state.deck.title}" (+15 🪙 completion bonus!)`;
    awardCoins(15, "Quiz completed");

    const missedBox = $("missedReviewBox");
    const missedList = $("missedList");
    missedList.innerHTML = "";

    if (state.quiz.missed.length > 0) {
      missedBox.classList.remove("hidden");
      state.quiz.missed.forEach((m) => {
        const li = document.createElement("li");
        li.innerHTML = `<strong>${escapeHtml(m.question)}</strong><br/>Your answer: ${escapeHtml(
          m.yourAnswer
        )} &bull; Correct: <strong>${escapeHtml(m.correctAnswer)}</strong><br/><span class="muted-label">Explanation: ${escapeHtml(
          m.explanation || m.correctAnswer
        )}</span>`;
        missedList.appendChild(li);
      });
    } else {
      missedBox.classList.add("hidden");
    }
  }

  function escapeHtml(str) {
    return str
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // =========================================================
  // Daily Streak & Coins System
  // =========================================================
  function getTodayKey() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  function getYesterdayKey() {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function loadRewards() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEYS.REWARDS) || "{}");
      return {
        coins: Number(raw.coins) || 0,
        streak: Number(raw.streak) || 0,
        lastClaimDate: raw.lastClaimDate || null
      };
    } catch {
      return { coins: 0, streak: 0, lastClaimDate: null };
    }
  }

  function saveRewards(data) {
    localStorage.setItem(STORAGE_KEYS.REWARDS, JSON.stringify(data));
  }

  function initRewards() {
    const rewards = loadRewards();
    // Reset streak visually if user missed yesterday and hasn't claimed today
    const today = getTodayKey();
    const yesterday = getYesterdayKey();
    if (rewards.lastClaimDate && rewards.lastClaimDate !== today && rewards.lastClaimDate !== yesterday) {
      rewards.streak = 0;
      saveRewards(rewards);
    }

    updateRewardsUI();

    const openRewards = () => {
      renderRewardsModal();
      $("rewardsModal").classList.remove("hidden");
    };

    $("streakBadgeBtn").addEventListener("click", openRewards);
    $("coinsBadgeBtn").addEventListener("click", openRewards);
    $("bannerDailyBtn").addEventListener("click", openRewards);
    $("claimDailyBtn").addEventListener("click", claimDailyReward);
  }

  function updateRewardsUI() {
    const rewards = loadRewards();
    $("topbarStreakVal").textContent = `${rewards.streak}d`;
    $("topbarCoinsVal").textContent = rewards.coins;
  }

  function renderRewardsModal() {
    const rewards = loadRewards();
    const today = getTodayKey();
    const claimedToday = rewards.lastClaimDate === today;

    $("modalStreakCount").textContent = `${rewards.streak} ${rewards.streak === 1 ? "Day" : "Days"}`;
    $("modalCoinsCount").textContent = rewards.coins;

    // 7-day cycle index
    const completedInCycle = rewards.streak % 7 === 0 && rewards.streak > 0 && claimedToday
      ? 7
      : rewards.streak % 7;

    const cal = $("streakCalendar");
    cal.innerHTML = "";
    DAILY_REWARD_SCHEDULE.forEach((amount, idx) => {
      const dayNum = idx + 1;
      const cell = document.createElement("div");
      cell.className = "streak-day";
      if (idx < completedInCycle) {
        cell.classList.add("claimed");
      } else if (idx === completedInCycle && !claimedToday) {
        cell.classList.add("next");
      }
      cell.innerHTML = `<strong>Day ${dayNum}</strong><span>+${amount}🪙</span>`;
      cal.appendChild(cell);
    });

    const nextIdx = claimedToday ? Math.max(0, completedInCycle - 1) : completedInCycle;
    const nextReward = DAILY_REWARD_SCHEDULE[nextIdx % 7];
    const btn = $("claimDailyBtn");
    const status = $("dailyClaimStatus");

    if (claimedToday) {
      btn.disabled = true;
      btn.textContent = "✅ Claimed Today";
      status.textContent = "Come back tomorrow to keep your streak growing!";
    } else {
      btn.disabled = false;
      btn.textContent = `🎁 Claim +${nextReward} Coins`;
      status.textContent = "Claim your daily check-in bonus now!";
    }
  }

  function claimDailyReward() {
    const rewards = loadRewards();
    const today = getTodayKey();
    const yesterday = getYesterdayKey();

    if (rewards.lastClaimDate === today) return;

    if (rewards.lastClaimDate === yesterday) {
      rewards.streak += 1;
    } else {
      rewards.streak = 1;
    }

    const rewardIdx = (rewards.streak - 1) % 7;
    const amount = DAILY_REWARD_SCHEDULE[rewardIdx];
    rewards.coins += amount;
    rewards.lastClaimDate = today;

    saveRewards(rewards);
    updateRewardsUI();
    renderRewardsModal();
    showCoinToast(`+${amount} 🪙 Daily Streak Bonus (Day ${rewards.streak})!`);
  }

  let toastTimer = null;
  function awardCoins(amount, reason) {
    const rewards = loadRewards();
    rewards.coins += amount;
    saveRewards(rewards);
    updateRewardsUI();
    showCoinToast(`+${amount} 🪙 ${reason}`);
  }

  function showCoinToast(msg) {
    const toast = $("coinToast");
    toast.textContent = msg;
    toast.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.classList.add("hidden");
    }, 2400);
  }

  // =========================================================
  // Modals (Saved Decks, Add Card, AI Settings)
  // =========================================================
  function bindModals() {
    document.querySelectorAll("[data-close-modal]").forEach((el) => {
      el.addEventListener("click", () => {
        $(el.dataset.closeModal).classList.add("hidden");
      });
    });

    // Saved Decks Modal
    $("decksDrawerBtn").addEventListener("click", () => {
      renderSavedDecksList();
      $("decksModal").classList.remove("hidden");
    });

    // Add Card Modal
    $("addCardModalBtn").addEventListener("click", () => {
      $("addCardModal").classList.remove("hidden");
    });

    $("addCardForm").addEventListener("submit", (e) => {
      e.preventDefault();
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
      state.deck.quiz = window.RecallParser.generateQuizFromCards(state.deck.cards);

      $("newCardFront").value = "";
      $("newCardBack").value = "";
      $("addCardModal").classList.add("hidden");
      renderDeckPreview();
    });

    // AI Settings Modal
    $("aiSettingsBtn").addEventListener("click", () => {
      $("geminiApiKeyInput").value = localStorage.getItem(STORAGE_KEYS.API_KEY) || "";
      $("aiSettingsModal").classList.remove("hidden");
    });

    $("aiSettingsForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const key = $("geminiApiKeyInput").value.trim();
      if (key) {
        localStorage.setItem(STORAGE_KEYS.API_KEY, key);
      } else {
        localStorage.removeItem(STORAGE_KEYS.API_KEY);
      }
      $("aiSettingsModal").classList.add("hidden");
    });

    $("clearApiKeyBtn").addEventListener("click", () => {
      localStorage.removeItem(STORAGE_KEYS.API_KEY);
      $("geminiApiKeyInput").value = "";
    });
  }

  function renderSavedDecksList() {
    const list = $("savedDecksList");
    const decks = getSavedDecks();
    list.innerHTML = "";

    if (decks.length === 0) {
      list.innerHTML = `<li class="muted-label">No saved decks yet. Generate a deck and click "💾 Save Deck".</li>`;
      return;
    }

    decks.forEach((d, idx) => {
      const li = document.createElement("li");
      li.className = "saved-deck-item";

      const info = document.createElement("div");
      const title = document.createElement("strong");
      title.textContent = d.title;
      const meta = document.createElement("div");
      meta.className = "muted-label";
      meta.textContent = `${d.cards.length} cards`;
      info.append(title, meta);

      const actions = document.createElement("div");
      actions.className = "saved-deck-actions";

      const loadBtn = document.createElement("button");
      loadBtn.className = "secondary-btn sm";
      loadBtn.textContent = "Load";
      loadBtn.addEventListener("click", () => {
        state.deck = JSON.parse(JSON.stringify(d));
        $("deckTitleInput").value = state.deck.title;
        renderDeckPreview();
        $("decksModal").classList.add("hidden");
      });

      const delBtn = document.createElement("button");
      delBtn.className = "delete-card-btn";
      delBtn.textContent = "🗑";
      delBtn.addEventListener("click", () => {
        decks.splice(idx, 1);
        localStorage.setItem(STORAGE_KEYS.DECKS, JSON.stringify(decks));
        renderSavedDecksList();
      });

      actions.append(loadBtn, delBtn);
      li.append(info, actions);
      list.appendChild(li);
    });
  }

  // =========================================================
  // Phone & Screen Study Reminder
  // =========================================================
  function loadReminder() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEYS.REMINDER) || "{}");
      return {
        enabled: Boolean(raw.enabled),
        time: raw.time || "19:00",
        message: raw.message || "Time to study! Are you ready for the game?",
        lastFiredDate: raw.lastFiredDate || null
      };
    } catch {
      return {
        enabled: false,
        time: "19:00",
        message: "Time to study! Are you ready for the game?",
        lastFiredDate: null
      };
    }
  }

  function saveReminder(data) {
    localStorage.setItem(STORAGE_KEYS.REMINDER, JSON.stringify(data));
  }

  function initReminder() {
    const r = loadReminder();
    $("reminderEnabledToggle").checked = r.enabled;
    $("reminderTimeInput").value = r.time;
    $("reminderMsgInput").value = r.message;
    updateReminderStatusText(r);

    $("bannerReminderBtn").addEventListener("click", () => {
      updateReminderStatusText(loadReminder());
      $("reminderModal").classList.remove("hidden");
    });

    $("saveReminderBtn").addEventListener("click", async () => {
      const enabled = $("reminderEnabledToggle").checked;
      const time = $("reminderTimeInput").value || "19:00";
      const message =
        $("reminderMsgInput").value.trim() || "Time to study! Are you ready for the game?";

      if (enabled && "Notification" in window && Notification.permission === "default") {
        try {
          await Notification.requestPermission();
        } catch {
          // Ignore permission prompt errors in restricted environments
        }
      }

      const updated = { ...loadReminder(), enabled, time, message };
      saveReminder(updated);
      updateReminderStatusText(updated);
      showCoinToast(enabled ? `⏰ Reminder set for ${time}` : "⏰ Reminder paused");
    });

    $("testReminderBtn").addEventListener("click", async () => {
      const message =
        $("reminderMsgInput").value.trim() || "Time to study! Are you ready for the game?";
      if ("Notification" in window && Notification.permission === "default") {
        try {
          await Notification.requestPermission();
        } catch {
          // Ignore
        }
      }
      $("reminderModal").classList.add("hidden");
      triggerReminderPopup(message);
    });

    $("downloadIcsBtn").addEventListener("click", () => {
      const time = $("reminderTimeInput").value || "19:00";
      const message =
        $("reminderMsgInput").value.trim() || "Time to study! Are you ready for the game?";
      downloadCalendarReminder(time, message);
    });

    $("reminderSnoozeBtn").addEventListener("click", () => {
      $("reminderPopupModal").classList.add("hidden");
      showCoinToast("⏱ Snoozed for 10 minutes");
      const msg = $("reminderPopupMessage").textContent;
      setTimeout(() => triggerReminderPopup(msg), 10 * 60 * 1000);
    });

    $("reminderStartBtn").addEventListener("click", () => {
      $("reminderPopupModal").classList.add("hidden");
      if (state.deck.cards.length > 0) {
        switchView("flashcards");
      } else {
        switchView("create");
      }
    });

    setInterval(checkReminderSchedule, 20000);
  }

  function updateReminderStatusText(r) {
    const el = $("reminderStatusText");
    if (!r.enabled) {
      el.textContent = "Reminder is currently off. Toggle Active & Save, or add to Phone Calendar (.ics).";
      return;
    }
    const notifState =
      "Notification" in window ? Notification.permission : "unsupported";
    el.textContent =
      notifState === "granted"
        ? `Active daily at ${r.time} (Phone/Browser notifications enabled).`
        : `Active daily at ${r.time} (In-app pop-up enabled; allow notifications for lock-screen alerts).`;
  }

  function checkReminderSchedule() {
    const r = loadReminder();
    if (!r.enabled) return;

    const now = new Date();
    const hh = String(now.getHours()).padStart(2, "0");
    const mm = String(now.getMinutes()).padStart(2, "0");
    const currentHHMM = `${hh}:${mm}`;
    const today = getTodayKey();

    if (currentHHMM === r.time && r.lastFiredDate !== today) {
      r.lastFiredDate = today;
      saveReminder(r);
      triggerReminderPopup(r.message);
    }
  }

  function triggerReminderPopup(message) {
    $("reminderPopupMessage").textContent = message;
    $("reminderPopupModal").classList.remove("hidden");

    if ("Notification" in window && Notification.permission === "granted") {
      try {
        new Notification("Acadify AI — Study Reminder", {
          body: message,
          tag: "acadify-study-reminder"
        });
      } catch {
        // Fallback already shown via in-app popup
      }
    }
  }

  function downloadCalendarReminder(timeStr, message) {
    const [hh, mm] = timeStr.split(":").map((n) => parseInt(n, 10) || 0);
    const start = new Date();
    start.setHours(hh, mm, 0, 0);
    if (start.getTime() < Date.now()) {
      start.setDate(start.getDate() + 1);
    }
    const end = new Date(start.getTime() + 15 * 60 * 1000);

    const fmt = (d) =>
      d.getFullYear() +
      String(d.getMonth() + 1).padStart(2, "0") +
      String(d.getDate()).padStart(2, "0") +
      "T" +
      String(d.getHours()).padStart(2, "0") +
      String(d.getMinutes()).padStart(2, "0") +
      "00";

    const ics = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Acadify AI//Study Reminder//EN",
      "BEGIN:VEVENT",
      `UID:acadify-${Date.now()}@acadify.local`,
      `DTSTAMP:${fmt(new Date())}`,
      `DTSTART:${fmt(start)}`,
      `DTEND:${fmt(end)}`,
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
    const a = document.createElement("a");
    a.href = url;
    a.download = "acadify-study-reminder.ics";
    a.click();
    URL.revokeObjectURL(url);
    showCoinToast("📅 Downloaded .ics — open it on your phone to add the alarm!");
  }

  document.addEventListener("DOMContentLoaded", init);
})();
