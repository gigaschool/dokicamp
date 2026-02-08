const fs = require("fs");
const path = require("path");

const SOURCES = [
  { id: "minami", file: path.join("docs", "橘 みなみ.md") },
  { id: "aoi", file: path.join("docs", "白石 あおい.md") },
  { id: "sakura", file: path.join("docs", "黒川 さくら.md") },
];

const OUTPUT_FILE = path.join("profiles.generated.js");

function main() {
  const result = {};
  for (const source of SOURCES) {
    const markdown = fs.readFileSync(source.file, "utf8");
    result[source.id] = parseProfile(markdown, source.file);
  }

  const output = [
    "// This file is auto-generated from docs/*.md by generate_profile_data.js.",
    `// Generated at: ${new Date().toISOString()}`,
    "window.HEROINE_DOC_PROFILES = " + JSON.stringify(result, null, 2) + ";",
    "",
  ].join("\n");

  fs.writeFileSync(OUTPUT_FILE, output, "utf8");
  console.log(`Generated: ${OUTPUT_FILE}`);
}

function parseProfile(markdown, sourceFile) {
  const basics = {
    name: extractHeaderName(markdown),
    nickname: extractTableValue(markdown, "愛称"),
    ageGrade: extractTableValue(markdown, "年齢/学年"),
    birthday: extractTableValue(markdown, "誕生日"),
    bloodType: extractTableValue(markdown, "血液型"),
    height: extractTableValue(markdown, "身長"),
    affiliation: extractTableValue(markdown, "所属"),
    hobby: extractTableValue(markdown, "趣味"),
    specialty: extractTableValue(markdown, "特技"),
    likes: extractTableValue(markdown, "好きなもの"),
    dislikes: extractTableValue(markdown, "嫌いなもの/苦手"),
  };

  const personalitySection = extractSection(markdown, "3\\.\\s*性格設定");
  const relationSection = extractSection(markdown, "5\\.\\s*主人公との関係性");
  const speechSection = extractSection(markdown, "4\\.\\s*話し方・台詞例");

  const personalityBullets = extractMeaningfulBullets(personalitySection, 3);
  const relationBullets = extractMeaningfulBullets(relationSection, 2);
  const quote = extractQuote(speechSection);

  return {
    source: sourceFile.replaceAll("\\", "/"),
    basics,
    summary: {
      personality: personalityBullets.join(" "),
      relation: relationBullets.join(" "),
      quote,
    },
  };
}

function extractHeaderName(markdown) {
  const m = markdown.match(/^#\s+(.+?)\s+\(/m);
  return m ? cleanInline(m[1]) : "";
}

function extractTableValue(markdown, key) {
  const re = new RegExp(
    `\\|\\s*\\*\\*${escapeRegExp(key)}\\*\\*\\s*\\|\\s*([^|\\n]+?)\\s*\\|`,
    "u"
  );
  const m = markdown.match(re);
  return m ? cleanInline(m[1]) : "";
}

function extractSection(markdown, headingPattern) {
  const lines = markdown.split(/\r?\n/);
  const headingRegex = new RegExp(`^##\\s+${headingPattern}`, "u");
  let start = -1;
  for (let i = 0; i < lines.length; i += 1) {
    if (headingRegex.test(lines[i].trim())) {
      start = i + 1;
      break;
    }
  }
  if (start === -1) {
    return "";
  }

  let end = lines.length;
  for (let i = start; i < lines.length; i += 1) {
    if (/^##\s+\d+\./.test(lines[i].trim())) {
      end = i;
      break;
    }
  }
  return lines.slice(start, end).join("\n");
}

function extractMeaningfulBullets(sectionText, count) {
  const lines = sectionText.split(/\r?\n/);
  const bullets = [];
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line.startsWith("* ")) {
      continue;
    }
    const cleaned = cleanInline(line.slice(2));
    if (!cleaned) {
      continue;
    }
    if (cleaned.endsWith(":") || cleaned.endsWith("：")) {
      continue;
    }
    bullets.push(cleaned);
    if (bullets.length >= count) {
      break;
    }
  }
  return bullets;
}

function extractQuote(sectionText) {
  const matches = [...sectionText.matchAll(/「([^」]{4,})」/gu)];
  if (matches.length === 0) {
    return "";
  }
  const sorted = matches
    .map((m) => m[1].trim())
    .filter((text) => text.length >= 8)
    .sort((a, b) => b.length - a.length);
  return sorted[0] || matches[0][1].trim();
}

function cleanInline(text) {
  return text
    .replace(/\*\*/g, "")
    .replace(/`/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function escapeRegExp(input) {
  return input.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

main();
