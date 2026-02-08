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
const OUTPUT_PATH =
  process.argv.find((arg) => arg.startsWith("--out="))?.split("=")[1] ||
  path.join("assets", "endings", "teaser-man.png");
const API_BASE = "https://generativelanguage.googleapis.com/v1beta";

const REFERENCE_IMAGES = [
  { name: "橘 みなみ", file: "images/橘 みなみ.png" },
  { name: "白石 あおい", file: "images/白石 あおい.png" },
  { name: "黒川 さくら", file: "images/黒川 さくら.png" },
];

function main() {
  if (!API_KEY) {
    console.error(
      "GOOGLE_API_KEY (または GEMINI_API_KEY) が設定されていません。\n" +
        "PowerShell例: $env:GOOGLE_API_KEY='YOUR_KEY'"
    );
    process.exit(1);
  }

  ensureReferenceImages();
  ensureOutputDirectory(OUTPUT_PATH);

  if (!FORCE && fs.existsSync(OUTPUT_PATH)) {
    console.log(`[skip] 既存ファイルを検出: ${OUTPUT_PATH}`);
    console.log("再生成する場合は --force を指定してください。");
    return;
  }

  if (DRY_RUN) {
    console.log(`[dry-run] model=${MODEL}`);
    console.log(`[dry-run] output=${OUTPUT_PATH}`);
    return;
  }

  generateTeaser()
    .then(() => {
      console.log(`予告画像を生成しました: ${OUTPUT_PATH}`);
    })
    .catch((error) => {
      console.error("予告画像の生成に失敗しました。");
      console.error(error?.message || error);
      process.exit(1);
    });
}

async function generateTeaser() {
  const prompt = buildPrompt();
  const imageBytes = await requestImageFromGemini(REFERENCE_IMAGES, prompt);
  fs.writeFileSync(OUTPUT_PATH, imageBytes);
}

async function requestImageFromGemini(referenceImages, prompt) {
  const parts = [{ text: prompt }];
  for (const image of referenceImages) {
    const bytes = fs.readFileSync(image.file);
    parts.push({
      inline_data: {
        mime_type: mimeTypeOf(image.file),
        data: bytes.toString("base64"),
      },
    });
  }

  const payload = {
    contents: [
      {
        role: "user",
        parts,
      },
    ],
    generationConfig: {
      responseModalities: ["IMAGE", "TEXT"],
      temperature: 0.84,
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
      const imageBase64 = extractImageBase64(json);
      if (!imageBase64) {
        throw new Error(`画像データが返りませんでした: ${JSON.stringify(json).slice(0, 420)}...`);
      }

      return Buffer.from(imageBase64, "base64");
    } catch (error) {
      lastError = error;
      console.warn(`request retry ${attempt}/3: ${error.message}`);
      await sleep(1300 * attempt);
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

function buildPrompt() {
  return [
    "日本の学園恋愛シミュレーションの次回作予告カットを1枚生成してください。",
    "NanoBananaPro品質を意識した高品質アニメ調、16:9（1376x768相当）。",
    "",
    "構図要件:",
    "- 手前: 怪しい中年男性の顔アップ。口元に不敵な笑み、目線は画面手前を見つめる。",
    "- 背景: 春の校門。添付参照画像の3人ヒロインに似た女子生徒が遠景に小さく写る。",
    "- 雰囲気: 不穏な予感、サスペンスの導入、映画的ライティング。",
    "",
    "品質要件:",
    "- 文字、ロゴ、透かし、署名、UIを入れない。",
    "- 過度な露出、性的表現、流血、直接的な暴力描写は含めない。",
    "- ホラー寄りの緊張感は出しつつ、全年齢向けの範囲に収める。",
  ].join("\n");
}

function ensureReferenceImages() {
  for (const image of REFERENCE_IMAGES) {
    if (!fs.existsSync(image.file)) {
      console.error(`参照画像が見つかりません: ${image.file}`);
      process.exit(1);
    }
  }
}

function ensureOutputDirectory(outputPath) {
  const dir = path.dirname(outputPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function mimeTypeOf(file) {
  const ext = path.extname(file).toLowerCase();
  if (ext === ".jpg" || ext === ".jpeg") {
    return "image/jpeg";
  }
  if (ext === ".webp") {
    return "image/webp";
  }
  return "image/png";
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
