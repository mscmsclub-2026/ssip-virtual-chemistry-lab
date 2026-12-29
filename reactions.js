const STORAGE_KEYS = {
  reagents: "ssip_lab_reagents_v1",
  reactions: "ssip_lab_reactions_v1",
  quiz: "ssip_lab_quiz_v1"
};

export async function loadLabData() {
  const [reqRes, rxnRes, quizRes] = await Promise.all([
    fetch("./data/reagents.json").then((r) => (r.ok ? r.json() : {})).catch(() => ({})),
    fetch("./data/reactions.json").then((r) => (r.ok ? r.json() : [])).catch(() => []),
    fetch("./data/quiz.json").then((r) => (r.ok ? r.json() : [])).catch(() => [])
  ]);

  const reagents = readLocal(STORAGE_KEYS.reagents) || reqRes;
  const reactions = readLocal(STORAGE_KEYS.reactions) || rxnRes;
  const quiz = readLocal(STORAGE_KEYS.quiz) || quizRes;

  return { reagents, reactions, quiz };
}

function readLocal(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveLocalLabData({ reagents, reactions, quiz }) {
  if (reagents) localStorage.setItem(STORAGE_KEYS.reagents, JSON.stringify(reagents));
  if (reactions) localStorage.setItem(STORAGE_KEYS.reactions, JSON.stringify(reactions));
  if (quiz) localStorage.setItem(STORAGE_KEYS.quiz, JSON.stringify(quiz));
}

export function clearLocalLabData() {
  Object.values(STORAGE_KEYS).forEach((k) => localStorage.removeItem(k));
}

export function evaluateReaction(a, b, indicator = "", reactions = [], reagents = {}) {
  if (a === b) {
    const r = reagents[a];
    const name = r ? r.nameGu : a;
    return {
      equation: `${a} + ${b} → ${a} (No change)`,
      ph: r?.state === "aq" ? (a.includes("OH") ? 13 : 2) : 7,
      color: "clear",
      bubbles: false,
      precipitate: "none",
      dissolves: false,
      resultGu: `${name} ના બંને નમૂના ભેગા કરતાં કોઈ નવી રાસાયણિક પ્રક્રિયા થઈ નથી.`,
      alert: ""
    };
  }

  const rule = reactions.find(
    (item) =>
      Array.isArray(item.pair) &&
      ((item.pair[0] === a && item.pair[1] === b) ||
        (item.pair[0] === b && item.pair[1] === a))
  );

  if (!rule) {
    return {
      equation: `${a} + ${b} → No recorded reaction`,
      ph: 7,
      color: "clear",
      bubbles: false,
      precipitate: "none",
      dissolves: false,
      resultGu: "આ જોડી માટે હજી ડેટામાં પ્રક્રિયા નોંધાયેલી નથી. Admin માંથી ઉમેરી શકાય છે.",
      alert: ""
    };
  }

  const indColor = indicator && rule.indicatorColors?.[indicator];
  const color = indColor || rule.color || "clear";
  const dissolves = Boolean(reagents[a]?.dissolves || reagents[b]?.dissolves);

  return {
    equation: rule.equation,
    ph: rule.ph ?? 7,
    color,
    bubbles: Boolean(rule.bubbles),
    precipitate: rule.precipitate || "none",
    dissolves,
    resultGu: rule.resultGu || "",
    alert: rule.alert || ""
  };
}
export function filterReactionsByGrade(reactions = [], grade = "all") {
  if (!Array.isArray(reactions) || grade === "all") return reactions || [];
  return reactions.filter((r) => Array.isArray(r.grades) && r.grades.includes(grade));
}