"use strict";

const fs = require("fs");
const path = require("path");

const CHOICE_OUTCOME_PLUS = "plus";
const CHOICE_OUTCOME_MINUS = "minus";
const MIN_GAUGE_DELTA = 2;
const FLAG_MIN = 0;
const FLAG_MAX = 12;

// Keep this aligned with ending conditions in script.js.
const ENDING_RULES = {
  minami: {
    true: { trust: 8, suspicion: 5, clue: 8, score: 66, affection: 76, tension: 58 },
    good: { trust: 5, suspicion: 8, clue: 5, score: 55, affection: 61, tension: 73 },
  },
  aoi: {
    good: { trust: 7, suspicion: 6, clue: 8, score: 60, affection: 68, tension: 64 },
    true: { trust: 7, suspicion: 8, clue: 5, score: 52, affection: 63, tension: 72 },
  },
  sakura: {
    true: { trust: 8, suspicion: 5, clue: 8, score: 65, affection: 73, tension: 57 },
    good: { trust: 5, suspicion: 8, clue: 5, score: 54, affection: 60, tension: 72 },
  },
};

const DEFAULT_HEROINES = ["minami", "aoi", "sakura"];
const DEFAULT_RATES = [0.65, 0.7, 0.75, 0.8];
const DEFAULT_RUNS = 10000;

function main() {
  const args = parseArgs(process.argv.slice(2));
  const source = fs.readFileSync(path.join(process.cwd(), "script.js"), "utf8");
  const overrides = loadScenarioOverrides(source);
  const ver2 = overrides.ver2;

  const heroines = args.heroines.length > 0 ? args.heroines : DEFAULT_HEROINES;
  const rates = args.rates.length > 0 ? args.rates : DEFAULT_RATES;
  const runs = args.runs || DEFAULT_RUNS;

  for (const heroineId of heroines) {
    if (!ver2[heroineId]) {
      console.error(`Unknown heroine: ${heroineId}`);
      process.exit(1);
    }
    if (!ENDING_RULES[heroineId]) {
      console.error(`Missing ending rule for heroine: ${heroineId}`);
      process.exit(1);
    }
  }

  console.log(`runs: ${runs}`);
  console.log(`rates: ${rates.map((v) => v.toFixed(2)).join(", ")}`);

  for (const heroineId of heroines) {
    console.log(`\n[${heroineId}]`);
    for (const plusRate of rates) {
      const result = simulateHeroine(ver2[heroineId], heroineId, plusRate, runs);
      console.log(
        `p=${plusRate.toFixed(2)} true=${toPercent(result.true, runs)} good=${toPercent(
          result.good,
          runs
        )} bad=${toPercent(result.bad, runs)}`
      );
    }
  }
}

function parseArgs(argv) {
  const parsed = {
    runs: null,
    rates: [],
    heroines: [],
  };

  for (const arg of argv) {
    if (arg.startsWith("--runs=")) {
      const value = Number(arg.split("=")[1]);
      if (!Number.isFinite(value) || value <= 0) {
        throw new Error(`Invalid --runs value: ${arg}`);
      }
      parsed.runs = Math.floor(value);
      continue;
    }
    if (arg.startsWith("--rates=")) {
      const raw = arg.split("=")[1];
      parsed.rates = raw
        .split(",")
        .map((item) => Number(item.trim()))
        .filter((num) => Number.isFinite(num) && num > 0 && num < 1);
      continue;
    }
    if (arg.startsWith("--heroines=")) {
      const raw = arg.split("=")[1];
      parsed.heroines = raw
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean);
      continue;
    }
  }

  return parsed;
}

function extractConstObject(source, constName) {
  const marker = `const ${constName} =`;
  const start = source.indexOf(marker);
  if (start === -1) {
    throw new Error(`Constant not found: ${constName}`);
  }
  let cursor = source.indexOf("{", start);
  if (cursor === -1) {
    throw new Error(`Object start not found: ${constName}`);
  }
  const begin = cursor;

  let depth = 0;
  let inSingle = false;
  let inDouble = false;
  let inBacktick = false;
  let escaped = false;

  for (; cursor < source.length; cursor += 1) {
    const ch = source[cursor];
    const prev = source[cursor - 1];

    if (escaped) {
      escaped = false;
      continue;
    }
    if ((inSingle || inDouble || inBacktick) && ch === "\\") {
      escaped = true;
      continue;
    }
    if (!inDouble && !inBacktick && ch === "'" && prev !== "\\") {
      inSingle = !inSingle;
      continue;
    }
    if (!inSingle && !inBacktick && ch === '"' && prev !== "\\") {
      inDouble = !inDouble;
      continue;
    }
    if (!inSingle && !inDouble && ch === "`" && prev !== "\\") {
      inBacktick = !inBacktick;
      continue;
    }
    if (inSingle || inDouble || inBacktick) {
      continue;
    }

    if (ch === "{") {
      depth += 1;
      continue;
    }
    if (ch === "}") {
      depth -= 1;
      if (depth === 0) {
        return source.slice(begin, cursor + 1);
      }
    }
  }
  throw new Error(`Unterminated object for ${constName}`);
}

function loadScenarioOverrides(source) {
  const literal = extractConstObject(source, "SCENARIO_HEROINE_SPECIAL_OVERRIDES");
  return Function(
    "CHOICE_OUTCOME_PLUS",
    "CHOICE_OUTCOME_MINUS",
    `return (${literal});`
  )(CHOICE_OUTCOME_PLUS, CHOICE_OUTCOME_MINUS);
}

function simulateHeroine(heroineScenario, heroineId, plusRate, runs) {
  const summary = { true: 0, good: 0, bad: 0 };
  for (let r = 0; r < runs; r += 1) {
    let affection = 0;
    let tension = 100;
    const flags = initialRouteFlags(heroineId);

    for (let day = 1; day <= 30; day += 1) {
      const dayScene = heroineScenario[day];
      const choices = dayScene.choices;
      const plusIndex = resolvePlusChoiceIndex(choices, day);
      const minusIndex = plusIndex === 0 ? 1 : 0;
      const usePlus = Math.random() < plusRate;
      const choice = choices[usePlus ? plusIndex : minusIndex];
      const effect = resolveChoiceEffect(choice, usePlus ? CHOICE_OUTCOME_PLUS : CHOICE_OUTCOME_MINUS);

      affection = clamp(affection + effect.affection, 0, 100);
      tension = clamp(tension + effect.tension, 0, 100);
      applyRouteEffects(flags, choice.routeEffects);
    }

    summary[inferEnding(heroineId, affection, tension, flags)] += 1;
  }

  return summary;
}

function resolvePlusChoiceIndex(choices, day) {
  const explicitPlus = choices.findIndex((choice) => choice.outcome === CHOICE_OUTCOME_PLUS);
  const explicitMinus = choices.findIndex((choice) => choice.outcome === CHOICE_OUTCOME_MINUS);
  if (explicitPlus !== -1 && explicitMinus !== -1 && explicitPlus !== explicitMinus) {
    return explicitPlus;
  }
  if (explicitPlus !== -1) {
    return explicitPlus;
  }

  const score = (choice) => {
    const affection = Number.isFinite(choice.affection) ? choice.affection : 0;
    const tension = Number.isFinite(choice.tension) ? choice.tension : 0;
    return affection - tension;
  };
  const first = score(choices[0]);
  const second = score(choices[1]);
  if (first === second) {
    return day % 2 === 1 ? 0 : 1;
  }
  return first > second ? 0 : 1;
}

function resolveChoiceEffect(choice, outcome) {
  const affectionMagnitude = Math.max(
    MIN_GAUGE_DELTA,
    Math.round(Math.abs(Number.isFinite(choice.affection) ? choice.affection : 0))
  );
  const tensionMagnitude = Math.max(
    MIN_GAUGE_DELTA,
    Math.round(Math.abs(Number.isFinite(choice.tension) ? choice.tension : 0))
  );
  if (outcome === CHOICE_OUTCOME_PLUS) {
    return { affection: affectionMagnitude, tension: -tensionMagnitude };
  }
  return { affection: -affectionMagnitude, tension: tensionMagnitude };
}

function initialRouteFlags(heroineId) {
  if (heroineId === "minami") {
    return { trust: 1, suspicion: 2, clue: 0 };
  }
  return { trust: 1, suspicion: 2, clue: 1 };
}

function applyRouteEffects(flags, effects) {
  if (!effects || typeof effects !== "object") {
    return;
  }
  for (const key of ["trust", "suspicion", "clue"]) {
    const delta = Number.isFinite(effects[key]) ? Math.round(effects[key]) : 0;
    if (delta === 0) {
      continue;
    }
    flags[key] = clamp(flags[key] + delta, FLAG_MIN, FLAG_MAX);
  }
}

function inferEnding(heroineId, affection, tension, flags) {
  const rules = ENDING_RULES[heroineId];
  const score = affection - tension * 0.35;
  const passes = (rule) =>
    flags.trust >= rule.trust &&
    flags.suspicion <= rule.suspicion &&
    flags.clue >= rule.clue &&
    score >= rule.score &&
    affection >= rule.affection &&
    tension <= rule.tension;

  if (heroineId === "aoi") {
    if (passes(rules.good)) {
      return "good";
    }
    if (passes(rules.true)) {
      return "true";
    }
    return "bad";
  }

  if (passes(rules.true)) {
    return "true";
  }
  if (passes(rules.good)) {
    return "good";
  }
  return "bad";
}

function toPercent(count, total) {
  return `${((count / total) * 100).toFixed(1)}%`;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

main();
