import React, { useEffect, useRef, useState } from "react";
import CloudsBackground from "./components/CloudsBackground";
import Topbar from "./components/Topbar";
import CreateView from "./components/CreateView";
import FlashcardsView from "./components/FlashcardsView";
import QuizView from "./components/QuizView";
import {
  AddCardModal,
  AiSettingsModal,
  DecksModal,
  ReminderModal,
  ReminderPopupModal,
  RewardsModal
} from "./components/Modals";
import {
  fetchDecksFromServer,
  saveDeckToServer,
  deleteDeckFromServer
} from "./utils/api";
import { generateQuizFromCards } from "./utils/parser";
import {
  DAILY_REWARD_SCHEDULE,
  STORAGE_KEYS,
  getTodayKey,
  getYesterdayKey,
  loadReminder,
  loadRewards,
  loadSavedDecks,
  saveDecksList,
  saveReminder,
  saveRewards
} from "./utils/storage";

export default function App() {
  const [activeView, setActiveView] = useState("create");
  const [theme, setTheme] = useState(
    () => localStorage.getItem(STORAGE_KEYS.THEME) || "light"
  );
  const [deck, setDeck] = useState({
    id: null,
    title: "Untitled Study Deck",
    cards: [],
    quiz: []
  });
  const [savedDecks, setSavedDecks] = useState(() => loadSavedDecks());
  const [user, setUser] = useState(() => {
    try {
      const raw = localStorage.getItem("acadify_user_v1");
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    fetchDecksFromServer()
      .then((serverDecks) => {
        setSavedDecks(serverDecks);
        saveDecksList(serverDecks);
      })
      .catch(() => {
        // Backend offline; keep localStorage decks
      });
  }, []);
  const [rewards, setRewards] = useState(() => loadRewards());
  const [reminder, setReminder] = useState(() => loadReminder());
  const [activeModal, setActiveModal] = useState(null); // "decks" | "addCard" | "settings" | "rewards" | "reminder" | null
  const [reminderPopupMsg, setReminderPopupMsg] = useState(null);
  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem(STORAGE_KEYS.THEME, theme);
  }, [theme]);

  const showToast = (msg) => {
    setToast(msg);
    clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 2400);
  };

  const awardCoins = (amount, reason) => {
    setRewards((prev) => {
      const next = { ...prev, coins: prev.coins + amount };
      saveRewards(next);
      return next;
    });
    showToast(`+${amount} 🪙 ${reason}`);
  };

  const claimDailyReward = () => {
    const today = getTodayKey();
    const yesterday = getYesterdayKey();
    if (rewards.lastClaimDate === today) return;

    const nextStreak = rewards.lastClaimDate === yesterday ? rewards.streak + 1 : 1;
    const rewardIdx = (nextStreak - 1) % 7;
    const amount = DAILY_REWARD_SCHEDULE[rewardIdx];

    const next = {
      coins: rewards.coins + amount,
      streak: nextStreak,
      lastClaimDate: today
    };
    setRewards(next);
    saveRewards(next);
    showToast(`+${amount} 🪙 Daily Streak Bonus (Day ${nextStreak})!`);
  };

  const triggerReminderPopup = (message) => {
    setReminderPopupMsg(message);
    if ("Notification" in window && Notification.permission === "granted") {
      try {
        new Notification("Acadify AI — Study Reminder", {
          body: message,
          tag: "acadify-study-reminder"
        });
      } catch {
        // In-app popup is shown
      }
    }
  };

  useEffect(() => {
    const id = setInterval(() => {
      const r = loadReminder();
      if (!r.enabled) return;
      const now = new Date();
      const hhmm = `${String(now.getHours()).padStart(2, "0")}:${String(
        now.getMinutes()
      ).padStart(2, "0")}`;
      const today = getTodayKey();
      if (hhmm === r.time && r.lastFiredDate !== today) {
        const updated = { ...r, lastFiredDate: today };
        saveReminder(updated);
        setReminder(updated);
        triggerReminderPopup(r.message);
      }
    }, 20000);
    return () => clearInterval(id);
  }, []);

  const handleSaveReminder = async ({ enabled, time, message }) => {
    if (enabled && "Notification" in window && Notification.permission === "default") {
      try {
        await Notification.requestPermission();
      } catch {
        // Ignore
      }
    }
    const updated = { ...reminder, enabled, time, message };
    saveReminder(updated);
    setReminder(updated);
    showToast(enabled ? `⏰ Reminder set for ${time}` : "⏰ Reminder paused");
  };

  const handleDeleteCard = (idx) => {
    setDeck((prev) => {
      const nextCards = prev.cards.filter((_, i) => i !== idx);
      return {
        ...prev,
        cards: nextCards,
        quiz: generateQuizFromCards(nextCards)
      };
    });
  };

  const handleAddCard = (front, back) => {
    setDeck((prev) => {
      const nextCards = [
        ...prev.cards,
        {
          id: "card_" + Date.now(),
          front,
          back,
          category: "Custom",
          mastery: "new"
        }
      ];
      return {
        ...prev,
        cards: nextCards,
        quiz: generateQuizFromCards(nextCards)
      };
    });
  };

  const handleUpdateMastery = (cardId, mastery) => {
    setDeck((prev) => ({
      ...prev,
      cards: prev.cards.map((c) => (c.id === cardId ? { ...c, mastery } : c))
    }));
  };

  const handleResetMastery = () => {
    setDeck((prev) => ({
      ...prev,
      cards: prev.cards.map((c) => ({ ...c, mastery: "new" }))
    }));
  };

  const handleSaveDeck = async () => {
    if (!deck.cards.length) return;
    try {
      const created = await saveDeckToServer(deck);
      const nextList = [created, ...savedDecks.filter((d) => d.id !== created.id)];
      setSavedDecks(nextList);
      saveDecksList(nextList);
      setDeck((prev) => ({ ...prev, id: created.id }));
      showToast(`💾 Saved "${created.title}" to database!`);
    } catch {
      const snapshot = {
        ...JSON.parse(JSON.stringify(deck)),
        id: deck.id || "deck_" + Date.now(),
        savedAt: new Date().toISOString()
      };
      const nextList = [snapshot, ...savedDecks.filter((d) => d.id !== snapshot.id)];
      setSavedDecks(nextList);
      saveDecksList(nextList);
      showToast(`💾 Saved "${snapshot.title}" locally!`);
    }
  };

  const handleExportDeck = () => {
    if (!deck.cards.length) {
      showToast("Generate or add cards before exporting.");
      return;
    }
    const blob = new Blob([JSON.stringify(deck, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${(deck.title || "deck").toLowerCase().replace(/\s+/g, "-")}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <CloudsBackground />
      <div className="app-shell">
        <Topbar
          activeView={activeView}
          onSwitchView={setActiveView}
          cardCount={deck.cards.length}
          quizCount={deck.quiz.length}
          rewards={rewards}
          theme={theme}
          onToggleTheme={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
          onOpenRewards={() => setActiveModal("rewards")}
          onOpenDecks={() => setActiveModal("decks")}
          onOpenSettings={() => setActiveModal("settings")}
        />

        <main className="main-content">
          {activeView === "create" && (
            <CreateView
              deck={deck}
              onDeckGenerated={setDeck}
              onDeleteCard={handleDeleteCard}
              onSaveDeck={handleSaveDeck}
              onExportDeck={handleExportDeck}
              onOpenAddCard={() => setActiveModal("addCard")}
              onOpenRewards={() => setActiveModal("rewards")}
              onOpenReminder={() => setActiveModal("reminder")}
              onSwitchView={setActiveView}
              onAwardCoins={awardCoins}
              onShowToast={showToast}
            />
          )}

          {activeView === "flashcards" && (
            <FlashcardsView
              deck={deck}
              onGoCreate={() => setActiveView("create")}
              onGoQuiz={() => setActiveView("quiz")}
              onUpdateMastery={handleUpdateMastery}
              onResetMastery={handleResetMastery}
              onAwardCoins={awardCoins}
              modalOpen={Boolean(activeModal || reminderPopupMsg)}
            />
          )}

          {activeView === "quiz" && (
            <QuizView
              deck={deck}
              onGoCreate={() => setActiveView("create")}
              onGoFlashcards={() => setActiveView("flashcards")}
              onAwardCoins={awardCoins}
            />
          )}
        </main>
      </div>

      {activeModal === "decks" && (
        <DecksModal
          decks={savedDecks}
          onLoadDeck={(d) => {
            setDeck(JSON.parse(JSON.stringify(d)));
            setActiveModal(null);
          }}
          onDeleteDeck={async (idx) => {
            const target = savedDecks[idx];
            if (target && typeof target.id === "number") {
              try {
                await deleteDeckFromServer(target.id);
              } catch {
                // Ignore if offline
              }
            }
            const next = savedDecks.filter((_, i) => i !== idx);
            setSavedDecks(next);
            saveDecksList(next);
          }}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === "addCard" && (
        <AddCardModal onAddCard={handleAddCard} onClose={() => setActiveModal(null)} />
      )}

      {activeModal === "settings" && (
        <AiSettingsModal
          user={user}
          onLogin={(profile) => {
            setUser(profile);
            localStorage.setItem("acadify_user_v1", JSON.stringify(profile));
            showToast(`👋 Welcome, ${profile.name}!`);
          }}
          onLogout={() => {
            setUser(null);
            localStorage.removeItem("acadify_user_v1");
            showToast("Signed out.");
          }}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === "rewards" && (
        <RewardsModal
          rewards={rewards}
          onClaimDaily={claimDailyReward}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === "reminder" && (
        <ReminderModal
          reminder={reminder}
          onSave={handleSaveReminder}
          onTestPopup={async (msg) => {
            if ("Notification" in window && Notification.permission === "default") {
              try {
                await Notification.requestPermission();
              } catch {
                // Ignore
              }
            }
            setActiveModal(null);
            triggerReminderPopup(msg);
          }}
          onShowToast={showToast}
          onClose={() => setActiveModal(null)}
        />
      )}

      {reminderPopupMsg && (
        <ReminderPopupModal
          message={reminderPopupMsg}
          onSnooze={() => {
            const msg = reminderPopupMsg;
            setReminderPopupMsg(null);
            showToast("⏱ Snoozed for 10 minutes");
            setTimeout(() => triggerReminderPopup(msg), 10 * 60 * 1000);
          }}
          onStart={() => {
            setReminderPopupMsg(null);
            setActiveView(deck.cards.length > 0 ? "flashcards" : "create");
          }}
          onClose={() => setReminderPopupMsg(null)}
        />
      )}

      {toast && (
        <div className="coin-toast" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </>
  );
}
