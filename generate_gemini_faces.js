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

const IMAGE_TYPES = [
  {
    key: "picker",
    label: "開始画面アイキャッチ",
    outPath: (heroineId) => path.join("assets", "characters", `${heroineId}-picker.png`),
    buildPrompt: (heroine) => {
      const keywords = heroine.personalityKeywords.join("、");
      return [
        "日本の恋愛シミュレーションゲーム向けキャラクター画像を生成してください。",
        "NanoBananaPro品質を意識した、高品質アニメ調でお願いします。",
        `ヒロイン名: ${heroine.name}`,
        `ヒロイン顔立ち固定要素: ${heroine.faceDescription}`,
        `ヒロイン性格キーワード: ${keywords}`,
        "用途: ルート選択画面の正方形アイキャッチ",
        "",
        "必須要件:",
        "- 参照画像の顔立ちを維持し、同一人物として描写する。",
        "- 1:1 構図（1024x1024相当）。",
        "- かわいく『お願い』しているポーズと表情（手を合わせる、視線で訴える等）を入れる。",
        "- 健全で明るい印象。過度な露出や性的表現は避ける。",
        "- 学園青春ものに合う背景（校門前、教室前、通学路など）を薄く入れる。",
        "- 胸上〜腰上の構図で、顔が見やすい。",
        "- 文字、ロゴ、透かし、署名、UI要素は入れない。",
      ].join("\n");
    },
  },
  {
    key: "profile",
    label: "プロフィールアイキャッチ",
    outPath: (heroineId) => path.join("assets", "characters", `${heroineId}-face.png`),
    buildPrompt: (heroine) => {
      const keywords = heroine.personalityKeywords.join("、");
      return [
        "日本の恋愛シミュレーションゲーム向けキャラクター画像を生成してください。",
        "NanoBananaPro品質を意識した、高品質アニメ調でお願いします。",
        `ヒロイン名: ${heroine.name}`,
        `ヒロイン顔立ち固定要素: ${heroine.faceDescription}`,
        `ヒロイン性格キーワード: ${keywords}`,
        "用途: プロフィール表示用の正方形ポートレート",
        "",
        "必須要件:",
        "- 参照画像の顔立ちを維持し、同一人物として描写する。",
        "- 1:1 構図（1024x1024相当）。",
        "- パジャマ姿で、部屋の中の柔らかい光に包まれた雰囲気。",
        "- 清潔感のあるデザインで、露出は控えめ、健全なトーン。",
        "- 表情は親しみやすく、プロフィールに使いやすい正面〜やや斜め向き。",
        "- 文字、ロゴ、透かし、署名、UI要素は入れない。",
      ].join("\n");
    },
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

  const imageTypes =
    ONLY_TYPE && ONLY_TYPE !== "all"
      ? IMAGE_TYPES.filter((type) => type.key === ONLY_TYPE)
      : IMAGE_TYPES;

  if (imageTypes.length === 0) {
    console.error("--type は picker / profile / all を指定してください。");
    process.exit(1);
  }

  ensureCharacterDirectory();
  ensureReferenceImages();

  generateAll(heroines, imageTypes)
    .then(() => {
      console.log("キャラクター画像生成が完了しました。");
    })
    .catch((error) => {
      console.error("キャラクター画像生成中にエラーが発生しました。");
      console.error(error?.message || error);
      process.exit(1);
    });
}

async function generateAll(heroines, imageTypes) {
  const jobs = [];
  for (const heroine of heroines) {
    for (const imageType of imageTypes) {
      jobs.push({ heroine, imageType });
    }
  }

  console.log(`model: ${MODEL}`);
  console.log(`jobs: ${jobs.length}`);
  if (DRY_RUN) {
    console.log("dry-run mode: API呼び出しは行いません。");
  }

  let completed = 0;
  for (const job of jobs) {
    const outPath = job.imageType.outPath(job.heroine.id);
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

    const prompt = job.imageType.buildPrompt(job.heroine);
    const imageBytes = await requestImageFromGemini(job.heroine.refImage, prompt);
    fs.writeFileSync(outPath, imageBytes);

    completed += 1;
    console.log(`[done ${completed}/${jobs.length}] ${job.imageType.label} -> ${outPath}`);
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
      temperature: 0.8,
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

function ensureCharacterDirectory() {
  const dir = path.join("assets", "characters");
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
