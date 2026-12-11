import React from "react";

export default function Topbar({
  activeView,
  onSwitchView,
  cardCount,
  quizCount,
  rewards,
  theme,
  onToggleTheme,
  onOpenRewards,
  onOpenDecks,
  onOpenSettings
}) {
  return (
    <header className="topbar">
      <div className="brand">
        <div className="brand-icon" aria-hidden="true">
          🎓
        </div>
        <div>
          <span className="brand-name">Acadify AI</span>
          <span className="brand-tag">Smart Flashcards &amp; Quizzes</span>
        </div>
      </div>

      <nav className="nav-tabs" role="tablist" aria-label="App Views">
        <button
          className={`nav-tab ${activeView === "create" ? "active" : ""}`}
          onClick={() => onSwitchView("create")}
          role="tab"
          aria-selected={activeView === "create"}
        >
          <span>✨</span> Create
        </button>
        <button
          className={`nav-tab ${activeView === "flashcards" ? "active" : ""}`}
          onClick={() => onSwitchView("flashcards")}
          role="tab"
          aria-selected={activeView === "flashcards"}
        >
          <span>🗂️</span> Flashcards <span className="badge">{cardCount}</span>
        </button>
        <button
          className={`nav-tab ${activeView === "quiz" ? "active" : ""}`}
          onClick={() => onSwitchView("quiz")}
          role="tab"
          aria-selected={activeView === "quiz"}
        >
          <span>🎯</span> Quiz <span className="badge">{quizCount}</span>
        </button>
      </nav>

      <div className="topbar-actions">
        <button
          className="reward-pill streak"
          onClick={onOpenRewards}
          title="Daily Streak & Rewards"
          aria-label="Daily Streak"
        >
          🔥 <span>{rewards.streak}d</span>
        </button>
        <button
          className="reward-pill coins"
          onClick={onOpenRewards}
          title="Coins & Daily Rewards"
          aria-label="Coins"
        >
          🪙 <span>{rewards.coins}</span>
        </button>
        <button
          className="icon-btn"
          onClick={onOpenDecks}
          title="Saved Decks"
          aria-label="Saved Decks"
        >
          📚 <span className="hide-sm">Decks</span>
        </button>
        <button
          className="icon-btn"
          onClick={onOpenSettings}
          title="AI Settings (Optional)"
          aria-label="AI Settings"
        >
          ⚙️
        </button>
        <button
          className="icon-btn"
          onClick={onToggleTheme}
          title="Toggle Dark/Light Mode"
          aria-label="Toggle theme"
        >
          {theme === "dark" ? "☀️" : "🌙"}
        </button>
      </div>
    </header>
  );
}
