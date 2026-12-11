/**
 * src/utils/storage.js
 * localStorage persistence for decks, theme, API key, daily rewards, and reminders.
 */

export const STORAGE_KEYS = {
  DECKS: "recallai_saved_decks_v1",
  THEME: "recallai_theme_v1",
  API_KEY: "recallai_gemini_key_v1",
  REWARDS: "recallai_rewards_v1",
  REMINDER: "acadify_reminder_v1"
};

export const DAILY_REWARD_SCHEDULE = [20, 30, 40, 50, 60, 75, 100];

export function getTodayKey() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getYesterdayKey() {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function loadRewards() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEYS.REWARDS) || "{}");
    const rewards = {
      coins: Number(raw.coins) || 0,
      streak: Number(raw.streak) || 0,
      lastClaimDate: raw.lastClaimDate || null
    };
    const today = getTodayKey();
    const yesterday = getYesterdayKey();
    if (rewards.lastClaimDate && rewards.lastClaimDate !== today && rewards.lastClaimDate !== yesterday) {
      rewards.streak = 0;
      saveRewards(rewards);
    }
    return rewards;
  } catch {
    return { coins: 0, streak: 0, lastClaimDate: null };
  }
}

export function saveRewards(data) {
  localStorage.setItem(STORAGE_KEYS.REWARDS, JSON.stringify(data));
}

export function loadSavedDecks() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.DECKS) || "[]");
  } catch {
    return [];
  }
}

export function saveDecksList(decks) {
  localStorage.setItem(STORAGE_KEYS.DECKS, JSON.stringify(decks));
}

export function loadReminder() {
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

export function saveReminder(data) {
  localStorage.setItem(STORAGE_KEYS.REMINDER, JSON.stringify(data));
}

export function downloadCalendarReminder(timeStr, message) {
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
}
