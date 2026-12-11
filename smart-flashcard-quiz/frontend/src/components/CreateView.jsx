import React, { useRef, useState } from "react";
import {
  HERO_PREVIEW_CARDS,
  SAMPLE_NOTES,
  extractTextFromFile,
  generateLocalFlashcards,
  generateQuizFromCards,
  generateWithGemini
} from "../utils/parser";
import { STORAGE_KEYS } from "../utils/storage";

export default function CreateView({
  deck,
  onDeckGenerated,
  onDeleteCard,
  onSaveDeck,
  onExportDeck,
  onOpenAddCard,
  onOpenRewards,
  onOpenReminder,
  onSwitchView,
  onAwardCoins,
  onShowToast
}) {
  // Hero mini-card + quiz teaser state
  const [heroTopic, setHeroTopic] = useState("biology");
  const [heroFlipped, setHeroFlipped] = useState(false);
  const [heroQuizSelected, setHeroQuizSelected] = useState(null);

  // Input state
  const [inputMode, setInputMode] = useState("paste"); // "paste" | "upload"
  const [deckTitle, setDeckTitle] = useState(deck.title || "");
  const [notesText, setNotesText] = useState("");
  const [extractedText, setExtractedText] = useState("");
  const [fileInfo, setFileInfo] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [maxCards, setMaxCards] = useState(20);
  const [engine, setEngine] = useState("local");
  const [generating, setGenerating] = useState(false);
  const [status, setStatus] = useState(null); // { type, msg }

  const fileInputRef = useRef(null);

  const heroData = HERO_PREVIEW_CARDS[heroTopic];
  const words = notesText.trim() ? notesText.trim().split(/\s+/).length : 0;

  const handleSelectHeroTopic = (key) => {
    setHeroTopic(key);
    setHeroFlipped(false);
    setHeroQuizSelected(null);
  };

  const handleHeroQuizPick = (opt) => {
    if (heroQuizSelected !== null) return;
    setHeroQuizSelected(opt);
    if (opt === heroData.quiz.answer) {
      onAwardCoins(5, "Quick Check");
    }
  };

  const handleLaunchFullQuiz = () => {
    const sample = SAMPLE_NOTES[heroData.sampleKey];
    if (sample) {
      const cards = generateLocalFlashcards(sample.text, 15);
      const quiz = generateQuizFromCards(cards);
      setDeckTitle(sample.title);
      setNotesText(sample.text);
      onDeckGenerated({
        id: "deck_" + Date.now(),
        title: sample.title,
        cards,
        quiz
      });
    }
    onSwitchView("quiz");
  };

  const handleLoadSample = (key) => {
    const sample = SAMPLE_NOTES[key];
    if (!sample) return;
    setDeckTitle(sample.title);
    setNotesText(sample.text);
    setStatus({ type: "info", msg: "Sample notes loaded! Click 'Generate Flashcards & Quiz'." });
  };

  const handleFile = async (file) => {
    if (!file) return;
    setStatus({ type: "info", msg: `Reading "${file.name}"...` });
    try {
      const text = await extractTextFromFile(file);
      if (!text) {
        setStatus({ type: "error", msg: "No readable text found in this file." });
        return;
      }
      const wordCount = text.split(/\s+/).length;
      setFileInfo({
        name: file.name,
        meta: `${(file.size / 1024).toFixed(1)} KB • ${wordCount} words extracted`
      });
      setExtractedText(text);
      if (!deckTitle.trim()) {
        setDeckTitle(file.name.replace(/\.[^.]+$/, ""));
      }
      setStatus({
        type: "success",
        msg: `Extracted ${wordCount} words from "${file.name}". Ready to generate!`
      });
    } catch (err) {
      setStatus({ type: "error", msg: err.message || "Failed to read file." });
    }
  };

  const handleGenerate = async () => {
    const sourceText = inputMode === "paste" ? notesText.trim() : extractedText.trim();
    if (!sourceText || sourceText.length < 15) {
      setStatus({ type: "error", msg: "Please paste some notes or upload a document first." });
      return;
    }

    setGenerating(true);
    setStatus(null);

    try {
      let cards = [];
      if (engine === "gemini") {
        const apiKey = localStorage.getItem(STORAGE_KEYS.API_KEY) || "";
        cards = await generateWithGemini(sourceText, maxCards, apiKey);
      } else {
        cards = generateLocalFlashcards(sourceText, maxCards);
      }

      if (!cards.length) {
        setStatus({
          type: "error",
          msg: "Could not extract clear pairs. Try formatting key points as 'Term: Definition' or full sentences."
        });
        return;
      }

      const quiz = generateQuizFromCards(cards);
      onDeckGenerated({
        id: "deck_" + Date.now(),
        title: deckTitle.trim() || "Study Deck",
        cards,
        quiz
      });
      onShowToast(`✨ Generated ${cards.length} flashcards!`);
      onSwitchView("flashcards");
    } catch (err) {
      setStatus({ type: "error", msg: err.message || "Generation failed." });
    } finally {
      setGenerating(false);
    }
  };

  const masteredCount = deck.cards.filter((c) => c.mastery === "mastered").length;

  return (
    <section className="view active">
      {/* Game Banner */}
      <div className="game-banner" role="banner">
        <div className="game-banner-left">
          <span className="game-banner-emoji" aria-hidden="true">
            🎮
          </span>
          <div>
            <strong className="game-banner-title">Are you ready for the game?</strong>
            <span className="game-banner-sub">
              Build your deck, keep your daily streak alive, and earn coins!
            </span>
          </div>
        </div>
        <div className="game-banner-actions">
          <button className="banner-claim-btn secondary" onClick={onOpenReminder}>
            ⏰ Set Reminder
          </button>
          <button className="banner-claim-btn" onClick={onOpenRewards}>
            🔥 Daily Rewards
          </button>
        </div>
      </div>

      {/* Split Hero with Topic Mini-Flashcard & Quiz Teaser */}
      <div className="hero-showcase">
        <div className="hero-header hero-copy">
          <h1>
            Turn your notes into{" "}
            <span className="gradient-text">smart flashcards &amp; quizzes</span>
          </h1>
          <p>
            Paste your study notes or upload a PDF/document. Everything runs right in your
            browser.
          </p>
          <div className="hero-feature-pills">
            <span className="feature-pill">⚡ Instant PDF → Cards</span>
            <span className="feature-pill">🔥 Daily Streaks &amp; Coins</span>
            <span className="feature-pill">🎯 Smart Quizzes</span>
          </div>
        </div>

        <div className="hero-preview-wrap">
          <div className="mini-topic-bar" role="tablist" aria-label="Preview Topics">
            {Object.entries(HERO_PREVIEW_CARDS).map(([key, item]) => (
              <button
                key={key}
                type="button"
                className={`mini-topic-btn ${heroTopic === key ? "active" : ""}`}
                onClick={() => handleSelectHeroTopic(key)}
              >
                {item.badge}
              </button>
            ))}
          </div>

          <div className="mini-card-stage">
            <div
              className={`mini-flashcard ${heroFlipped ? "flipped" : ""}`}
              tabIndex={0}
              role="button"
              aria-label="Sample flashcard, click to flip"
              onClick={() => setHeroFlipped((f) => !f)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setHeroFlipped((f) => !f);
                }
              }}
            >
              <div className="mini-card-face mini-card-front">
                <span className="card-pill">{heroData.badge}</span>
                <div className="mini-card-text">{heroData.front}</div>
                <span className="card-hint">Click card to reveal answer ↻</span>
              </div>
              <div className="mini-card-face mini-card-back">
                <span className="card-pill answer">Answer</span>
                <div className="mini-card-text">{heroData.back}</div>
                <span className="card-hint">Pick another topic above or click to flip back</span>
              </div>
            </div>
          </div>

          <div className="mini-quiz-teaser">
            <div className="mini-quiz-strip">
              <span className="mini-quiz-title">🎯 Quiz Session</span>
              <span className="mini-quiz-meta">MCQ &amp; T/F • 🔥 Streaks • +5 🪙/answer</span>
            </div>
            <div className="mini-quiz-q">{heroData.quiz.question}</div>
            <div className="mini-quiz-options">
              {heroData.quiz.options.map((opt) => {
                let cls = "mini-quiz-opt";
                if (heroQuizSelected !== null) {
                  if (opt === heroData.quiz.answer) cls += " correct";
                  else if (opt === heroQuizSelected) cls += " wrong";
                }
                return (
                  <button
                    key={opt}
                    type="button"
                    className={cls}
                    disabled={heroQuizSelected !== null}
                    onClick={() => handleHeroQuizPick(opt)}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
            <div className="mini-quiz-footer">
              <span className="muted-label">
                {heroQuizSelected === null
                  ? "Pick an answer to test yourself!"
                  : heroQuizSelected === heroData.quiz.answer
                  ? "✅ Spot on! +5 🪙"
                  : `❌ Answer: ${heroData.quiz.answer}`}
              </span>
              <button type="button" className="text-btn" onClick={handleLaunchFullQuiz}>
                🚀 Start Full Quiz →
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Input & Preview Grid */}
      <div className="create-grid">
        <div className="card input-panel">
          <div className="input-mode-tabs">
            <button
              className={`mode-tab ${inputMode === "paste" ? "active" : ""}`}
              onClick={() => setInputMode("paste")}
            >
              📝 Paste Notes
            </button>
            <button
              className={`mode-tab ${inputMode === "upload" ? "active" : ""}`}
              onClick={() => setInputMode("upload")}
            >
              📄 Upload PDF / Doc
            </button>
          </div>

          {inputMode === "paste" ? (
            <div className="input-pane active">
              <div className="pane-toolbar">
                <input
                  type="text"
                  className="title-input"
                  placeholder="Deck title (e.g., Biology Chapter 4)..."
                  value={deckTitle}
                  onChange={(e) => setDeckTitle(e.target.value)}
                />
                <div className="sample-pills">
                  <span className="muted-label">Try sample:</span>
                  <button className="pill-btn" onClick={() => handleLoadSample("biology")}>
                    🧬 Biology
                  </button>
                  <button className="pill-btn" onClick={() => handleLoadSample("javascript")}>
                    💻 JavaScript
                  </button>
                  <button className="pill-btn" onClick={() => handleLoadSample("history")}>
                    🏛️ History
                  </button>
                </div>
              </div>

              <textarea
                className="notes-textarea"
                value={notesText}
                onChange={(e) => setNotesText(e.target.value)}
                placeholder={`Paste your notes, definitions, bullet points, or textbook paragraphs here...\n\nExamples that work great:\n• Photosynthesis: The process by which green plants convert sunlight into chemical energy.\n• Mitochondria - The powerhouse of the cell, responsible for producing ATP.\n• What is osmosis? The movement of water molecules across a semipermeable membrane.`}
              />

              <div className="textarea-footer">
                <span className="muted-label">
                  {words} words • {notesText.length} characters
                </span>
                <button
                  className="text-btn"
                  onClick={() => {
                    setNotesText("");
                    setStatus(null);
                  }}
                >
                  Clear
                </button>
              </div>
            </div>
          ) : (
            <div className="input-pane active">
              <div
                className={`dropzone ${isDragging ? "dragover" : ""}`}
                tabIndex={0}
                role="button"
                aria-label="Upload PDF, TXT, MD, or CSV file"
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  if (e.dataTransfer.files.length) handleFile(e.dataTransfer.files[0]);
                }}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.txt,.md,.csv"
                  hidden
                  onChange={(e) => {
                    if (e.target.files.length) handleFile(e.target.files[0]);
                  }}
                />
                <div className="dropzone-icon">📁</div>
                <h3>Drag &amp; drop your file here</h3>
                <p>
                  Supports <strong>.PDF</strong>, <strong>.TXT</strong>, <strong>.MD</strong>,
                  and <strong>.CSV</strong>
                </p>
                <button
                  type="button"
                  className="secondary-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    fileInputRef.current?.click();
                  }}
                >
                  Browse Files
                </button>
              </div>

              {fileInfo && (
                <div className="file-status">
                  <div className="file-status-info">
                    <span className="file-name">{fileInfo.name}</span>
                    <span className="muted-label">{fileInfo.meta}</span>
                  </div>
                  <button
                    className="text-btn"
                    onClick={() => {
                      setFileInfo(null);
                      setExtractedText("");
                      if (fileInputRef.current) fileInputRef.current.value = "";
                    }}
                  >
                    Remove
                  </button>
                </div>
              )}

              {extractedText && (
                <div className="extracted-preview">
                  <label className="muted-label">Extracted Text Preview (editable):</label>
                  <textarea
                    className="notes-textarea compact"
                    value={extractedText}
                    onChange={(e) => setExtractedText(e.target.value)}
                  />
                </div>
              )}
            </div>
          )}

          <div className="generate-bar">
            <div className="gen-options">
              <label className="select-group">
                <span>Max Cards:</span>
                <select
                  value={maxCards}
                  onChange={(e) => setMaxCards(parseInt(e.target.value, 10))}
                >
                  <option value={10}>10</option>
                  <option value={20}>20</option>
                  <option value={35}>35</option>
                  <option value={50}>50</option>
                </select>
              </label>
              <label className="select-group">
                <span>Engine:</span>
                <select value={engine} onChange={(e) => setEngine(e.target.value)}>
                  <option value="local">⚡ Smart Local (Instant)</option>
                  <option value="gemini">✨ Gemini AI (API Key)</option>
                </select>
              </label>
            </div>

            <button className="primary-btn" disabled={generating} onClick={handleGenerate}>
              {generating ? "Generating..." : "Generate Flashcards & Quiz"}
            </button>
          </div>

          {status && <div className={`status-banner ${status.type}`}>{status.msg}</div>}
        </div>

        {/* Right Preview Panel */}
        <div className="card preview-panel">
          <div className="panel-header">
            <h2>Current Deck</h2>
            <div className="panel-actions">
              <button className="secondary-btn sm" onClick={onOpenAddCard}>
                + Add Card
              </button>
              <button
                className="secondary-btn sm"
                onClick={onExportDeck}
                title="Export JSON"
              >
                ⬇ Export
              </button>
            </div>
          </div>

          {!deck.cards.length ? (
            <div className="empty-state">
              <div className="empty-icon">🧠</div>
              <h3>No flashcards yet</h3>
              <p>
                Paste notes or upload a PDF on the left and click <strong>Generate</strong> to
                build your study deck.
              </p>
            </div>
          ) : (
            <div className="deck-summary">
              <div className="stats-row">
                <div className="stat-chip">
                  <strong>{deck.cards.length}</strong>
                  <span>Cards</span>
                </div>
                <div className="stat-chip">
                  <strong>{masteredCount}</strong>
                  <span>Mastered</span>
                </div>
                <div className="stat-chip">
                  <strong>{deck.quiz.length}</strong>
                  <span>Quiz Qs</span>
                </div>
              </div>

              <div className="quick-launch">
                <button
                  className="primary-btn full"
                  onClick={() => onSwitchView("flashcards")}
                >
                  🗂️ Study Flashcards
                </button>
                <button className="secondary-btn full" onClick={() => onSwitchView("quiz")}>
                  🎯 Take Quiz
                </button>
              </div>

              <div className="card-list-header">
                <span>Generated Cards</span>
                <button className="text-btn" onClick={onSaveDeck}>
                  💾 Save Deck
                </button>
              </div>

              <ul className="preview-card-list">
                {deck.cards.map((card, idx) => (
                  <li key={card.id} className="preview-card-item">
                    <div>
                      <strong>
                        {idx + 1}. {card.front}
                      </strong>
                      <span>{card.back}</span>
                    </div>
                    <button
                      className="delete-card-btn"
                      title="Delete card"
                      onClick={() => onDeleteCard(idx)}
                    >
                      ✕
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
