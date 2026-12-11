import React, { useEffect, useState } from "react";
import { shuffleArray } from "../utils/parser";

export default function FlashcardsView({
  deck,
  onGoCreate,
  onGoQuiz,
  onUpdateMastery,
  onResetMastery,
  onAwardCoins,
  modalOpen
}) {
  const [queue, setQueue] = useState([]);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [showCompleteModal, setShowCompleteModal] = useState(false);

  useEffect(() => {
    setQueue(deck.cards.slice());
    setIndex(0);
    setFlipped(false);
    setShowCompleteModal(false);
  }, [deck.id, deck.cards.length]);

  const stepCard = (delta) => {
    if (!queue.length) return;
    if (delta > 0 && index >= queue.length - 1) {
      setShowCompleteModal(true);
      return;
    }
    setFlipped(false);
    setIndex((prev) => (prev + delta + queue.length) % queue.length);
  };

  const rateCard = (rating) => {
    const card = queue[index];
    if (!card) return;

    if (rating === "again") {
      onUpdateMastery(card.id, "learning");
      const nextQueue = queue.slice();
      const reinsertAt = Math.min(index + 3, nextQueue.length);
      nextQueue.splice(reinsertAt, 0, card);
      setQueue(nextQueue);
      setFlipped(false);
      setIndex((prev) => Math.min(prev + 1, nextQueue.length - 1));
      return;
    }

    if (rating === "good") {
      onUpdateMastery(card.id, "learning");
      onAwardCoins(2, "Card reviewed");
    } else if (rating === "easy") {
      onUpdateMastery(card.id, "mastered");
      onAwardCoins(2, "Card mastered");
    }

    if (index < queue.length - 1) {
      setFlipped(false);
      setIndex((prev) => prev + 1);
    } else {
      setShowCompleteModal(true);
    }
  };

  useEffect(() => {
    const onKeyDown = (e) => {
      if (modalOpen || showCompleteModal || !queue.length) return;
      if (e.code === "Space") {
        e.preventDefault();
        setFlipped((f) => !f);
      } else if (e.key === "ArrowRight") {
        stepCard(1);
      } else if (e.key === "ArrowLeft") {
        stepCard(-1);
      } else if (e.key === "1") {
        rateCard("again");
      } else if (e.key === "2") {
        rateCard("good");
      } else if (e.key === "3") {
        rateCard("easy");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  if (!deck.cards.length) {
    return (
      <section className="view active">
        <div className="card empty-view-card">
          <div className="empty-icon">🗂️</div>
          <h2>No flashcards loaded</h2>
          <p>Generate a deck from your notes or load a saved deck first.</p>
          <button className="primary-btn" onClick={onGoCreate}>
            Go to Create
          </button>
        </div>
      </section>
    );
  }

  const currentCard = queue[index] || deck.cards[0];
  const pct = queue.length ? ((index + 1) / queue.length) * 100 : 0;

  return (
    <section className="view active">
      <div className="study-workspace">
        <div className="study-header">
          <div>
            <h2>{deck.title}</h2>
            <span className="muted-label">
              Card {index + 1} of {queue.length}
            </span>
          </div>
          <div className="study-controls">
            <button
              className="secondary-btn sm"
              onClick={() => {
                setQueue(shuffleArray(queue));
                setIndex(0);
                setFlipped(false);
              }}
            >
              🔀 Shuffle
            </button>
            <button
              className="secondary-btn sm"
              onClick={() => {
                onResetMastery();
                setQueue(deck.cards.slice());
                setIndex(0);
                setFlipped(false);
              }}
            >
              ↺ Reset Mastery
            </button>
          </div>
        </div>

        <div className="progress-track">
          <div className="progress-fill" style={{ width: `${pct}%` }} />
        </div>

        <div className="flashcard-stage">
          <div
            className={`flashcard ${flipped ? "flipped" : ""}`}
            tabIndex={0}
            role="button"
            aria-label="Flashcard, press Space or click to flip"
            onClick={() => setFlipped((f) => !f)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                setFlipped((f) => !f);
              }
            }}
          >
            <div className="flashcard-face flashcard-front">
              <span className="card-pill">{currentCard.category || "Concept"}</span>
              <div className="card-text">{currentCard.front}</div>
              <span className="card-hint">
                Click or press <kbd>Space</kbd> to flip
              </span>
            </div>
            <div className="flashcard-face flashcard-back">
              <span className="card-pill answer">Answer</span>
              <div className="card-text">{currentCard.back}</div>
              <span className="card-hint">Rate your recall below</span>
            </div>
          </div>
        </div>

        <div className="study-footer">
          <button className="secondary-btn" onClick={() => stepCard(-1)}>
            ← Prev
          </button>

          <div className="srs-buttons">
            <button
              className="srs-btn again"
              onClick={() => rateCard("again")}
              title="Shortcut: 1"
            >
              <span>🔁 Again</span>
              <small>Review soon</small>
            </button>
            <button
              className="srs-btn good"
              onClick={() => rateCard("good")}
              title="Shortcut: 2"
            >
              <span>👍 Good</span>
              <small>Got it</small>
            </button>
            <button
              className="srs-btn easy"
              onClick={() => rateCard("easy")}
              title="Shortcut: 3"
            >
              <span>⚡ Easy</span>
              <small>Mastered</small>
            </button>
          </div>

          <button className="secondary-btn" onClick={() => stepCard(1)}>
            Next →
          </button>
        </div>
      </div>

      {showCompleteModal && (
        <div
          className="modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="deckCompleteTitle"
        >
          <div className="modal-backdrop" onClick={() => setShowCompleteModal(false)} />
          <div className="modal-content card reminder-popup-card">
            <div className="reminder-popup-icon">🎉</div>
            <h2 id="deckCompleteTitle">Flashcards Complete!</h2>
            <p>
              You&apos;ve reviewed all {queue.length} cards in &quot;{deck.title}&quot;. Ready
              for the Quiz session?
            </p>
            <div className="results-actions">
              <button
                type="button"
                className="secondary-btn"
                onClick={() => {
                  setShowCompleteModal(false);
                  setIndex(0);
                  setFlipped(false);
                }}
              >
                🔄 Review Again
              </button>
              <button
                type="button"
                className="primary-btn"
                onClick={() => {
                  setShowCompleteModal(false);
                  onGoQuiz();
                }}
              >
                🎯 Start Quiz Session
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
