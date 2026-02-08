const fs = require("fs");
const path = require("path");

const API_KEY = process.env.GOOGLE_API_KEY || process.env.GEMINI_API_KEY;
const RAW_MODEL =
  process.env.GEMINI_IMAGE_MODEL ||
  process.argv.find((arg) => arg.startsWith("--model="))?.split("=")[1] ||
  "gemini-3-pro-image-preview";
const MODEL = normalizeModelName(RAW_MODEL);
const FORCE = process.argv.includes("--force");
const DRY_RUN = process.argv.includes("--dry-run");
const ONLY_HEROINE =
  process.argv.find((arg) => arg.startsWith("--heroine="))?.split("=")[1] || null;
const ONLY_TYPE =
  process.argv.find((arg) => arg.startsWith("--type="))?.split("=")[1] || null;

const API_BASE = "https://generativelanguage.googleapis.com/v1beta";

const HEROINES = [
  {
    id: "minami",
    name: "橘 みなみ",
    refImage: "images/橘 みなみ.png",
    faceDescription:
      "ショートの茶髪、元気な笑顔、健康的で快活な印象を維持。",
    personalityKeywords: ["明るい", "スポーティ", "行動力", "まっすぐ"],
  },
  {
    id: "aoi",
    name: "白石 あおい",
    refImage: "images/白石 あおい.png",
    faceDescription:
      "黒髪ロング、青い瞳、眼鏡、知的で落ち着いた雰囲気を維持。",
    personalityKeywords: ["知的", "誠実", "静かな強さ", "理性的"],
  },
  {
    id: "sakura",
    name: "黒川 さくら",
    refImage: "images/黒川 さくら.png",
    faceDescription:
      "銀色のウェーブヘア、薄紫の瞳、繊細で透明感のある雰囲気を維持。",
    personalityKeywords: ["繊細", "表現者", "感性", "叙情的"],
  },
];

const ENDING_TYPES = [
  {
    key: "happy",
    label: "ハッピーエンド",
    mood: "達成感と幸福感、春の光に包まれた告白成立",
    scene: "卒業式後の中庭、互いの想いが通じた瞬間",
    lighting: "柔らかい夕陽、暖色、輝く花びら",
  },
  {
    key: "bad",
    label: "バッドエンド",
    mood: "切なさと余韻、想いは残るがすれ違い",
    scene: "卒業式後の校舎裏、距離が残った別れ際",
    lighting: "曇り空の淡い逆光、寒色寄り、花びらが少し舞う",
  },
];

function main() {
  if (!API_KEY) {
    console.error(
      "GOOGLE_API_KEY (または GEMINI_API_KEY) が設定されていません。\n" +
        "PowerShell例: $env:GOOGLE_API_KEY='YOUR_KEY'"
    );
    process.exit(1);
  }

  const heroines = ONLY_HEROINE
    ? HEROINES.filter((heroine) => heroine.id === ONLY_HEROINE)
    : HEROINES;

  if (heroines.length === 0) {
    console.error(`--heroine=${ONLY_HEROINE} は不正です。minami / aoi / sakura を指定してください。`);
    process.exit(1);
  }

  const endingTypes = ONLY_TYPE
    ? ENDING_TYPES.filter((type) => type.key === ONLY_TYPE)
    : ENDING_TYPES;

  if (endingTypes.length === 0) {
    console.error("--type は happy / bad を指定してください。");
    process.exit(1);
  }

  ensureEndingDirectory();
  ensureReferenceImages();

  generateAll(heroines, endingTypes)
    .then(() => {
      console.log("エンディング画像生成が完了しました。");
    })
    .catch((error) => {
      console.error("エンディング画像生成中にエラーが発生しました。");
      console.error(error?.message || error);
      process.exit(1);
    });
}

async function generateAll(heroines, endingTypes) {
  const jobs = [];
  for (const heroine of heroines) {
    for (const endingType of endingTypes) {
      jobs.push({ heroine, endingType });
    }
  }

  console.log(`model: ${MODEL}`);
  console.log(`jobs: ${jobs.length}`);
  if (DRY_RUN) {
    console.log("dry-run mode: API呼び出しは行いません。");
  }

  let completed = 0;
  for (const job of jobs) {
    const outPath = endingOutputPath(job.heroine.id, job.endingType.key);
    if (!FORCE && fs.existsSync(outPath)) {
      completed += 1;
      console.log(`[skip ${completed}/${jobs.length}] ${outPath}`);
      continue;
    }

    if (DRY_RUN) {
      completed += 1;
      console.log(`[dry ${completed}/${jobs.length}] ${outPath}`);
      continue;
    }

    const prompt = buildPrompt(job.heroine, job.endingType);
    const imageBytes = await requestImageFromGemini(job.heroine.refImage, prompt);
    fs.writeFileSync(outPath, imageBytes);

    completed += 1;
    console.log(`[done ${completed}/${jobs.length}] ${outPath}`);
    await sleep(900);
  }
}

async function requestImageFromGemini(refPath, prompt) {
  const imageBase64 = fs.readFileSync(refPath).toString("base64");

  const payload = {
    contents: [
      {
        role: "user",
        parts: [
          { text: prompt },
          {
            inline_data: {
              mime_type: "image/png",
              data: imageBase64,
            },
          },
        ],
      },
    ],
    generationConfig: {
      responseModalities: ["IMAGE", "TEXT"],
      temperature: 0.78,
      topP: 0.95,
      candidateCount: 1,
    },
  };

  const endpoint = `${API_BASE}/models/${MODEL}:generateContent?key=${API_KEY}`;

  let lastError = null;
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const text = await response.text();
        throw new Error(`Gemini API ${response.status}: ${text}`);
      }

      const json = await response.json();
      const data = extractImageBase64(json);
      if (!data) {
        throw new Error(`画像データが返りませんでした: ${JSON.stringify(json).slice(0, 450)}...`);
      }
      return Buffer.from(data, "base64");
    } catch (error) {
      lastError = error;
      console.warn(`request retry ${attempt}/3: ${error.message}`);
      await sleep(1200 * attempt);
    }
  }

  throw lastError;
}

function extractImageBase64(json) {
  const candidates = json?.candidates || [];
  for (const candidate of candidates) {
    const parts = candidate?.content?.parts || [];
    for (const part of parts) {
      if (part?.inlineData?.data) {
        return part.inlineData.data;
      }
      if (part?.inline_data?.data) {
        return part.inline_data.data;
      }
    }
  }
  return null;
}

function buildPrompt(heroine, endingType) {
  const keywords = heroine.personalityKeywords.join("、");
  return [
    "日本の学園恋愛シミュレーションゲーム向けエンディングCGを生成してください。",
    "NanoBananaPro品質を意識した、高品質アニメ調の仕上がりにしてください。",
    `ヒロイン名: ${heroine.name}`,
    `ヒロイン顔立ち固定要素: ${heroine.faceDescription}`,
    `ヒロイン性格キーワード: ${keywords}`,
    `エンディング種別: ${endingType.label}`,
    `シーン: ${endingType.scene}`,
    `雰囲気: ${endingType.mood}`,
    `光: ${endingType.lighting}`,
    "",
    "必須要件:",
    "- 添付参照画像の顔立ちを維持し、同一人物として描写。",
    "- 16:9 構図（1376x768相当）、イベントCGとして使える1枚。",
    "- 主人公視点でヒロインの感情が明確に伝わる構図。",
    "- ヒロインの想いが伝わる『お願いするような可愛い仕草』を自然に含める。",
    "- 制服や背景を学園世界観に合わせる。",
    "- 文字、ロゴ、透かし、署名、UI要素は入れない。",
    "- 過度な露出・性的表現・暴力表現は含めない。",
  ].join("\n");
}

function ensureEndingDirectory() {
  const dir = path.join("assets", "endings");
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function ensureReferenceImages() {
  for (const heroine of HEROINES) {
    if (!fs.existsSync(heroine.refImage)) {
      console.error(`参照画像が見つかりません: ${heroine.refImage}`);
      process.exit(1);
    }
  }
}

function endingOutputPath(heroineId, endingType) {
  return path.join("assets", "endings", `${heroineId}-${endingType}.png`);
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function normalizeModelName(model) {
  const normalized = String(model || "").trim().toLowerCase();
  if (!normalized) {
    return "gemini-3-pro-image-preview";
  }
  if (
    normalized === "nanobananapro" ||
    normalized === "nano-banana-pro" ||
    normalized === "nano-banana-pro-preview" ||
    normalized === "gemini-3-pro-image-preview"
  ) {
    return "nano-banana-pro-preview";
  }
  if (normalized === "gemini-image-pro-3") {
    return "gemini-3-pro-image-preview";
  }
  return model;
}

main();
