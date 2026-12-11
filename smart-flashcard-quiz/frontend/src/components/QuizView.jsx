import React, { useEffect, useState } from "react";
import { shuffleArray } from "../utils/parser";

export default function QuizView({ deck, onGoCreate, onGoFlashcards, onAwardCoins }) {
  const [phase, setPhase] = useState("setup"); // "setup" | "active" | "results"
  const [lengthVal, setLengthVal] = useState("10");
  const [typeVal, setTypeVal] = useState("mixed");

  const [questions, setQuestions] = useState([]);
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [missed, setMissed] = useState([]);
  const [selectedOpt, setSelectedOpt] = useState(null);

  useEffect(() => {
    setPhase("setup");
    setSelectedOpt(null);
  }, [deck.id, deck.quiz.length]);

  if (!deck.quiz.length) {
    return (
      <section className="view active">
        <div className="card empty-view-card">
          <div className="empty-icon">🎯</div>
          <h2>No quiz available yet</h2>
          <p>Generate flashcards from your notes to automatically build an interactive quiz.</p>
          <button className="primary-btn" onClick={onGoCreate}>
            Go to Create
          </button>
        </div>
      </section>
    );
  }

  const startQuiz = () => {
    let pool = deck.quiz.slice();
    if (typeVal === "mcq") pool = pool.filter((q) => q.type === "mcq");
    else if (typeVal === "tf") pool = pool.filter((q) => q.type === "tf");
    if (!pool.length) pool = deck.quiz.slice();

    pool = shuffleArray(pool);
    if (lengthVal !== "all") {
      pool = pool.slice(0, parseInt(lengthVal, 10));
    }

    setQuestions(pool);
    setIndex(0);
    setScore(0);
    setStreak(0);
    setBestStreak(0);
    setMissed([]);
    setSelectedOpt(null);
    setPhase("active");
  };

  const handleAnswer = (opt) => {
    if (selectedOpt !== null) return;
    const q = questions[index];
    setSelectedOpt(opt);

    if (opt === q.correctAnswer) {
      setScore((s) => s + 1);
      setStreak((st) => {
        const nextSt = st + 1;
        setBestStreak((b) => Math.max(b, nextSt));
        return nextSt;
      });
      onAwardCoins(5, "Correct answer");
    } else {
      setStreak(0);
      setMissed((prev) => [
        ...prev,
        {
          question: q.question,
          yourAnswer: opt,
          correctAnswer: q.correctAnswer,
          explanation: q.explanation
        }
      ]);
    }
  };

  const nextQuestion = () => {
    if (index < questions.length - 1) {
      setIndex((i) => i + 1);
      setSelectedOpt(null);
    } else {
      onAwardCoins(15, "Quiz completed");
      setPhase("results");
    }
  };

  const currentQ = questions[index];
  const pct = questions.length ? ((index + 1) / questions.length) * 100 : 0;
  const finalPct = questions.length ? Math.round((score / questions.length) * 100) : 0;

  return (
    <section className="view active">
      <div className="quiz-workspace">
        {phase === "setup" && (
          <div className="card quiz-card">
            <h2>Configure Your Quiz</h2>
            <p className="muted-label">
              Questions are automatically generated from your notes and flashcards.
            </p>

            <div className="quiz-setup-grid">
              <label className="select-group vertical">
                <span>Number of Questions</span>
                <select value={lengthVal} onChange={(e) => setLengthVal(e.target.value)}>
                  <option value="5">5 Questions</option>
                  <option value="10">10 Questions</option>
                  <option value="15">15 Questions</option>
                  <option value="all">All Available</option>
                </select>
              </label>

              <label className="select-group vertical">
                <span>Question Format</span>
                <select value={typeVal} onChange={(e) => setTypeVal(e.target.value)}>
                  <option value="mixed">Mixed (Multiple Choice &amp; True/False)</option>
                  <option value="mcq">Multiple Choice Only</option>
                  <option value="tf">True / False Only</option>
                </select>
              </label>
            </div>

            <button className="primary-btn" onClick={startQuiz}>
              Start Quiz 🚀
            </button>
          </div>
        )}

        {phase === "active" && currentQ && (
          <div className="card quiz-card">
            <div className="quiz-topbar">
              <span className="muted-label">
                Question {index + 1} of {questions.length}
              </span>
              <div className="quiz-score-pills">
                <span className="streak-pill">🔥 Streak: {streak}</span>
                <span className="score-pill">Score: {score}</span>
              </div>
            </div>

            <div className="progress-track">
              <div className="progress-fill" style={{ width: `${pct}%` }} />
            </div>

            <div className="quiz-question-box">
              <span className="card-pill">
                {currentQ.type === "tf" ? "True / False" : "Multiple Choice"}
              </span>
              <h3>{currentQ.question}</h3>
            </div>

            <div className="quiz-options">
              {currentQ.options.map((opt) => {
                let cls = "quiz-option-btn";
                if (selectedOpt !== null) {
                  if (opt === currentQ.correctAnswer) cls += " correct";
                  else if (opt === selectedOpt) cls += " wrong";
                }
                return (
                  <button
                    key={opt}
                    className={cls}
                    disabled={selectedOpt !== null}
                    onClick={() => handleAnswer(opt)}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>

            {selectedOpt !== null && (
              <div className="quiz-feedback">
                <p>
                  {selectedOpt === currentQ.correctAnswer
                    ? `✅ Correct! ${currentQ.explanation} (+5 🪙)`
                    : `❌ Not quite. Correct answer: ${currentQ.correctAnswer} — Explanation: ${currentQ.explanation}`}
                </p>
                <button className="primary-btn" onClick={nextQuestion}>
                  {index < questions.length - 1 ? "Next Question →" : "See Results →"}
                </button>
              </div>
            )}
          </div>
        )}

        {phase === "results" && (
          <div className="card quiz-card">
            <div className="results-header">
              <div className="results-trophy">
                {finalPct >= 80 ? "🏆" : finalPct >= 50 ? "👏" : "📚"}
              </div>
              <h2>
                {finalPct >= 80
                  ? "Outstanding Work!"
                  : finalPct >= 50
                  ? "Solid Effort!"
                  : "Keep Practicing!"}
              </h2>
              <p className="muted-label">
                You completed &quot;{deck.title}&quot; (+15 🪙 completion bonus!)
              </p>
            </div>

            <div className="results-stats">
              <div className="stat-chip">
                <strong>{finalPct}%</strong>
                <span>Accuracy</span>
              </div>
              <div className="stat-chip">
                <strong>
                  {score}/{questions.length}
                </strong>
                <span>Correct</span>
              </div>
              <div className="stat-chip">
                <strong>{bestStreak}</strong>
                <span>Best Streak</span>
              </div>
            </div>

            {missed.length > 0 && (
              <div className="missed-review">
                <h3>Review Missed Questions</h3>
                <ul className="missed-list">
                  {missed.map((m, idx) => (
                    <li key={idx}>
                      <strong>{m.question}</strong>
                      <br />
                      Your answer: {m.yourAnswer} &bull; Correct:{" "}
                      <strong>{m.correctAnswer}</strong>
                      <br />
                      <span className="muted-label">
                        Explanation: {m.explanation || m.correctAnswer}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="results-actions">
              <button className="primary-btn" onClick={() => setPhase("setup")}>
                🔄 Retake Quiz
              </button>
              <button className="secondary-btn" onClick={onGoFlashcards}>
                🗂️ Study Flashcards
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
