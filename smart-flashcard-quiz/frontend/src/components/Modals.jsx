import React, { useState } from "react";
import { loginUser, registerUser } from "../utils/api";
import {
  DAILY_REWARD_SCHEDULE,
  STORAGE_KEYS,
  downloadCalendarReminder,
  getTodayKey
} from "../utils/storage";

export function DecksModal({ decks, onLoadDeck, onDeleteDeck, onClose }) {
  return (
    <div className="modal" role="dialog" aria-modal="true" aria-labelledby="decksModalTitle">
      <div className="modal-backdrop" onClick={onClose} />
      <div className="modal-content card">
        <div className="modal-header">
          <h2 id="decksModalTitle">📚 Saved Decks</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>
        <ul className="saved-decks-list">
          {!decks.length ? (
            <li className="muted-label">
              No saved decks yet. Generate a deck and click &quot;💾 Save Deck&quot;.
            </li>
          ) : (
            decks.map((d, idx) => (
              <li key={d.id || idx} className="saved-deck-item">
                <div>
                  <strong>{d.title}</strong>
                  <div className="muted-label">{d.cards.length} cards</div>
                </div>
                <div className="saved-deck-actions">
                  <button className="secondary-btn sm" onClick={() => onLoadDeck(d)}>
                    Load
                  </button>
                  <button className="delete-card-btn" onClick={() => onDeleteDeck(idx)}>
                    🗑
                  </button>
                </div>
              </li>
            ))
          )}
        </ul>
      </div>
    </div>
  );
}

export function AddCardModal({ onAddCard, onClose }) {
  const [front, setFront] = useState("");
  const [back, setBack] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!front.trim() || !back.trim()) return;
    onAddCard(front.trim(), back.trim());
    onClose();
  };

  return (
    <div className="modal" role="dialog" aria-modal="true" aria-labelledby="addCardModalTitle">
      <div className="modal-backdrop" onClick={onClose} />
      <div className="modal-content card">
        <div className="modal-header">
          <h2 id="addCardModalTitle">+ Add Flashcard</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>
        <form className="modal-form" onSubmit={handleSubmit}>
          <label className="select-group vertical">
            <span>Front (Question / Term)</span>
            <textarea
              rows={3}
              required
              placeholder="e.g., What is ATP?"
              value={front}
              onChange={(e) => setFront(e.target.value)}
            />
          </label>
          <label className="select-group vertical">
            <span>Back (Answer / Definition)</span>
            <textarea
              rows={3}
              required
              placeholder="e.g., Adenosine triphosphate, the primary energy carrier in cells."
              value={back}
              onChange={(e) => setBack(e.target.value)}
            />
          </label>
          <div className="modal-actions">
            <button type="button" className="secondary-btn" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="primary-btn">
              Add Card
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function AiSettingsModal({ user, onLogin, onLogout, onClose }) {
  const [apiKey, setApiKey] = useState(
    () => localStorage.getItem(STORAGE_KEYS.API_KEY) || ""
  );
  const [authMode, setAuthMode] = useState("login"); // "login" | "register"
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthError("");
    setAuthLoading(true);
    try {
      const profile =
        authMode === "register"
          ? await registerUser({ name, email, password })
          : await loginUser({ email, password });
      onLogin(profile);
      setName("");
      setEmail("");
      setPassword("");
    } catch (err) {
      setAuthError(err.message || "Authentication failed");
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSave = (e) => {
    e.preventDefault();
    if (apiKey.trim()) localStorage.setItem(STORAGE_KEYS.API_KEY, apiKey.trim());
    else localStorage.removeItem(STORAGE_KEYS.API_KEY);
    onClose();
  };

  return (
    <div className="modal" role="dialog" aria-modal="true" aria-labelledby="aiModalTitle">
      <div className="modal-backdrop" onClick={onClose} />
      <div className="modal-content card">
        <div className="modal-header">
          <h2 id="aiModalTitle">⚙️ Settings &amp; Profile</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>

        <div className="profile-section" style={{ marginBottom: "1.25rem", paddingBottom: "1.25rem", borderBottom: "1px solid var(--border, rgba(0,0,0,0.1))" }}>
          <h3 style={{ margin: "0 0 0.75rem", fontSize: "1rem" }}>👤 Profile</h3>
          {user ? (
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "1rem", flexWrap: "wrap" }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: "1rem" }}>{user.name}</div>
                <div className="muted-label" style={{ margin: 0 }}>{user.email}</div>
              </div>
              <button type="button" className="secondary-btn" onClick={onLogout}>
                Sign Out
              </button>
            </div>
          ) : (
            <form className="modal-form" onSubmit={handleAuthSubmit}>
              <div style={{ display: "flex", gap: "0.5rem", marginBottom: "0.5rem" }}>
                <button
                  type="button"
                  className={authMode === "login" ? "primary-btn" : "secondary-btn"}
                  style={{ flex: 1, padding: "0.45rem 0.75rem" }}
                  onClick={() => { setAuthMode("login"); setAuthError(""); }}
                >
                  Log In
                </button>
                <button
                  type="button"
                  className={authMode === "register" ? "primary-btn" : "secondary-btn"}
                  style={{ flex: 1, padding: "0.45rem 0.75rem" }}
                  onClick={() => { setAuthMode("register"); setAuthError(""); }}
                >
                  Sign Up
                </button>
              </div>
              {authMode === "register" && (
                <label className="select-group vertical">
                  <span>Display Name</span>
                  <input
                    type="text"
                    placeholder="Alex Rivera"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </label>
              )}
              <label className="select-group vertical">
                <span>Email</span>
                <input
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </label>
              <label className="select-group vertical">
                <span>Password</span>
                <input
                  type="password"
                  placeholder="••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={4}
                />
              </label>
              {authError && (
                <div style={{ color: "#ef4444", fontSize: "0.85rem", fontWeight: 600 }}>
                  {authError}
                </div>
              )}
              <button type="submit" className="primary-btn" disabled={authLoading}>
                {authLoading ? "Please wait..." : authMode === "register" ? "Create Profile" : "Log In"}
              </button>
            </form>
          )}
        </div>

        <h3 style={{ margin: "0 0 0.5rem", fontSize: "1rem" }}>🤖 Optional Gemini AI Settings</h3>
        <p className="muted-label">
          Smart Local Mode works 100% offline without any API key. If you&apos;d like
          LLM-powered generation, you can optionally enter a Google Gemini API key (stored
          only in your browser&apos;s localStorage).
        </p>
        <form className="modal-form" onSubmit={handleSave}>
          <label className="select-group vertical">
            <span>Gemini API Key</span>
            <input
              type="password"
              placeholder="AIza..."
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
            />
          </label>
          <div className="modal-actions">
            <button
              type="button"
              className="secondary-btn"
              onClick={() => {
                localStorage.removeItem(STORAGE_KEYS.API_KEY);
                setApiKey("");
              }}
            >
              Clear Key
            </button>
            <button type="submit" className="primary-btn">
              Save Key
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function RewardsModal({ rewards, onClaimDaily, onClose }) {
  const today = getTodayKey();
  const claimedToday = rewards.lastClaimDate === today;
  const completedInCycle =
    rewards.streak % 7 === 0 && rewards.streak > 0 && claimedToday
      ? 7
      : rewards.streak % 7;
  const nextIdx = claimedToday ? Math.max(0, completedInCycle - 1) : completedInCycle;
  const nextReward = DAILY_REWARD_SCHEDULE[nextIdx % 7];

  return (
    <div className="modal" role="dialog" aria-modal="true" aria-labelledby="rewardsModalTitle">
      <div className="modal-backdrop" onClick={onClose} />
      <div className="modal-content card rewards-modal-content">
        <div className="modal-header">
          <h2 id="rewardsModalTitle">🔥 Daily Streak &amp; Coins</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>

        <div className="rewards-summary">
          <div className="reward-stat-box">
            <span className="reward-stat-icon">🔥</span>
            <strong>
              {rewards.streak} {rewards.streak === 1 ? "Day" : "Days"}
            </strong>
            <small>Current Streak</small>
          </div>
          <div className="reward-stat-box">
            <span className="reward-stat-icon">🪙</span>
            <strong>{rewards.coins}</strong>
            <small>Total Coins</small>
          </div>
        </div>

        <div className="streak-calendar-label">7-Day Streak Bonus</div>
        <div className="streak-calendar">
          {DAILY_REWARD_SCHEDULE.map((amount, idx) => {
            let cls = "streak-day";
            if (idx < completedInCycle) cls += " claimed";
            else if (idx === completedInCycle && !claimedToday) cls += " next";
            return (
              <div key={idx} className={cls}>
                <strong>Day {idx + 1}</strong>
                <span>+{amount}🪙</span>
              </div>
            );
          })}
        </div>

        <button
          className="primary-btn full"
          disabled={claimedToday}
          onClick={onClaimDaily}
        >
          {claimedToday ? "✅ Claimed Today" : `🎁 Claim +${nextReward} Coins`}
        </button>
        <p className="muted-label claim-status-text">
          {claimedToday
            ? "Come back tomorrow to keep your streak growing!"
            : "Claim your daily check-in bonus now!"}
        </p>

        <div className="earn-more-box">
          <strong>How to earn more coins:</strong>
          <ul>
            <li>
              <span>🎁 Daily Check-in</span>
              <span>+20 to +100 🪙</span>
            </li>
            <li>
              <span>🗂️ Rate Flashcard (Good/Easy)</span>
              <span>+2 🪙</span>
            </li>
            <li>
              <span>🎯 Correct Quiz Answer</span>
              <span>+5 🪙</span>
            </li>
            <li>
              <span>🏆 Finish a Quiz</span>
              <span>+15 🪙</span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}

export function ReminderModal({
  reminder,
  onSave,
  onTestPopup,
  onShowToast,
  onClose
}) {
  const [enabled, setEnabled] = useState(reminder.enabled);
  const [time, setTime] = useState(reminder.time);
  const [message, setMessage] = useState(reminder.message);

  const notifState =
    typeof window !== "undefined" && "Notification" in window
      ? Notification.permission
      : "unsupported";

  const statusText = !reminder.enabled
    ? "Reminder is currently off. Toggle Active & Save, or add to Phone Calendar (.ics)."
    : notifState === "granted"
    ? `Active daily at ${reminder.time} (Phone/Browser notifications enabled).`
    : `Active daily at ${reminder.time} (In-app pop-up enabled; allow notifications for lock-screen alerts).`;

  return (
    <div className="modal" role="dialog" aria-modal="true" aria-labelledby="reminderModalTitle">
      <div className="modal-backdrop" onClick={onClose} />
      <div className="modal-content card">
        <div className="modal-header">
          <h2 id="reminderModalTitle">⏰ Phone &amp; Screen Study Reminder</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>

        <div className="reminder-section standalone">
          <div className="reminder-header">
            <strong>Daily Study Alert</strong>
            <label className="toggle-switch">
              <input
                type="checkbox"
                checked={enabled}
                onChange={(e) => setEnabled(e.target.checked)}
              />
              <span>Active</span>
            </label>
          </div>
          <div className="reminder-form-row">
            <label className="select-group vertical">
              <span>Reminder Time</span>
              <input
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
              />
            </label>
            <label className="select-group vertical">
              <span>Pop-up Message</span>
              <input
                type="text"
                maxLength={100}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
              />
            </label>
          </div>
          <div className="reminder-actions">
            <button
              type="button"
              className="primary-btn sm"
              onClick={() =>
                onSave({
                  enabled,
                  time: time || "19:00",
                  message: message.trim() || "Time to study! Are you ready for the game?"
                })
              }
            >
              💾 Save Reminder
            </button>
            <button
              type="button"
              className="secondary-btn sm"
              onClick={() =>
                onTestPopup(
                  message.trim() || "Time to study! Are you ready for the game?"
                )
              }
            >
              🔔 Test Pop-up
            </button>
            <button
              type="button"
              className="secondary-btn sm"
              onClick={() => {
                downloadCalendarReminder(
                  time || "19:00",
                  message.trim() || "Time to study! Are you ready for the game?"
                );
                onShowToast("📅 Downloaded .ics — open it on your phone to add the alarm!");
              }}
            >
              📅 Phone Calendar (.ics)
            </button>
          </div>
          <p className="muted-label reminder-status-text">{statusText}</p>
        </div>
      </div>
    </div>
  );
}

export function ReminderPopupModal({ message, onSnooze, onStart, onClose }) {
  return (
    <div
      className="modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reminderPopupTitle"
    >
      <div className="modal-backdrop" onClick={onClose} />
      <div className="modal-content card reminder-popup-card">
        <div className="reminder-popup-icon">⏰</div>
        <h2 id="reminderPopupTitle">Study Reminder!</h2>
        <p>{message}</p>
        <div className="results-actions">
          <button type="button" className="secondary-btn" onClick={onSnooze}>
            ⏱ Snooze 10m
          </button>
          <button type="button" className="primary-btn" onClick={onStart}>
            🎮 Let&apos;s Play!
          </button>
        </div>
      </div>
    </div>
  );
}
