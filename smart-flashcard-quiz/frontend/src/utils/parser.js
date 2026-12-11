/**
 * src/utils/parser.js
 * Client-side PDF/Document text extraction + Smart Local & Optional Gemini AI
 * flashcard & quiz generator.
 */

if (typeof window !== "undefined" && window.pdfjsLib) {
  window.pdfjsLib.GlobalWorkerOptions.workerSrc =
    "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
}

export const SAMPLE_NOTES = {
  biology: {
    title: "Cell Biology & Energy",
    text: `# Cell Structure & Function
Mitochondria: The powerhouse of the cell that generates most of the cell's supply of ATP through cellular respiration.
Chloroplast: An organelle found in plant cells and algae that conducts photosynthesis using chlorophyll.
Ribosome: A molecular machine that synthesizes proteins by translating messenger RNA (mRNA).
Nucleus: The membrane-bound organelle that contains the cell's genetic material (DNA) and coordinates growth and reproduction.
Cell Membrane: A semipermeable lipid bilayer that surrounds the cell and regulates the transport of materials entering and exiting.

# Cellular Processes
Photosynthesis: The process by which green plants convert sunlight, water, and carbon dioxide into glucose and oxygen.
Osmosis: The passive movement of water molecules across a semipermeable membrane from a region of lower solute concentration to higher solute concentration.
Mitosis: A type of cell division that results in two genetically identical daughter cells from a single parent cell.
ATP (Adenosine Triphosphate): The primary energy-carrying molecule used by cells to power metabolic reactions.
Homeostasis: The ability of an organism or cell to maintain a stable internal environment despite external changes.`
  },
  javascript: {
    title: "Modern JavaScript Essentials",
    text: `# Core Concepts
Closure: A function bundled together with references to its surrounding lexical state, allowing access to outer scope variables even after the outer function has returned.
Hoisting: JavaScript's default behavior of moving function and variable declarations to the top of their containing scope during compilation.
Event Loop: The runtime mechanism that monitors the call stack and callback queue, enabling non-blocking asynchronous operations.
Promise: An object representing the eventual completion or failure of an asynchronous operation and its resulting value.
DOM (Document Object Model): A programming interface for web documents that represents the page structure as a tree of objects.

# ES6+ Features
Arrow Function: A concise function expression syntax that lexically binds the 'this' value from its enclosing context.
Destructuring: A syntax that unpacks values from arrays or properties from objects into distinct variables.
Spread Operator: The '...' syntax that expands an iterable such as an array or object into individual elements or properties.
Async/Await: Syntactic sugar built on top of Promises that allows asynchronous code to be written in a synchronous-looking style.`
  },
  history: {
    title: "World History Milestones",
    text: `Printing Press: Invented by Johannes Gutenberg around 1440, enabling the mass production of books and rapid spread of knowledge across Europe.
Renaissance: A cultural, artistic, and intellectual rebirth in Europe from the 14th to the 17th century that bridged the Middle Ages and modernity.
Industrial Revolution: The transition to new manufacturing processes using steam power and mechanization in the late 18th and 19th centuries.
Magna Carta: A royal charter of rights agreed to by King John of England in 1215 that established the principle that the king is subject to the law.
Silk Road: An ancient network of trade routes connecting East Asia and the Mediterranean, facilitating commerce and cultural exchange.
Treaty of Westphalia: The 1648 peace agreements that ended the Thirty Years' War and established the concept of state sovereignty.`
  }
};

export const HERO_PREVIEW_CARDS = {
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

export async function extractTextFromFile(file) {
  const ext = file.name.split(".").pop().toLowerCase();

  if (ext === "pdf") {
    const pdfjsLib = window.pdfjsLib;
    if (!pdfjsLib) {
      throw new Error(
        "PDF.js library could not be loaded. Check your internet connection or paste text directly."
      );
    }
    const arrayBuffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    const pages = [];

    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();
      const pageText = content.items.map((item) => item.str).join(" ");
      pages.push(pageText);
    }
    return pages.join("\n\n").replace(/[ \t]{2,}/g, " ").trim();
  }

  if (["txt", "md", "csv"].includes(ext)) {
    return (await file.text()).trim();
  }

  throw new Error(`Unsupported file type ".${ext}". Please upload PDF, TXT, MD, or CSV.`);
}

function cleanText(str) {
  return str.replace(/\s+/g, " ").trim();
}

export function shuffleArray(arr) {
  const copy = arr.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function generateLocalFlashcards(rawText, maxCards = 20) {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const cards = [];
  const seenFronts = new Set();
  let currentCategory = "General";

  function addCard(front, back, category = currentCategory) {
    const f = cleanText(front);
    const b = cleanText(back);
    if (!f || !b || f.length < 2 || b.length < 3) return;
    const key = f.toLowerCase();
    if (seenFronts.has(key)) return;
    seenFronts.add(key);

    cards.push({
      id: "card_" + Math.random().toString(36).slice(2, 10),
      front: f,
      back: b,
      category,
      mastery: "new"
    });
  }

  for (let i = 0; i < lines.length; i++) {
    let line = lines[i];

    const headingMatch = line.match(/^#{1,4}\s+(.+)$/);
    if (headingMatch) {
      currentCategory = cleanText(headingMatch[1]);
      continue;
    }

    line = line.replace(/^(?:[-*•]|\d+[.)])\s+/, "");

    const qMatch = line.match(/^Q(?:uestion)?\s*[:.-]\s*(.+)$/i);
    if (qMatch && i + 1 < lines.length) {
      const aMatch = lines[i + 1].match(/^A(?:nswer)?\s*[:.-]\s*(.+)$/i);
      if (aMatch) {
        addCard(qMatch[1], aMatch[1]);
        i++;
        continue;
      }
    }

    const inlineQ = line.match(/^([^?]{6,140}\?)\s+(.{4,})$/);
    if (inlineQ) {
      addCard(inlineQ[1], inlineQ[2]);
      continue;
    }

    const defMatch = line.match(/^([A-Za-z0-9()/'&\s-]{2,70}?)\s*(?::|—|–|\s-\s)\s*(.{6,})$/);
    if (defMatch) {
      const term = defMatch[1].trim();
      const def = defMatch[2].trim();
      if (!/^https?$/i.test(term)) {
        addCard(`What is ${term}?`, def);
        continue;
      }
    }
  }

  if (cards.length < maxCards) {
    const sentences = rawText
      .replace(/^#{1,4}\s+.*$/gm, "")
      .split(/(?<=[.!?])\s+/)
      .map(cleanText)
      .filter((s) => s.length >= 25 && s.length <= 280);

    for (const sentence of sentences) {
      if (cards.length >= maxCards) break;

      const relMatch = sentence.match(
        /^([A-Z][^,.;:]{2,55}?)\s+(is|are|refers to|means|represents)\s+(.{8,})$/
      );
      if (relMatch) {
        const subject = relMatch[1].trim();
        const verb = relMatch[2].trim();
        const predicate = relMatch[3].replace(/[.!?]+$/, "").trim();
        addCard(`Explain: ${subject}`, `${subject} ${verb} ${predicate}.`, "Concept");
        continue;
      }

      const words = sentence.split(/\s+/);
      const candidates = words.filter((w) =>
        /^[A-Za-z]{6,}$/.test(w.replace(/[.,;!?()]/g, ""))
      );
      if (candidates.length > 0 && cards.length < maxCards) {
        const targetRaw = candidates[Math.floor(candidates.length / 2)];
        const target = targetRaw.replace(/[.,;!?()]/g, "");
        const blanked = sentence.replace(target, "________");
        if (blanked !== sentence) {
          addCard(`Fill in the blank:\n${blanked}`, target, "Cloze");
        }
      }
    }
  }

  return cards.slice(0, maxCards);
}

export function generateQuizFromCards(cards) {
  if (!cards || cards.length === 0) return [];

  const fallbackDistractors = [
    "A process that occurs exclusively in non-living systems",
    "An unrelated structural component with no metabolic role",
    "A deprecated method replaced in modern implementations",
    "None of the above"
  ];

  const allBacks = cards.map((c) => c.back);

  return cards.map((card, idx) => {
    const isTF = cards.length >= 2 && idx % 3 === 2;

    if (isTF) {
      const showTrue = Math.random() >= 0.45;
      let shownAnswer = card.back;
      if (!showTrue) {
        const others = allBacks.filter((b) => b !== card.back);
        shownAnswer = others[Math.floor(Math.random() * others.length)];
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

    const otherBacks = shuffleArray(allBacks.filter((b) => b !== card.back));
    const distractors = otherBacks.slice(0, 3);
    while (distractors.length < 3) {
      const fb = fallbackDistractors[distractors.length];
      if (!distractors.includes(fb) && fb !== card.back) {
        distractors.push(fb);
      } else {
        distractors.push(`Option ${distractors.length + 1}`);
      }
    }

    const options = shuffleArray([card.back, ...distractors]);
    let explanation;
    if (/^Fill in the blank:/i.test(card.front)) {
      explanation = card.front.replace(/^Fill in the blank:\s*/i, "").replace("________", card.back);
    } else {
      explanation = `${card.front} → ${card.back}`;
    }

    return {
      id: "q_" + card.id,
      type: "mcq",
      question: card.front,
      options,
      correctAnswer: card.back,
      explanation
    };
  });
}

export async function generateWithGemini(rawText, maxCards, apiKey) {
  if (!apiKey) {
    throw new Error("Please add your Gemini API key in Settings (⚙️) or switch to Smart Local mode.");
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
    apiKey
  )}`;

  const prompt = `You are a study assistant. Convert the following notes into at most ${maxCards} high-quality flashcards.
Return ONLY valid JSON with this exact shape:
{
  "cards": [
    { "front": "question or term", "back": "concise accurate answer", "category": "short topic tag" }
  ]
}

NOTES:
${rawText.slice(0, 18000)}`;

  const res = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { responseMimeType: "application/json" }
    })
  });

  if (!res.ok) {
    const errBody = await res.text();
    throw new Error(`Gemini API error (${res.status}): ${errBody.slice(0, 140)}`);
  }

  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
  const parsed = JSON.parse(text);
  const rawCards = Array.isArray(parsed.cards) ? parsed.cards : [];

  return rawCards
    .slice(0, maxCards)
    .map((c) => ({
      id: "card_" + Math.random().toString(36).slice(2, 10),
      front: cleanText(c.front || ""),
      back: cleanText(c.back || ""),
      category: cleanText(c.category || "AI Card"),
      mastery: "new"
    }))
    .filter((c) => c.front && c.back);
}
