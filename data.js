/* =========================================================
   Acadify AI — Static UI demo data
   Sample notes, hero previews, and prebuilt flashcards.
   ========================================================= */

window.ACADIFY_DATA = {
  samples: {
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
Homeostasis: The ability of an organism or cell to maintain a stable internal environment despite external changes.`,
      cards: [
        {
          id: "bio_1",
          front: "What is the role of the mitochondria?",
          back: "It generates most of the cell's ATP through cellular respiration — the powerhouse of the cell.",
          category: "Cell Structure",
          mastery: "mastered"
        },
        {
          id: "bio_2",
          front: "What does the chloroplast do?",
          back: "Conducts photosynthesis using chlorophyll in plant cells and algae.",
          category: "Cell Structure",
          mastery: "mastered"
        },
        {
          id: "bio_3",
          front: "What is the function of a ribosome?",
          back: "Synthesizes proteins by translating messenger RNA (mRNA).",
          category: "Cell Structure",
          mastery: "learning"
        },
        {
          id: "bio_4",
          front: "What is photosynthesis?",
          back: "The process by which green plants convert sunlight, water, and carbon dioxide into glucose and oxygen.",
          category: "Cellular Processes",
          mastery: "new"
        },
        {
          id: "bio_5",
          front: "What is osmosis?",
          back: "The passive movement of water across a semipermeable membrane from lower to higher solute concentration.",
          category: "Cellular Processes",
          mastery: "new"
        },
        {
          id: "bio_6",
          front: "What is ATP?",
          back: "Adenosine triphosphate — the primary energy-carrying molecule used to power metabolic reactions.",
          category: "Cellular Processes",
          mastery: "learning"
        },
        {
          id: "bio_7",
          front: "What is mitosis?",
          back: "Cell division that produces two genetically identical daughter cells from a single parent cell.",
          category: "Cellular Processes",
          mastery: "new"
        },
        {
          id: "bio_8",
          front: "What is homeostasis?",
          back: "An organism's ability to maintain a stable internal environment despite external changes.",
          category: "Cellular Processes",
          mastery: "new"
        }
      ]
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
Async/Await: Syntactic sugar built on top of Promises that allows asynchronous code to be written in a synchronous-looking style.`,
      cards: [
        {
          id: "js_1",
          front: "What is a closure in JavaScript?",
          back: "A function bundled with its lexical environment, keeping access to outer scope variables after the outer function returns.",
          category: "Core Concepts",
          mastery: "new"
        },
        {
          id: "js_2",
          front: "What is hoisting?",
          back: "Moving function and variable declarations to the top of their containing scope during compilation.",
          category: "Core Concepts",
          mastery: "new"
        },
        {
          id: "js_3",
          front: "What does the event loop do?",
          back: "Monitors the call stack and callback queue to enable non-blocking asynchronous operations.",
          category: "Core Concepts",
          mastery: "new"
        },
        {
          id: "js_4",
          front: "What is a Promise?",
          back: "An object representing the eventual completion or failure of an asynchronous operation and its value.",
          category: "Core Concepts",
          mastery: "new"
        },
        {
          id: "js_5",
          front: "How does destructuring work?",
          back: "It unpacks values from arrays or properties from objects into distinct variables.",
          category: "ES6+ Features",
          mastery: "new"
        },
        {
          id: "js_6",
          front: "What does the spread operator do?",
          back: "The '...' syntax expands an iterable such as an array or object into individual elements or properties.",
          category: "ES6+ Features",
          mastery: "new"
        }
      ]
    },

    history: {
      title: "World History Milestones",
      text: `Printing Press: Invented by Johannes Gutenberg around 1440, enabling the mass production of books and rapid spread of knowledge across Europe.
Renaissance: A cultural, artistic, and intellectual rebirth in Europe from the 14th to the 17th century that bridged the Middle Ages and modernity.
Industrial Revolution: The transition to new manufacturing processes using steam power and mechanization in the late 18th and 19th centuries.
Magna Carta: A royal charter of rights agreed to by King John of England in 1215 that established the principle that the king is subject to the law.
Silk Road: An ancient network of trade routes connecting East Asia and the Mediterranean, facilitating commerce and cultural exchange.
Treaty of Westphalia: The 1648 peace agreements that ended the Thirty Years' War and established the concept of state sovereignty.`,
      cards: [
        {
          id: "hist_1",
          front: "Who invented the movable-type printing press?",
          back: "Johannes Gutenberg, around 1440.",
          category: "Inventions",
          mastery: "new"
        },
        {
          id: "hist_2",
          front: "What was the Renaissance?",
          back: "A cultural, artistic, and intellectual rebirth in Europe from the 14th to the 17th century.",
          category: "Movements",
          mastery: "new"
        },
        {
          id: "hist_3",
          front: "What was the Industrial Revolution?",
          back: "The transition to steam-powered, mechanized manufacturing in the late 18th and 19th centuries.",
          category: "Revolutions",
          mastery: "new"
        },
        {
          id: "hist_4",
          front: "What did the Magna Carta establish?",
          back: "The principle that the king is subject to the law, agreed to by King John in 1215.",
          category: "Charters",
          mastery: "new"
        },
        {
          id: "hist_5",
          front: "What was the Silk Road?",
          back: "An ancient network of trade routes connecting East Asia and the Mediterranean.",
          category: "Trade",
          mastery: "new"
        },
        {
          id: "hist_6",
          front: "What did the Treaty of Westphalia do?",
          back: "Ended the Thirty Years' War in 1648 and established the concept of state sovereignty.",
          category: "Treaties",
          mastery: "new"
        }
      ]
    }
  },

  heroTopics: {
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
  },

  dailyRewardSchedule: [20, 30, 40, 50, 60, 75, 100]
};
