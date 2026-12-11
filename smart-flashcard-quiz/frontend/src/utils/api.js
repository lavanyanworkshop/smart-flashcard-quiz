const API_BASE = "/api";

export async function fetchDecksFromServer() {
  const res = await fetch(`${API_BASE}/items`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const rows = await res.json();
  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    topic: row.topic || "General",
    cards: Array.isArray(row.cards) ? row.cards : [],
    savedAt: row.created_at
  }));
}

export async function saveDeckToServer(deck) {
  const res = await fetch(`${API_BASE}/items`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      title: deck.title || "Untitled Deck",
      topic: deck.topic || "General",
      cards: deck.cards || []
    })
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const created = await res.json();
  return {
    id: created.id,
    title: created.title,
    topic: created.topic || "General",
    cards: Array.isArray(created.cards) ? created.cards : [],
    savedAt: created.created_at
  };
}

export async function deleteDeckFromServer(id) {
  const res = await fetch(`${API_BASE}/items/${id}`, {
    method: "DELETE"
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export async function registerUser({ name, email, password }) {
  const res = await fetch(`${API_BASE}/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, email, password })
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
  return data;
}

export async function loginUser({ email, password }) {
  const res = await fetch(`${API_BASE}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password })
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
  return data;
}
