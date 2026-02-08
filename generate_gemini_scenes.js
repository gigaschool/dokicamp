const fs = require("fs");
const path = require("path");
const vm = require("vm");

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
const ONLY_DAY_ARG =
  process.argv.find((arg) => arg.startsWith("--day="))?.split("=")[1] || null;
const FROM_DAY_ARG =
  process.argv.find((arg) => arg.startsWith("--from-day="))?.split("=")[1] || null;
const TO_DAY_ARG =
  process.argv.find((arg) => arg.startsWith("--to-day="))?.split("=")[1] || null;

const API_BASE = "https://generativelanguage.googleapis.com/v1beta";
const IMAGE_TEXT_BAN_RULES = [
  "- 画像内に説明文、タイトル、字幕、吹き出し、看板文字、ポスター文字、ブランドロゴ、署名、透かしを一切入れない（絶対禁止）。",
  "- 本、ノート、黒板、看板、ポスター、スマホ画面など文字が出やすい要素は、無地または判読不能な抽象表現にする。",
  "- 文字が入りそうな要素は画面外に逃がすか、ピント外しで判読不能にする。",
];

const HEROINES = [
  {
    id: "minami",
    name: "橘 みなみ",
    refImage: "images/橘 みなみ.png",
    faceDescription:
      "ショートの茶髪、明るい大きな瞳、健康的で快活な印象。",
    personalityKeywords: ["明るい", "スポーティ", "行動力", "ストレート"],
    expressionRule:
      "常に両目を開いた自然な表情で描く。ウィンクや片目を閉じる表情は禁止。",
  },
  {
    id: "aoi",
    name: "白石 あおい",
    refImage: "images/白石 あおい.png",
    faceDescription:
      "黒髪ロング、青い瞳、眼鏡、知的で落ち着いた雰囲気、少し凛とした表情。",
    personalityKeywords: ["知的", "静か", "誠実", "理性的"],
    expressionRule:
      "柔らかさと知性が同居する視線で、表情は繊細に。過剰な誇張表現は避ける。",
  },
  {
    id: "sakura",
    name: "黒川 さくら",
    refImage: "images/黒川 さくら.png",
    faceDescription:
      "銀色のウェーブヘア、薄紫の瞳、繊細で透明感のある表情、アーティスティックな空気感。",
    personalityKeywords: ["繊細", "表現者", "感性", "ミステリアス"],
    expressionRule:
      "穏やかさの奥に緊張をにじませる。危険時は決意のある眼差しを優先する。",
  },
];

const DAY_PLAN = [
  { day: 1, title: "春の始業ベル", situation: "新学期の校門", time: "朝", mood: "期待と緊張" },
  { day: 2, title: "朝のホームルーム", situation: "教室", time: "朝", mood: "初々しい距離感" },
  { day: 3, title: "中庭のベンチ", situation: "中庭", time: "昼休み", mood: "やわらかな空気" },
  { day: 4, title: "図書室の静寂", situation: "図書室", time: "放課後", mood: "静かな共鳴" },
  { day: 5, title: "商店街の夕方", situation: "商店街", time: "夕方", mood: "少し特別な寄り道" },
  { day: 6, title: "相合い傘", situation: "バス停と雨の通学路", time: "放課後", mood: "近づく距離" },
  { day: 7, title: "駅前カフェ", situation: "駅前カフェ", time: "休日の午後", mood: "穏やかな会話" },
  { day: 8, title: "中間テスト前夜", situation: "教室と学習スペース", time: "夕方", mood: "集中と不安" },
  { day: 9, title: "屋上で深呼吸", situation: "校舎屋上", time: "夕焼け", mood: "本音がこぼれる" },
  { day: 10, title: "夜のメッセージ", situation: "帰宅後の部屋", time: "夜", mood: "ときめく余韻" },
  { day: 11, title: "作戦会議", situation: "体育館裏", time: "放課後", mood: "共同作業の高揚感" },
  { day: 12, title: "水族館", situation: "水族館", time: "休日", mood: "青い光のデート感" },
  { day: 13, title: "学食ランチ", situation: "学食", time: "昼", mood: "日常の心地よさ" },
  { day: 14, title: "早朝の校庭", situation: "校庭", time: "早朝", mood: "爽やかな緊張感" },
  { day: 15, title: "雨上がりの渡り廊下", situation: "渡り廊下", time: "午後", mood: "透明感のある静けさ" },
  { day: 16, title: "体育祭当日", situation: "グラウンド", time: "日中", mood: "熱気と応援" },
  { day: 17, title: "コンビニ前", situation: "コンビニ前", time: "夕方", mood: "自然体の会話" },
  { day: 18, title: "音楽室の残響", situation: "音楽室", time: "放課後", mood: "表現のきらめき" },
  { day: 19, title: "保健室", situation: "保健室", time: "午後", mood: "優しさと気遣い" },
  { day: 20, title: "歩道橋の星空", situation: "歩道橋", time: "夜", mood: "静かなロマンチック" },
  { day: 21, title: "模試返却", situation: "教室", time: "放課後", mood: "将来への焦りと希望" },
  { day: 22, title: "本屋デート", situation: "本屋", time: "休日", mood: "知的で落ち着いた時間" },
  { day: 23, title: "喫茶店", situation: "喫茶店", time: "夕方", mood: "本音トーク" },
  { day: 24, title: "文化祭本番", situation: "文化祭ステージ", time: "日中", mood: "華やかな達成感" },
  { day: 25, title: "打ち上げ帰り", situation: "並木道", time: "夜", mood: "終わりの余韻" },
  { day: 26, title: "願書提出", situation: "進路指導室前", time: "午後", mood: "決意と不安" },
  { day: 27, title: "初雪", situation: "駅前", time: "夕方", mood: "切なくあたたかい" },
  { day: 28, title: "卒業アルバム撮影", situation: "校舎前", time: "日中", mood: "思い出の一枚" },
  { day: 29, title: "卒業式前夜", situation: "夜の街灯下", time: "夜", mood: "高まる想い" },
  { day: 30, title: "最後のチャイム", situation: "卒業式後の中庭", time: "午後", mood: "告白と結末" },
];

const SCENE_OVERRIDES = {
  "sakura-18": [
    "この日は音楽室でピアノ演奏中のシーンに固定する。",
    "構図はヒロインの顔のアップ寄り（バストアップ〜肩上）で、鍵盤と手元の一部が画面に入る。",
    "表情は演奏に集中しつつ、感情がにじむ繊細な眼差し。",
  ],
  "aoi-23": [
    "この日は喫茶店で紅茶をこぼしてしまった瞬間のシーンに固定する。",
    "テーブル上のティーカップ、こぼれた紅茶、慌てつつも上品さを保つ表情を明確に描写する。",
    "不快な汚れ描写にはせず、日常のハプニングとして丁寧に演出する。",
  ],
};

const ROUTE_STORY_BEATS = {
  minami: [
    {
      start: 1,
      end: 4,
      label: "序章〜第1章",
      beat:
        "雨の事件現場から始まる探偵ルート。冤罪の疑いと取り調べの緊張感、信頼の芽生えを背景にする。",
    },
    {
      start: 5,
      end: 9,
      label: "第2章",
      beat:
        "張り込みと追跡で距離が縮まる区間。夜の街、監視、走る動き、危険と高揚の同居を演出する。",
    },
    {
      start: 10,
      end: 13,
      label: "第3章",
      beat:
        "密室トリックと過去の傷。静かな場所での思索、証拠整理、弱さを見せる表情を重視する。",
    },
    {
      start: 14,
      end: 18,
      label: "第4章",
      beat:
        "水族館チェイス前後の章。青い光、人混み、焦りの中で告白未遂の感情をにじませる。",
    },
    {
      start: 19,
      end: 24,
      label: "第5章",
      beat:
        "証拠保管庫の内通者疑惑。信じるか疑うかの揺れを、距離感と視線のズレで描写する。",
    },
    {
      start: 25,
      end: 30,
      label: "第6章",
      beat:
        "時計塔での最終推理と決着。夜明け、緊張の解放、事件後の静けさと恋愛の成就を同時に表現する。",
    },
  ],
  sakura: [
    {
      start: 1,
      end: 4,
      label: "序章〜第1章",
      beat:
        "カフェの出会いから襲撃へ転換。守るための嘘と不穏な気配を、日常と危険の落差で見せる。",
    },
    {
      start: 5,
      end: 8,
      label: "第2章",
      beat:
        "隠れ家での一夜。外の脅威と室内の近さを対比し、手の温度が伝わる親密さを重視する。",
    },
    {
      start: 9,
      end: 13,
      label: "第3章",
      beat:
        "祭りの甘さから急襲で反転。幸福が崩れる瞬間と、突き放す切なさを描く。",
    },
    {
      start: 14,
      end: 18,
      label: "第4章",
      beat:
        "一族からの帰還命令。追うか待つかの岐路として、背中・距離・選択の重さを視覚化する。",
    },
    {
      start: 19,
      end: 24,
      label: "第5章",
      beat:
        "血筋の告白。受け入れと拒絶の緊張を、目線と姿勢の変化で丁寧に表現する。",
    },
    {
      start: 25,
      end: 30,
      label: "第6章",
      beat:
        "屋敷で最後の契約を破る決着章。夜明け前の緊迫、離脱後の安堵、二人の未来を示す。",
    },
  ],
  aoi: [
    {
      start: 1,
      end: 4,
      label: "序章〜第1章",
      beat:
        "図書館の禁書と秘密の始まり。日常に魔法の気配が差し込む導入として描写する。",
    },
    {
      start: 5,
      end: 8,
      label: "第2章",
      beat:
        "秘密の魔法授業と監視者の気配。優しい光と不安の影が同居する画作りにする。",
    },
    {
      start: 9,
      end: 13,
      label: "第3章",
      beat:
        "夜の電車で結界が割れ、追跡者が侵入。逃走の緊張と手を離さない親密さを強調する。",
    },
    {
      start: 14,
      end: 18,
      label: "第4章",
      beat:
        "星門の前触れで中世世界の断片を目撃。石畳や魔法灯の異世界感を鮮明に入れる。",
    },
    {
      start: 19,
      end: 24,
      label: "第5章",
      beat:
        "取引と代償の章。残るか帰るかの葛藤を、静かな表情と張りつめた空気で描く。",
    },
    {
      start: 25,
      end: 30,
      label: "第6章",
      beat:
        "門が閉じる夜へ向かう最終章。別れの痛みと希望を同時に感じる余韻のある構図にする。",
    },
  ],
};

const STORY_SCENE_INDEX = loadStorySceneIndex();

function main() {
  if (!API_KEY) {
    console.error(
      "GOOGLE_API_KEY (または GEMINI_API_KEY) が設定されていません。\n" +
        "PowerShell例: $env:GOOGLE_API_KEY='YOUR_KEY'"
    );
    process.exit(1);
  }

  const filteredHeroines = ONLY_HEROINE
    ? HEROINES.filter((heroine) => heroine.id === ONLY_HEROINE)
    : HEROINES;

  if (filteredHeroines.length === 0) {
    console.error(`--heroine=${ONLY_HEROINE} は不正です。minami / aoi / sakura を指定してください。`);
    process.exit(1);
  }

  const dayFilter = parseDayArg(ONLY_DAY_ARG);
  const fromDay = parseBoundedDayArg(FROM_DAY_ARG, "--from-day", 1);
  const toDay = parseBoundedDayArg(TO_DAY_ARG, "--to-day", 30);
  if (fromDay > toDay) {
    console.error("--from-day は --to-day 以下を指定してください。");
    process.exit(1);
  }

  ensureSceneDirectories();
  ensureReferenceImages();
  generateAll(filteredHeroines, dayFilter, fromDay, toDay)
    .then(() => {
      console.log("画像生成処理が完了しました。");
    })
    .catch((error) => {
      console.error("画像生成中にエラーが発生しました。");
      console.error(error?.message || error);
      process.exit(1);
    });
}

async function generateAll(heroines, dayFilter, fromDay, toDay) {
  const jobs = [];
  for (const heroine of heroines) {
    for (const plan of DAY_PLAN) {
      if (dayFilter !== null && plan.day !== dayFilter) {
        continue;
      }
      if (plan.day < fromDay || plan.day > toDay) {
        continue;
      }
      jobs.push({ heroine, plan });
    }
  }

  console.log(`model: ${MODEL}`);
  console.log(`jobs: ${jobs.length}`);
  if (DRY_RUN) {
    console.log("dry-run mode: API呼び出しは行いません。");
  }

  let completed = 0;
  for (const job of jobs) {
    const outPath = sceneOutputPath(job.heroine.id, job.plan.day);
    if (!FORCE && fs.existsSync(outPath)) {
      completed += 1;
      console.log(`[skip ${completed}/${jobs.length}] ${outPath}`);
      continue;
    }

    const prompt = buildPrompt(job.heroine, job.plan);

    if (DRY_RUN) {
      completed += 1;
      console.log(`[dry ${completed}/${jobs.length}] ${outPath}`);
      continue;
    }

    const imageBytes = await requestImageFromGemini(job.heroine.refImage, prompt);
    fs.writeFileSync(outPath, imageBytes);

    completed += 1;
    console.log(`[done ${completed}/${jobs.length}] ${outPath}`);
    await sleep(650);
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
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const text = await response.text();
        throw new Error(`Gemini API ${response.status}: ${text}`);
      }

      const json = await response.json();
      const imageData = extractImageBase64(json);
      if (!imageData) {
        throw new Error(`画像データが返りませんでした: ${JSON.stringify(json).slice(0, 450)}...`);
      }

      return Buffer.from(imageData, "base64");
    } catch (error) {
      lastError = error;
      const waitMs = 1100 * attempt;
      console.warn(`request retry ${attempt}/3: ${error.message}`);
      await sleep(waitMs);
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

function buildPrompt(heroine, plan) {
  const canonicalScene = getCanonicalScene(heroine.id, plan.day);
  const sceneTitle = canonicalScene?.title || plan.title;
  const sceneSituation = canonicalScene?.situation || plan.situation;
  const sceneStory = canonicalScene?.story || "";
  const keywords = heroine.personalityKeywords.join("、");
  const overrideKey = `${heroine.id}-${plan.day}`;
  const sceneOverrideRaw = SCENE_OVERRIDES[overrideKey] || null;
  const sceneOverride = Array.isArray(sceneOverrideRaw) ? sceneOverrideRaw : null;
  const storyBeat = getRouteStoryBeat(heroine.id, plan.day);
  return [
    "日本の恋愛シミュレーションゲーム用のシーンイラストを生成してください。",
    "NanoBananaPro品質を意識した、高品質アニメ調の仕上がりにしてください。",
    `ヒロイン名: ${heroine.name}`,
    `ヒロイン外見の固定要素: ${heroine.faceDescription}`,
    `ヒロイン性格キーワード: ${keywords}`,
    `シーン: Day ${String(plan.day).padStart(2, "0")}「${sceneTitle}」`,
    `場所: ${sceneSituation}`,
    `時間帯: ${plan.time}`,
    `ムード: ${plan.mood}`,
    ...(sceneStory ? [`原作シナリオ本文: ${sceneStory}`] : []),
    ...(storyBeat
      ? [`ルート章: ${storyBeat.label}`, `物語文脈: ${storyBeat.beat}`]
      : []),
    "",
    "要件:",
    "- 参照画像の顔立ちを維持し、同一人物として描写する。",
    "- 16:9 構図、1280x720相当のゲームイベントCG。",
    "- 構図・背景・表情は、原作シナリオ本文に書かれた出来事を最優先で反映する。",
    "- 主人公視点で、ヒロインが画面内で感情を伝える構図。",
    "- 可愛さは維持しつつ、事件・追跡・逃走など緊張シーンではドラマ文脈を優先する。",
    "- 学園恋愛アドベンチャーとして自然な衣装と背景。",
    "- 明るく高品質なアニメ調、健全で可愛い演出にする。",
    "- 過度な露出・性的表現は入れない。",
    "- 文字、ロゴ、透かし、UI、署名は入れない。",
    ...IMAGE_TEXT_BAN_RULES,
    "- 1枚完結で、後日差し替え可能な静止画として使えること。",
    `- 表情ルール: ${heroine.expressionRule}`,
    ...(heroine.id === "minami"
      ? ["- 橘みなみは参照画像がウィンクでも再現せず、必ず両目を開いて描く。"]
      : []),
    ...(sceneOverride
      ? ["", "このシーン専用の追加要件:", ...sceneOverride.map((line) => `- ${line}`)]
      : []),
  ].join("\n");
}

function getRouteStoryBeat(heroineId, day) {
  const beats = ROUTE_STORY_BEATS[heroineId];
  if (!Array.isArray(beats)) {
    return null;
  }
  return beats.find((beat) => day >= beat.start && day <= beat.end) || null;
}

function getCanonicalScene(heroineId, day) {
  return STORY_SCENE_INDEX[`${heroineId}-${day}`] || null;
}

function loadStorySceneIndex() {
  const scriptPath = path.join(__dirname, "script.js");
  if (!fs.existsSync(scriptPath)) {
    return {};
  }

  try {
    const source = fs.readFileSync(scriptPath, "utf8");
    const marker = "let state = loadState();";
    const cut = source.indexOf(marker);
    if (cut === -1) {
      console.warn("script.js からシーン定義ブロックを抽出できませんでした。");
      return {};
    }

    const constantsBlock = source.slice(0, cut);
    const exportCode = `
globalThis.__SCENE_EXPORT__ = {
  ACTIVE_SCENARIO_ID,
  HEROINES,
  DAY_SCENES,
  HEROINE_SPECIAL,
  SCENARIO_DAY_OVERRIDES,
  SCENARIO_HEROINE_SPECIAL_OVERRIDES
};
`;

    const sandbox = {};
    vm.createContext(sandbox);
    vm.runInContext(`${constantsBlock}\n${exportCode}`, sandbox, { timeout: 3000 });

    const exported = sandbox.__SCENE_EXPORT__;
    if (!exported || !Array.isArray(exported.DAY_SCENES)) {
      return {};
    }

    return buildStorySceneIndex(exported);
  } catch (error) {
    console.warn(`script.js 由来のシーン読込に失敗したため汎用文脈にフォールバックします: ${error.message}`);
    return {};
  }
}

function buildStorySceneIndex(data) {
  const scenarioId = data.ACTIVE_SCENARIO_ID;
  const baseScenes = Array.isArray(data.DAY_SCENES) ? data.DAY_SCENES : [];
  const defaultSpecialByHeroine = data.HEROINE_SPECIAL || {};
  const dayOverridesByScenario = data.SCENARIO_DAY_OVERRIDES || {};
  const heroineOverridesByScenario = data.SCENARIO_HEROINE_SPECIAL_OVERRIDES || {};
  const scenarioDayOverrides = dayOverridesByScenario[scenarioId] || {};
  const scenarioHeroineOverrides = heroineOverridesByScenario[scenarioId] || {};
  const heroineMetaById = new Map((data.HEROINES || []).map((heroine) => [heroine.id, heroine]));

  const index = {};
  for (const heroine of HEROINES) {
    const heroineMeta = heroineMetaById.get(heroine.id) || {};
    for (const plan of DAY_PLAN) {
      const day = plan.day;
      const base = {
        ...(baseScenes[day - 1] || {}),
        ...(scenarioDayOverrides[day] || {}),
      };
      const defaultSpecial = defaultSpecialByHeroine[heroine.id]
        ? defaultSpecialByHeroine[heroine.id][day]
        : null;
      const scenarioSpecial = scenarioHeroineOverrides[heroine.id]
        ? scenarioHeroineOverrides[heroine.id][day]
        : null;
      const special = scenarioSpecial || defaultSpecial;

      const scene = {
        title: special?.title || base.title || plan.title,
        situation: special?.situation || base.situation || plan.situation,
        story: interpolateStoryTemplate(special?.story || base.story || "", heroineMeta),
      };
      index[`${heroine.id}-${day}`] = scene;
    }
  }

  return index;
}

function interpolateStoryTemplate(template, heroine) {
  return String(template || "")
    .replaceAll("{hero}", heroine?.name || "")
    .replaceAll("{focus}", heroine?.focus || "")
    .replaceAll("{dream}", heroine?.dream || "")
    .replaceAll("{style}", heroine?.style || "");
}

function ensureSceneDirectories() {
  for (const heroine of HEROINES) {
    const dir = path.join("assets", "scenes", heroine.id);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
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

function sceneOutputPath(heroineId, day) {
  const dd = String(day).padStart(2, "0");
  return path.join("assets", "scenes", heroineId, `day-${dd}.png`);
}

function parseDayArg(value) {
  if (!value) {
    return null;
  }

  const day = Number(value);
  if (!Number.isInteger(day) || day < 1 || day > 30) {
    console.error("--day は 1-30 の整数を指定してください。");
    process.exit(1);
  }
  return day;
}

function parseBoundedDayArg(value, argName, defaultValue) {
  if (!value) {
    return defaultValue;
  }

  const day = Number(value);
  if (!Number.isInteger(day) || day < 1 || day > 30) {
    console.error(`${argName} は 1-30 の整数を指定してください。`);
    process.exit(1);
  }
  return day;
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
    // Keep the requested fixed model name and treat NanoBanana aliases as equivalent.
    return "gemini-3-pro-image-preview";
  }
  if (normalized === "gemini-image-pro-3") {
    return "gemini-3-pro-image-preview";
  }
  return model;
}

main();
