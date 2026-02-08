"use strict";

const ACTIVE_SCENARIO_ID = "ver2";
const SCENARIO_DISPLAY_NAMES = {
  ver2: "ver2 ラストクォーター編",
};
const SAVE_KEY = `tokimeki-story-route-${ACTIVE_SCENARIO_ID}`;
const BGM_PREF_KEY = "tokimeki-bgm-enabled-v1";
const MAX_DAY = 30;
const DEFAULT_DAILY_BGM_PATH = "sound/sound01.mp3";
const ROUTE_DAILY_BGM_PATHS = {
  minami: "sound/tachibana_minami_bgm.mp3",
  aoi: "sound/shiraishi_aoi_bgm.mp3",
  sakura: "sound/kurokawa_sakura_bgm.mp3",
};
const HAPPY_END_BGM_PATH = "sound/happyend.mp3";
const BAD_END_BGM_PATH = "sound/badend.mp3";
const NEXT_MOVIE_BGM_PATH = "sound/next_movie.mp3";
const BGM_VOLUME = 0.34;
const TAP_SFX_ENVELOPE_GAIN = 0.08;
const TAP_SFX_INTERVAL_SEC = 0.045;
const OPENING_MOVIE_PATH = "movies/opening_movie.mp4";
const OPENING_AUTOSTART_FALLBACK_MS = 6500;
const OPENING_MAX_SHOW_MS = 9000;
const DEFAULT_ENDING_RULE = {
  happyScoreThreshold: 68,
  happyAffectionThreshold: 82,
  happyTensionThreshold: 45,
  happyTitleSuffix: "ハッピーエンド",
  badTitleSuffix: "バッドエンド",
  happyTextTemplate:
    "{hero}はあなたの想いに応え、卒業式のあとで恋人として歩き出すことを選んだ。親密度が高く、緊張を乗り越えた30日間の結末。",
  badTextTemplate:
    "{hero}への想いは残ったまま、ふたりの歩幅は最後まで揃わなかった。親密度や緊張度のバランスを調整して、もう一度ルートに挑戦しよう。",
};
const SCENARIO_ENDING_RULE_OVERRIDES = {
  ver2: {
    happyScoreThreshold: 72,
    happyAffectionThreshold: 86,
    happyTensionThreshold: 40,
    happyTitleSuffix: "トゥルーエンド",
    badTitleSuffix: "ビターエンド",
    happyTextTemplate:
      "{hero}は卒業式後の中庭で深く頷き、あなたと同じ未来を選んだ。進路の迷いも不安も越えて、三年生最後の30日が本当の約束に変わった。",
    badTextTemplate:
      "{hero}との想いは確かにあったのに、卒業のタイミングで言葉が足りなかった。進路と気持ちの両方に向き合って、もう一度この30日をやり直そう。",
  },
};
const MEMORY_FOCUS_INTERVAL_MS = 1700;
const ENDING_STINGER_DELAY_MS = 22000;
const ENDING_STINGER_IMAGE_PATH = "assets/endings/teaser-man.png";
const CHOICE_OUTCOME_PLUS = "plus";
const CHOICE_OUTCOME_MINUS = "minus";
const MIN_GAUGE_DELTA = 2;
const ROUTE_FLAG_MIN = 0;
const ROUTE_FLAG_MAX = 12;

const HEROINES = [
  {
    id: "minami",
    name: "橘 みなみ",
    routeTag: "SPORTY ROUTE",
    catchCopy: "太陽みたいな笑顔で、まっすぐ距離を縮めるスポーツ少女。",
    focus: "全力",
    dream: "全国大会で優勝すること",
    style: "明るくて直球",
    pickerFace: "assets/characters/minami-picker.png",
    face: "assets/characters/minami-face.png",
  },
  {
    id: "aoi",
    name: "白石 あおい",
    routeTag: "SMART ROUTE",
    catchCopy: "静かな言葉の奥に、本気の想いを隠した優等生。",
    focus: "探究",
    dream: "好きな分野を研究できる大学へ進むこと",
    style: "落ち着いて丁寧",
    pickerFace: "assets/characters/aoi-picker.png",
    face: "assets/characters/aoi-face.png",
  },
  {
    id: "sakura",
    name: "黒川 さくら",
    routeTag: "ART ROUTE",
    catchCopy: "感性で世界を彩る、表現に生きるクリエイター気質。",
    focus: "表現",
    dream: "文化祭ステージを最高の景色にすること",
    style: "感性豊かで繊細",
    pickerFace: "assets/characters/sakura-picker.png",
    face: "assets/characters/sakura-face.png",
  },
];

const DAY_SCENES = [
  {
    situation: "新学期",
    title: "春の始業ベル",
    story: "校門の前で{hero}と肩がぶつかる。新しいクラス表を見ながら、今日の空気が少しだけ特別に感じた。",
    choices: [
      { text: "まっすぐ挨拶して歩幅を合わせる", affection: 6, tension: -3, reaction: "{hero}は驚いたあと、ふっと笑って隣を歩いてくれた。" },
      { text: "軽く冗談を言って場をほぐす", affection: 3, tension: 1, reaction: "{hero}は小さく笑い、あなたとの会話を受け入れた。" },
    ],
  },
  {
    situation: "教室",
    title: "朝のホームルーム",
    story: "席替えの後、{hero}はあなたの近くの席になった。先生の話より、となりの気配が気になる。",
    choices: [
      { text: "授業ノートを見せて話題を作る", affection: 5, tension: -1, reaction: "{hero}は「助かる」と言ってページを覗き込んだ。" },
      { text: "何も言わず様子をうかがう", affection: 1, tension: -2, reaction: "{hero}は気づいていたようだが、まだ距離は遠いままだった。" },
    ],
  },
  {
    situation: "昼休み",
    title: "中庭のベンチ",
    story: "中庭のベンチで{hero}がひとり。風に揺れる髪を見ていると、声をかけるタイミングを迷う。",
    choices: [
      { text: "隣に座って今日のことを聞く", affection: 5, tension: 0, reaction: "{hero}は頷きながら、少しずつ本音を話してくれた。" },
      { text: "飲み物だけ渡して立ち去る", affection: 2, tension: -2, reaction: "{hero}は意外そうに笑って、手を振ってくれた。" },
    ],
  },
  {
    situation: "放課後",
    title: "図書室の静寂",
    story: "放課後の図書室。{hero}は窓際でページをめくり、夕日が机に長い影を落としている。",
    choices: [
      { text: "同じ本を探して話しかける", affection: 6, tension: 1, reaction: "{hero}は少し照れながらも、好きな本の話を続けてくれた。" },
      { text: "静かに隣で勉強する", affection: 3, tension: -1, reaction: "{hero}はあなたの存在を心地よく受け止めていた。" },
    ],
  },
  {
    situation: "寄り道",
    title: "商店街の夕方",
    story: "帰り道、商店街の甘い匂いに足が止まる。{hero}も同じ店を見ていた。",
    choices: [
      { text: "二人分買って半分こする", affection: 6, tension: -2, reaction: "{hero}は笑って受け取り、「また来よう」と言った。" },
      { text: "おすすめだけ教えて先に帰る", affection: 2, tension: -1, reaction: "{hero}は名残惜しそうに手を振った。" },
    ],
  },
  {
    situation: "雨の日",
    title: "バス停の相合い傘",
    story: "突然の雨。バス停の屋根は狭く、{hero}との距離が思ったより近い。",
    choices: [
      { text: "傘に入れて一緒に走る", affection: 6, tension: 2, reaction: "{hero}は息を切らしながらも、楽しそうに笑った。" },
      { text: "自分は濡れて傘を譲る", affection: 4, tension: -1, reaction: "{hero}は申し訳なさそうにしつつ、あなたを気遣った。" },
    ],
  },
  {
    situation: "休日",
    title: "駅前カフェ",
    story: "休日の午後、駅前カフェで偶然{hero}と出会う。静かなBGMが会話を後押しする。",
    choices: [
      { text: "相席をお願いしてゆっくり話す", affection: 5, tension: -1, reaction: "{hero}はカップを置き、あなたの話に耳を傾けた。" },
      { text: "テイクアウトを差し入れして別れる", affection: 3, tension: -2, reaction: "{hero}は少し驚いた顔で、丁寧に礼を言った。" },
    ],
  },
  {
    situation: "試験前",
    title: "中間テスト前夜",
    story: "テスト前の空気で、廊下も少し張りつめている。{hero}はノートを抱え、いつもより真剣だ。",
    choices: [
      { text: "勉強の計画を一緒に立てる", affection: 5, tension: -2, reaction: "{hero}は安心した表情で、「一緒なら頑張れる」と言った。" },
      { text: "気合いの一言だけ伝える", affection: 2, tension: 1, reaction: "{hero}は笑って頷いたが、まだ集中は切れていないようだ。" },
    ],
  },
  {
    situation: "夕焼け",
    title: "屋上で深呼吸",
    story: "夕焼けの屋上。{hero}はフェンスにもたれて空を見上げている。言葉にしない時間が続いた。",
    choices: [
      { text: "将来の夢について聞いてみる", affection: 6, tension: 0, reaction: "{hero}は少し迷ってから、自分の夢を語ってくれた。" },
      { text: "並んで夕日を見るだけにする", affection: 3, tension: -2, reaction: "{hero}は穏やかに笑い、沈黙を共有した。" },
    ],
  },
  {
    situation: "夜",
    title: "メッセージの通知",
    story: "夜、スマホに{hero}からメッセージ。何気ない一言なのに、心拍だけが速くなる。",
    choices: [
      { text: "丁寧に長文で返す", affection: 5, tension: 1, reaction: "{hero}からすぐ返信が来て、会話は深夜まで続いた。" },
      { text: "短く返して明日に繋げる", affection: 3, tension: -1, reaction: "{hero}は「明日話そう」と優しいスタンプを送ってきた。" },
    ],
  },
  {
    situation: "放課後",
    title: "体育館裏の作戦会議",
    story: "行事の準備当番で、{hero}と二人きりになる。段取りを決めるだけのはずが、会話は私的な話へ。",
    choices: [
      { text: "自分の失敗談を話して笑わせる", affection: 4, tension: -2, reaction: "{hero}は声を立てて笑い、肩の力が抜けた。" },
      { text: "効率重視で作業を進める", affection: 2, tension: -1, reaction: "{hero}は頼もしさを感じていたが、距離はそのままだった。" },
    ],
  },
  {
    situation: "休日",
    title: "水族館の青い光",
    story: "休日の水族館。青い水槽の前で{hero}の横顔が揺れて見える。",
    choices: [
      { text: "一緒に写真を撮る", affection: 6, tension: 1, reaction: "{hero}は少し照れながら、同じフレームに入ってくれた。" },
      { text: "好きな展示を任せてついていく", affection: 4, tension: -2, reaction: "{hero}は嬉しそうに、次の展示へあなたを案内した。" },
    ],
  },
  {
    situation: "日常",
    title: "学食で同じメニュー",
    story: "学食で{hero}と同じメニューを選ぶ。些細な偶然が、特別な合図に思えた。",
    choices: [
      { text: "味の感想を言い合う", affection: 5, tension: -1, reaction: "{hero}は「好みが近いね」と笑った。" },
      { text: "黙って食べる時間を楽しむ", affection: 2, tension: -2, reaction: "{hero}は静かな空気を悪くないと感じているようだった。" },
    ],
  },
  {
    situation: "朝",
    title: "早朝の校庭",
    story: "まだ人の少ない朝の校庭で{hero}に会う。吐く息が白く、空は高い。",
    choices: [
      { text: "一緒に軽く体を動かす", affection: 5, tension: 0, reaction: "{hero}は驚きつつも、楽しそうに合わせてくれた。" },
      { text: "温かい飲み物を差し入れる", affection: 4, tension: -2, reaction: "{hero}は手のひらを温めながら礼を言った。" },
    ],
  },
  {
    situation: "午後",
    title: "雨上がりの渡り廊下",
    story: "雨上がりの光が床に反射する。{hero}の靴音だけが静かに響く。",
    choices: [
      { text: "歩調を合わせて並んで歩く", affection: 5, tension: -1, reaction: "{hero}は自然に歩幅を合わせ、会話が弾んだ。" },
      { text: "先に行って待っている", affection: 2, tension: -1, reaction: "{hero}は追いついたあと、少しだけ不満そうに笑った。" },
    ],
  },
  {
    situation: "イベント",
    title: "体育祭当日",
    story: "歓声が響くグラウンド。{hero}はいつも以上に集中した目をしている。",
    choices: [
      { text: "全力で応援し、終わったら労う", affection: 7, tension: 1, reaction: "{hero}は汗を拭いながら、あなたをまっすぐ見つめた。" },
      { text: "裏方に回って支える", affection: 4, tension: -1, reaction: "{hero}は終わったあと「見えてたよ」と微笑んだ。" },
    ],
  },
  {
    situation: "夕方",
    title: "コンビニ前の立ち話",
    story: "コンビニの前で{hero}と鉢合わせ。買い物袋を持ったまま、気づけば長話になっていた。",
    choices: [
      { text: "次の休みの予定を聞く", affection: 5, tension: 2, reaction: "{hero}は少し考えてから、前向きに予定を教えてくれた。" },
      { text: "今日の感謝だけ伝える", affection: 3, tension: -1, reaction: "{hero}は優しい目で頷き、次の会話を期待しているようだった。" },
    ],
  },
  {
    situation: "放課後",
    title: "音楽室の残響",
    story: "放課後の音楽室から、{hero}の気配。扉の向こうは日常より少しだけドラマチックだ。",
    choices: [
      { text: "中に入って感想を伝える", affection: 6, tension: 1, reaction: "{hero}は照れたように笑い、もう一度聴かせてくれた。" },
      { text: "扉越しに一言だけ残す", affection: 3, tension: -2, reaction: "{hero}は扉の向こうで「ありがとう」と小さく返した。" },
    ],
  },
  {
    situation: "ハプニング",
    title: "保健室の静かな午後",
    story: "{hero}が少し体調を崩して保健室へ。いつもより弱い表情に、胸がざわつく。",
    choices: [
      { text: "無理しないでと優しく伝える", affection: 6, tension: -2, reaction: "{hero}は安心したように目を閉じ、あなたの言葉を受け止めた。" },
      { text: "必要なものを買ってきて渡す", affection: 4, tension: -1, reaction: "{hero}は驚きつつ、嬉しそうに受け取った。" },
    ],
  },
  {
    situation: "夜景",
    title: "歩道橋の星空",
    story: "帰り道の歩道橋。見上げた空には小さな星。{hero}はいつもより言葉が少ない。",
    choices: [
      { text: "手すり越しに同じ空を見上げる", affection: 5, tension: -2, reaction: "{hero}は「こういう時間、好き」と小さく呟いた。" },
      { text: "思い切って気持ちに近い言葉を言う", affection: 7, tension: 2, reaction: "{hero}は目を見開いたあと、頬を赤くして頷いた。" },
    ],
  },
  {
    situation: "試験後",
    title: "模試の結果発表",
    story: "模試の結果が返却される日。{hero}は深呼吸して封筒を開いた。",
    choices: [
      { text: "結果に関係なく努力を称える", affection: 5, tension: -2, reaction: "{hero}は「その言葉が一番嬉しい」と笑った。" },
      { text: "次の目標を具体的に提案する", affection: 4, tension: 0, reaction: "{hero}は真剣にメモを取り、前向きな顔になった。" },
    ],
  },
  {
    situation: "休日",
    title: "本屋での寄り道デート",
    story: "駅ビルの本屋で{hero}と待ち合わせ。選ぶ本には、その人らしさが出る。",
    choices: [
      { text: "おすすめを交換して読み合う約束をする", affection: 6, tension: 0, reaction: "{hero}は表紙を抱えながら、楽しそうに頷いた。" },
      { text: "静かに同じ棚を眺める", affection: 3, tension: -2, reaction: "{hero}は時々あなたを見て、柔らかく笑った。" },
    ],
  },
  {
    situation: "夕方",
    title: "喫茶店の作戦会議",
    story: "喫茶店の窓際で{hero}と将来の話。カップの湯気が、言葉の間をゆっくり埋める。",
    choices: [
      { text: "自分の弱さも含めて本音を話す", affection: 7, tension: 1, reaction: "{hero}は真剣な表情で最後まで聞いてくれた。" },
      { text: "明るい未来の話だけをする", affection: 4, tension: -1, reaction: "{hero}は笑っていたが、どこか物足りなそうだった。" },
    ],
  },
  {
    situation: "文化祭",
    title: "本番ステージの光",
    story: "文化祭の本番。{hero}が立つステージは、眩しいライトで満ちていた。",
    choices: [
      { text: "観客席から全力でエールを送る", affection: 7, tension: 0, reaction: "{hero}は本番後、真っ先にあなたを探していた。" },
      { text: "舞台裏で支えることに徹する", affection: 5, tension: -1, reaction: "{hero}は終演後に深く頭を下げ、感謝を伝えた。" },
    ],
  },
  {
    situation: "夜",
    title: "打ち上げ帰りの並木道",
    story: "打ち上げ帰り、街灯の下で{hero}と二人になる。笑い声が遠のき、空気が変わる。",
    choices: [
      { text: "今日一番素敵だった瞬間を伝える", affection: 6, tension: 1, reaction: "{hero}は目を伏せてから、「覚えててくれたんだ」と微笑んだ。" },
      { text: "軽く手を振って別れる", affection: 2, tension: -2, reaction: "{hero}は少し寂しそうにしながらも、笑顔で見送った。" },
    ],
  },
  {
    situation: "進路",
    title: "願書提出の日",
    story: "進路指導室の前。{hero}は大事そうに書類を抱え、未来を選ぶ瞬間に立っている。",
    choices: [
      { text: "背中を押す言葉を真剣に伝える", affection: 6, tension: -1, reaction: "{hero}は力強く頷き、「行ってくる」と歩き出した。" },
      { text: "黙って見守る", affection: 2, tension: -2, reaction: "{hero}は振り返り、あなたの視線に少し安心した。" },
    ],
  },
  {
    situation: "冬",
    title: "初雪の駅前",
    story: "駅前に初雪が舞う。{hero}の肩にも白い粒が積もり、息が白く溶ける。",
    choices: [
      { text: "手袋を片方貸して歩く", affection: 6, tension: 1, reaction: "{hero}は照れながら手袋を受け取り、歩幅を近づけた。" },
      { text: "温かい飲み物を買って渡す", affection: 4, tension: -1, reaction: "{hero}は缶を抱えて、嬉しそうに息をついた。" },
    ],
  },
  {
    situation: "思い出",
    title: "卒業アルバム撮影",
    story: "アルバム撮影の日。{hero}はカメラの前で少し緊張している。",
    choices: [
      { text: "自然な笑顔を引き出す一言をかける", affection: 6, tension: -2, reaction: "{hero}はふっと表情を緩め、最高の一枚になった。" },
      { text: "撮影後に写真を見せ合う約束をする", affection: 4, tension: -1, reaction: "{hero}は「絶対見せる」と笑ってくれた。" },
    ],
  },
  {
    situation: "前日",
    title: "卒業式前夜",
    story: "卒業式前夜。{hero}から届いた短いメッセージに、明日への予感が滲んでいた。",
    choices: [
      { text: "明日、ちゃんと話したいと伝える", affection: 7, tension: 2, reaction: "{hero}は少し間を置いて、「私も」と返信した。" },
      { text: "ありがとうだけ伝えて眠る", affection: 3, tension: -1, reaction: "{hero}は優しいスタンプを送り、会話を締めくくった。" },
    ],
  },
  {
    situation: "卒業式",
    title: "最後のチャイム",
    story: "卒業式のあと、中庭で{hero}と向き合う。30日間の積み重ねが、沈黙の向こうで答えを待っている。",
    choices: [
      { text: "真正面から想いを伝える", affection: 8, tension: 2, reaction: "{hero}は胸に手を当て、ゆっくりとあなたの言葉を受け止めた。" },
      { text: "これからも隣にいたいと告げる", affection: 6, tension: -1, reaction: "{hero}は目を細め、静かに頷いた。" },
    ],
  },
];

const HEROINE_SPECIAL = {
  minami: {
    1: {
      title: "全力スマイルとの出会い",
      story: "朝練帰りの{hero}は、まだ息を弾ませながら「同じクラスだね！」と声をかけてきた。最初から距離感が近い。",
    },
    6: {
      title: "雨でも止まらない人",
      story: "雨で部活が中止になっても、{hero}は校舎の軒下でフォーム確認を続けていた。{focus}への姿勢はぶれない。",
    },
    16: {
      title: "体育祭リレー",
      story: "{hero}はアンカーでバトンを受け取り、最後まで全力で駆け抜けた。ゴール後、真っ先にあなたを探していた。",
    },
    24: {
      title: "文化祭ステージ応援",
      story: "文化祭のステージで{hero}は応援パフォーマンスを披露。緊張した顔から一転、観客を巻き込む笑顔を見せた。",
    },
    30: {
      title: "グラウンドの約束",
      story: "卒業式後、空いたグラウンドで{hero}が振り返る。「次の試合も、あなたに見ていてほしい」その言葉は告白そのものだった。",
    },
  },
  aoi: {
    1: {
      title: "図書室の優等生",
      story: "朝の図書室で{hero}に出会う。整ったノートと静かな視線。近寄りがたいのに、不思議と惹かれた。",
    },
    8: {
      title: "テスト勉強の夜",
      story: "{hero}は苦手単元に悩んでいたが、あなたの提案で勉強計画を整理すると、表情が少し柔らかくなった。",
    },
    21: {
      title: "模試の結果",
      story: "{hero}は上位の結果を取ったのに、満足していない。「もっと先を見たい」と小さく呟いた。",
    },
    26: {
      title: "進路室の前で",
      story: "願書提出の前、{hero}は深呼吸を繰り返していた。あなたが「大丈夫」と言うと、強く頷いて前を向いた。",
    },
    30: {
      title: "図書室で交わす言葉",
      story: "卒業式後の図書室。{hero}は本を閉じ、「あなたと話す時間が、一番自分らしくいられた」と告げた。",
    },
  },
  sakura: {
    1: {
      title: "ステージ裏での挨拶",
      story: "放課後の講堂で{hero}が照明チェックをしていた。「新しい人の感性、ちょっと気になるかも」そう言って笑った。",
    },
    18: {
      title: "音楽室のリハーサル",
      story: "{hero}は本番前のリハで納得いかず、何度もやり直していた。妥協しない姿勢が痛いほど伝わってくる。",
    },
    24: {
      title: "文化祭の主役",
      story: "{hero}のステージは大成功。終演後の袖で「怖かったけど、あなたの顔を見たら落ち着いた」と囁いた。",
    },
    25: {
      title: "余韻の帰り道",
      story: "打ち上げ帰り、{hero}は夜風の中で立ち止まり、「終わるって、少し寂しいね」と本音を零した。",
    },
    30: {
      title: "ラストシーンの告白",
      story: "卒業式の中庭。{hero}は深呼吸して、「次の舞台も、あなたに見ていてほしい。隣で」とはっきり告げた。",
    },
  },
};

const SCENARIO_DAY_OVERRIDES = {
  ver2: {
    1: {
      situation: "始業日",
      title: "三年生の春、再会",
      story: "三年生最初の朝、校門で{hero}と目が合う。残り一年という言葉が、思ったより現実味を帯びていた。",
    },
    2: {
      situation: "教室",
      title: "進路希望調査の配布",
      story: "ホームルームで進路希望調査が配られる。{hero}は空欄を見つめ、ペン先を止めたまま深く考えていた。",
    },
    3: {
      situation: "昼休み",
      title: "中庭で進路相談",
      story: "中庭のベンチで{hero}と昼食。将来の話を切り出すたび、風の音だけが少し大きく聞こえる。",
    },
    4: {
      situation: "放課後",
      title: "図書準備室の並走",
      story: "放課後の図書準備室で{hero}と課題を進める。黙々とページをめくる時間が、不思議と心地いい。",
    },
    5: {
      situation: "寄り道",
      title: "商店街の文具店",
      story: "帰り道、商店街の文具店で{hero}と鉢合わせる。受験用のノートを選ぶ横顔は、いつもより真剣だった。",
    },
    6: {
      situation: "雨の日",
      title: "雨宿りとランニングノート",
      story: "突然の雨でバス停に駆け込む。{hero}は濡れた髪を拭いながら、明日の予定を書いたノートを見せてくれた。",
    },
    7: {
      situation: "休日",
      title: "駅前カフェの課題会",
      story: "休日の駅前カフェで{hero}と課題を持ち寄る。勉強の合間に交わす雑談が、距離を一段近づけた。",
    },
    8: {
      situation: "試験前",
      title: "模試対策ミーティング",
      story: "廊下には模試前の緊張感。{hero}は計画表を握りしめ、うまく回るかどうかを不安そうに口にした。",
    },
    9: {
      situation: "夕焼け",
      title: "屋上で将来宣言",
      story: "夕焼けの屋上で{hero}がぽつりと夢を語る。冗談で済ませない声に、こちらも姿勢を正した。",
    },
    10: {
      situation: "夜",
      title: "遅い時間の通話",
      story: "夜、{hero}から通話がかかってくる。明日の不安を言葉にするたび、少しずつ呼吸が整っていった。",
    },
    11: {
      situation: "放課後",
      title: "進路面談の作戦会議",
      story: "進路面談を前に、{hero}と提出書類を見直す。付箋だらけのノートに、ここまでの努力が詰まっていた。",
    },
    12: {
      situation: "休日",
      title: "水族館で息抜き",
      story: "休日の水族館で{hero}と待ち合わせ。青い光に照らされながら、勉強以外の話をゆっくりした。",
    },
    13: {
      situation: "日常",
      title: "学食で志望校トーク",
      story: "学食で偶然同じメニューを取る。{hero}はパンフレットを取り出し、志望校の話題を少し照れながら共有した。",
    },
    14: {
      situation: "朝",
      title: "早朝のランニングコース",
      story: "まだ冷たい空気の朝、校庭で{hero}と会う。眠気より先に、今日をちゃんと走り切ろうという気持ちが湧いた。",
    },
    15: {
      situation: "午後",
      title: "雨上がりの渡り廊下",
      story: "雨上がりの渡り廊下に光が差す。{hero}は濡れた手すりを見つめながら、最近の迷いを打ち明けた。",
    },
    16: {
      situation: "イベント",
      title: "体育祭、最後の全力",
      story: "三年生最後の体育祭。{hero}は歓声のなかで集中を研ぎ澄ませ、スタート位置についた。",
    },
    17: {
      situation: "夕方",
      title: "コンビニ前で時間割",
      story: "コンビニ前で{hero}と立ち話。受験勉強と学校行事、どちらも捨てない時間割をふたりで考えた。",
    },
    18: {
      situation: "放課後",
      title: "音楽室の最終リハ",
      story: "放課後の音楽室に、{hero}の音が残る。文化祭直前の空気は張りつめていて、言葉より視線が多くなる。",
    },
    19: {
      situation: "ハプニング",
      title: "保健室で弱音",
      story: "{hero}が軽い体調不良で保健室へ。いつも強い人の弱音を聞いて、守りたい気持ちがはっきりした。",
    },
    20: {
      situation: "夜景",
      title: "歩道橋の約束",
      story: "帰り道の歩道橋で星を見上げる。{hero}は未来の話をしながら、まだ言えない本音を飲み込んだ。",
    },
    21: {
      situation: "試験後",
      title: "模試結果と本音",
      story: "模試結果の返却日。{hero}は封筒を開く前に小さく息を吐き、結果より次の行動を気にしていた。",
    },
    22: {
      situation: "休日",
      title: "本屋で願書の資料探し",
      story: "駅ビルの本屋で{hero}と資料探し。棚の前で同じ本を手に取り、思わず顔を見合わせて笑った。",
    },
    23: {
      situation: "夕方",
      title: "喫茶店で未来設計",
      story: "喫茶店の窓際で{hero}と将来設計を話し合う。夢だけでなく、現実的な段取りまで共有できた。",
    },
    24: {
      situation: "文化祭",
      title: "三年生最後の舞台",
      story: "文化祭当日、{hero}がステージに立つ。ここまで積み重ねた準備が、ライトの下で一気に花開いた。",
    },
    25: {
      situation: "夜",
      title: "打ち上げ帰りの本音",
      story: "打ち上げ帰り、街灯の下で{hero}と歩く。終わりが近いからこそ、今の気持ちを曖昧にできなかった。",
    },
    26: {
      situation: "進路",
      title: "願書提出の朝",
      story: "願書提出の日。{hero}は封筒を抱えたまま何度も深呼吸し、最後にあなたの顔を見て頷いた。",
    },
    27: {
      situation: "冬",
      title: "初雪と合格祈願",
      story: "初雪の駅前で{hero}と肩を並べる。冷えた手を温めながら、ふたりで合格祈願の約束をした。",
    },
    28: {
      situation: "思い出",
      title: "卒業アルバム撮影会",
      story: "卒業アルバム撮影の日。{hero}は笑顔を作りながら、写真が未来に残る意味を静かに噛みしめていた。",
    },
    29: {
      situation: "前日",
      title: "卒業式前夜のメッセージ",
      story: "卒業式前夜、{hero}から短いメッセージが届く。簡単な言葉なのに、明日の重みが伝わってきた。",
    },
    30: {
      situation: "卒業式",
      title: "答え合わせの中庭",
      story: "卒業式のあと、中庭で{hero}と向き合う。三年生最後の30日で重ねた答えを、いま言葉にする時が来た。",
    },
  },
};

const SCENARIO_HEROINE_SPECIAL_OVERRIDES = {
  ver2: {
    minami: {
      1: {
        situation: "雨の現場",
        title: "最悪の出会い",
        story: "通学路の裏通りで傷害事件が起き、遺留品からあなたの指紋が検出された。{hero}は冷たい目で『説明して』と言い、警戒を崩さない。",
        choices: [
          {
            outcome: CHOICE_OUTCOME_PLUS,
            text: "現場にいた理由と指紋が付いた経緯を最初から全部話す",
            affection: 5,
            tension: 2,
            reaction: "{hero}は疑いを解かないままも、記録する手だけは止めなかった。",
            routeEffects: { trust: 2, suspicion: -1, clue: 1 },
          },
          {
            outcome: CHOICE_OUTCOME_MINUS,
            text: "何も言わず、弁護士が来るまで黙秘する",
            affection: 3,
            tension: 2,
            reaction: "{hero}は『それが答えなら、そう記録する』と距離を取った。",
            routeEffects: { trust: -1, suspicion: 2 },
          },
        ],
      },
      2: {
        situation: "取調室",
        title: "取り調べ室の心拍",
        story: "{hero}は机に温かい飲み物を置き、声を潜めて『敵じゃない。けど証拠は必要』と告げる。監視カメラ映像の時刻に不自然な空白があった。",
        choices: [
          {
            outcome: CHOICE_OUTCOME_PLUS,
            text: "映像の時刻ズレをデータで指摘し、偽装の可能性を示す",
            affection: 5,
            tension: 2,
            reaction: "{hero}は短く頷き、『その線で再確認する』と即座に動いた。",
            routeEffects: { trust: 1, suspicion: -1, clue: 1 },
          },
          {
            outcome: CHOICE_OUTCOME_MINUS,
            text: "感情的に無実だけを訴え、分析を後回しにする",
            affection: 3,
            tension: 2,
            reaction: "{hero}は視線を落とし、『気持ちは分かるけど、それだけじゃ守れない』と返した。",
            routeEffects: { suspicion: 1 },
          },
        ],
      },
      3: {
        situation: "捜査本部",
        title: "偽装痕の発見",
        story: "証拠写真を並べると、犯人が見せたい痕跡だけが不自然に整っている。{hero}はあなたに資料整理を任せ、作戦ボードの隣に立った。",
        choices: [
          {
            outcome: CHOICE_OUTCOME_PLUS,
            text: "痕跡の順序を時系列で組み直し、『作られた証拠』を可視化する",
            affection: 5,
            tension: 2,
            reaction: "{hero}は『これで上に説明できる』と初めて安堵の息を漏らした。",
            routeEffects: { trust: 1, suspicion: -1, clue: 2 },
          },
          {
            outcome: CHOICE_OUTCOME_MINUS,
            text: "直感だけで容疑者を決めつける",
            affection: 3,
            tension: 2,
            reaction: "{hero}は首を振り、『推理は感情で飛ばさない』と線を引いた。",
            routeEffects: { trust: -1, suspicion: 1 },
          },
        ],
      },
      4: {
        situation: "聞き込み",
        title: "証言の継ぎ目",
        story: "目撃者の証言には、同じ言い回しが不自然に繰り返されていた。{hero}はあなたに質問順を託し、相手の反応を観察している。",
        choices: [
          {
            outcome: CHOICE_OUTCOME_PLUS,
            text: "穏やかな質問で矛盾を引き出し、録音ログに残す",
            affection: 5,
            tension: 2,
            reaction: "{hero}は小さく笑い、『いい切り込み方』とメモを重ねた。",
            routeEffects: { trust: 1, suspicion: -1, clue: 1 },
          },
          {
            outcome: CHOICE_OUTCOME_MINUS,
            text: "強く追及して証言者を黙らせる",
            affection: 3,
            tension: 2,
            reaction: "{hero}は即座に制止し、『それ以上は逆効果』と肩を引いた。",
            routeEffects: { suspicion: 1 },
          },
        ],
      },
      5: {
        situation: "鑑識室",
        title: "疑いの座標",
        story: "鑑識結果が更新され、あなたの指紋は『二次付着』の可能性が高いと判明する。{hero}は『ここから逆転できる』と声の温度を上げた。",
        choices: [
          {
            outcome: CHOICE_OUTCOME_PLUS,
            text: "遺留品の搬入経路を追い、誰が触れたかを洗い出す",
            affection: 5,
            tension: 2,
            reaction: "{hero}は『先読みされても、こっちが先に追い詰める』と強く頷いた。",
            routeEffects: { trust: 1, suspicion: -1, clue: 2 },
          },
          {
            outcome: CHOICE_OUTCOME_MINUS,
            text: "自分の無実が見えたことで捜査参加をやめる",
            affection: 3,
            tension: 2,
            reaction: "{hero}は『まだ終わってない』と呼び止めたが、声は届かなかった。",
            routeEffects: { trust: -1, suspicion: 1 },
          },
        ],
      },
      6: {
        situation: "深夜の張り込み",
        title: "張り込み、近すぎる距離",
        story: "雨上がりの高架下で張り込み。沈黙の時間に{hero}の緊張だけが増していく。犯人は監視位置まで読んで動いていた。",
        choices: [
          {
            outcome: CHOICE_OUTCOME_PLUS,
            text: "交代のタイミングを提案し、{hero}を休ませる",
            affection: 5,
            tension: 2,
            reaction: "{hero}は意外そうに『…助かる』と言って缶を受け取った。",
            routeEffects: { trust: 1, suspicion: -1, clue: 1 },
          },
          {
            outcome: CHOICE_OUTCOME_MINUS,
            text: "無理に一人で見張り続ける",
            affection: 3,
            tension: 2,
            reaction: "{hero}は不機嫌そうに『勝手はしないで』と背を向けた。",
            routeEffects: { trust: -1, suspicion: 1 },
          },
        ],
      },
      7: {
        situation: "追跡",
        title: "雨の階段",
        story: "急な追跡で濡れた階段を駆け下りる。{hero}が足を取られかけ、手にした資料が宙に舞った。",
        choices: [
          {
            outcome: CHOICE_OUTCOME_PLUS,
            text: "{hero}の腕を掴んで体勢を立て直し、追跡は二人で再開する",
            affection: 6,
            tension: 3,
            reaction: "{hero}は息を整え、『今の借りは現場で返す』と照れ隠しで笑った。",
            routeEffects: { trust: 2, suspicion: -1, clue: 1 },
          },
          {
            outcome: CHOICE_OUTCOME_MINUS,
            text: "資料だけ拾って先に犯人を追う",
            affection: 3,
            tension: 2,
            reaction: "{hero}は追いついた後、『私より証拠を選んだんだ』と冷たく言った。",
            routeEffects: { trust: -2, suspicion: 1 },
          },
        ],
      },
      8: {
        situation: "待機車両",
        title: "沈黙の見張り席",
        story: "張り込み車両の中、{hero}は眠気と緊張で肩を固くしていた。窓の外では容疑者宅の灯りが消えたり点いたりを繰り返す。",
        choices: [
          {
            outcome: CHOICE_OUTCOME_PLUS,
            text: "観測ログを分担し、見落としを防ぐチェック表を作る",
            affection: 5,
            tension: 2,
            reaction: "{hero}は『こういうの、あなた本当に強い』と素直に評価した。",
            routeEffects: { trust: 1, clue: 1 },
          },
          {
            outcome: CHOICE_OUTCOME_MINUS,
            text: "雑談で緊張をごまかし、観測を疎かにする",
            affection: 3,
            tension: 2,
            reaction: "{hero}は会話を切り、『今は仕事に集中して』と視線を戻した。",
            routeEffects: { suspicion: 1 },
          },
        ],
      },
      9: {
        situation: "囮作戦",
        title: "先読みされる動き",
        story: "犯人は捜査側のルートを先読みし、囮の投稿で別方向へ誘導してきた。{hero}は『このタイミングは不自然』と眉をひそめる。",
        choices: [
          {
            outcome: CHOICE_OUTCOME_PLUS,
            text: "投稿時刻と基地局情報を照合し、囮アカウントを割り出す",
            affection: 5,
            tension: 2,
            reaction: "{hero}は机を軽く叩き、『読めた、ここから反転できる』と目を上げた。",
            routeEffects: { trust: 1, suspicion: -1, clue: 2 },
          },
          {
            outcome: CHOICE_OUTCOME_MINUS,
            text: "囮情報を信じて独断で飛び出す",
            affection: 3,
            tension: 2,
            reaction: "{hero}は無線越しに『戻って！』と叫び、現場はさらに混乱した。",
            routeEffects: { trust: -1, suspicion: 1 },
          },
        ],
      },
      10: {
        situation: "高架下",
        title: "敵じゃない証明",
        story: "夜明け前、張り込みを終えた二人は高架下で向き合う。{hero}は『あなたを疑いたくないのに、職務が邪魔をする』と本音を零した。",
        choices: [
          {
            outcome: CHOICE_OUTCOME_PLUS,
            text: "『疑ってもいい。だけど最後は一緒に証明しよう』と伝える",
            affection: 6,
            tension: 3,
            reaction: "{hero}は視線を合わせ、『その言葉、忘れない』と小さく笑った。",
            routeEffects: { trust: 2, suspicion: -1 },
          },
          {
            outcome: CHOICE_OUTCOME_MINUS,
            text: "『もう疑うなら一人でやって』と突き放す",
            affection: 3,
            tension: 2,
            reaction: "{hero}は唇を噛み、『分かった』とだけ返した。",
            routeEffects: { trust: -2, suspicion: 2 },
          },
        ],
      },
      11: {
        situation: "密室現場",
        title: "密室トリックより怖いもの",
        story: "被害者の部屋は内側から施錠され、監視も死角がない。{hero}は『完璧すぎる密室は誰かの意思』と冷静に見渡した。",
        choices: [
          {
            outcome: CHOICE_OUTCOME_PLUS,
            text: "窓枠の傷方向を確認し、内鍵が後から操作された可能性を示す",
            affection: 5,
            tension: 2,
            reaction: "{hero}は『これで“完全密室”は崩せる』と鋭く頷いた。",
            routeEffects: { trust: 1, clue: 2 },
          },
          {
            outcome: CHOICE_OUTCOME_MINUS,
            text: "難解さに押され、直感だけで犯人像を語る",
            affection: 3,
            tension: 2,
            reaction: "{hero}は首を横に振り、『怖いのは密室じゃなく、思考停止』と制した。",
            routeEffects: { suspicion: 1 },
          },
        ],
      },
      12: {
        situation: "再現検証",
        title: "鍵穴ミニゲーム",
        story: "再現検証で鍵の動きを秒単位で追う。失敗すれば容疑者のアリバイが確定してしまう局面で、{hero}の呼吸が浅くなった。",
        choices: [
          {
            outcome: CHOICE_OUTCOME_PLUS,
            text: "時系列を分解し、検証手順を一つずつ再構成する",
            affection: 5,
            tension: 2,
            reaction: "{hero}は結果を見て目を見開き、『これで突破できる』と声を上げた。",
            routeEffects: { trust: 1, suspicion: -1, clue: 2 },
          },
          {
            outcome: CHOICE_OUTCOME_MINUS,
            text: "焦って手順を飛ばし、再現を失敗する",
            affection: 3,
            tension: 2,
            reaction: "{hero}は悔しさを飲み込み、『もう一回、今度は丁寧に』と立て直した。",
            routeEffects: { suspicion: 1 },
          },
        ],
      },
      13: {
        situation: "休憩室",
        title: "過去の失敗",
        story: "休憩室で{hero}は昔の誤認逮捕案件を語った。正義感の裏で、彼女が抱えてきた自責の重さが初めて見える。",
        choices: [
          {
            outcome: CHOICE_OUTCOME_PLUS,
            text: "『失敗を覚えているから、今のあなたは強い』と受け止める",
            affection: 6,
            tension: 3,
            reaction: "{hero}は沈黙の後、『その言い方、救われる』と肩を落とした。",
            routeEffects: { trust: 2, suspicion: -1 },
          },
          {
            outcome: CHOICE_OUTCOME_MINUS,
            text: "『気にしすぎ』と軽く流してしまう",
            affection: 3,
            tension: 2,
            reaction: "{hero}は表情を閉じ、『そう見えるならいい』と話題を切った。",
            routeEffects: { trust: -1, suspicion: 1 },
          },
        ],
      },
      14: {
        situation: "資料室",
        title: "家族の件",
        story: "{hero}の家族が関わった未解決事件の資料に行き着く。触れ方を誤れば、二人の関係ごと壊れかねない。",
        choices: [
          {
            outcome: CHOICE_OUTCOME_PLUS,
            text: "閲覧前に許可を取り、共有していい範囲を確認する",
            affection: 5,
            tension: 2,
            reaction: "{hero}は『ありがとう、そこを守ってくれるんだね』と静かに頷いた。",
            routeEffects: { trust: 1, suspicion: -1, clue: 1 },
          },
          {
            outcome: CHOICE_OUTCOME_MINUS,
            text: "勝手に資料を開き、結論だけ伝える",
            affection: 3,
            tension: 2,
            reaction: "{hero}は一歩下がり、『それは越えちゃいけない線』と冷えた声で言った。",
            routeEffects: { trust: -2, suspicion: 2 },
          },
        ],
      },
      15: {
        situation: "深夜の本部",
        title: "折れない理由",
        story: "密室のトリックは崩れた。だが黒幕はまだ遠い。{hero}は疲労を隠し、『ここで止まったらまた同じ失敗をする』と机に向かう。",
        choices: [
          {
            outcome: CHOICE_OUTCOME_PLUS,
            text: "役割を整理して、{hero}に判断を委ねる",
            affection: 5,
            tension: 2,
            reaction: "{hero}は『任せてくれてるって、こういうことか』と目を細めた。",
            routeEffects: { trust: 1, clue: 1 },
          },
          {
            outcome: CHOICE_OUTCOME_MINUS,
            text: "焦って指示を奪い、主導権を握ろうとする",
            affection: 3,
            tension: 2,
            reaction: "{hero}は短く息を吐き、『今は競争じゃない』と視線を伏せた。",
            routeEffects: { trust: -1, suspicion: 1 },
          },
        ],
      },
      16: {
        situation: "水族館",
        title: "水族館チェイス",
        story: "人混みの水族館で容疑者を視認。暗い通路で通信が途切れ、周囲のざわめきだけが増幅していく。",
        choices: [
          {
            outcome: CHOICE_OUTCOME_PLUS,
            text: "非常口ルートを先読みし、{hero}と挟み込む",
            affection: 5,
            tension: 2,
            reaction: "{hero}はあなたの合図で進路を切り替え、追跡を立て直した。",
            routeEffects: { trust: 1, clue: 2 },
          },
          {
            outcome: CHOICE_OUTCOME_MINUS,
            text: "人の波を押し切って単独で追う",
            affection: 3,
            tension: 2,
            reaction: "{hero}は見失った先であなたを探し、『単独行動は禁止って言った』と声を震わせた。",
            routeEffects: { suspicion: 1 },
          },
        ],
      },
      17: {
        situation: "暗い連絡通路",
        title: "繋がらない通報",
        story: "緊急通報が圏外で繋がらない。薄暗い通路で靴音だけが反響し、{hero}の手がわずかに震えた。",
        choices: [
          {
            outcome: CHOICE_OUTCOME_PLUS,
            text: "監視カメラ番号と位置を記録して、後追い証拠を確保する",
            affection: 5,
            tension: 2,
            reaction: "{hero}は『現場で焦らないの、あなたの強さだね』と息を整えた。",
            routeEffects: { trust: 1, clue: 1 },
          },
          {
            outcome: CHOICE_OUTCOME_MINUS,
            text: "焦って無線だけ連打し、記録を残さない",
            affection: 3,
            tension: 2,
            reaction: "{hero}は『後で証明できない』と悔しそうに唇を噛んだ。",
            routeEffects: { clue: -1, suspicion: 1 },
          },
        ],
      },
      18: {
        situation: "水槽前",
        title: "視界のない告白未遂",
        story: "青い水槽の反射で互いの表情が揺れる。{hero}は『あなたを失うのが怖い』と言いかけ、言葉を飲み込んだ。",
        choices: [
          {
            outcome: CHOICE_OUTCOME_PLUS,
            text: "急かさず待ち、『言える時でいい』と伝える",
            affection: 6,
            tension: 3,
            reaction: "{hero}は小さく頷き、あなたの袖をそっと掴んだ。",
            routeEffects: { trust: 2, suspicion: -1 },
          },
          {
            outcome: CHOICE_OUTCOME_MINUS,
            text: "冗談で空気を流し、本音に触れない",
            affection: 3,
            tension: 2,
            reaction: "{hero}は笑顔を作ったが、目だけが遠かった。",
            routeEffects: { trust: -1, suspicion: 1 },
          },
        ],
      },
      19: {
        situation: "荷捌き通路",
        title: "消えた証拠袋",
        story: "追跡の最中、押収したはずの証拠袋が1つ消えていた。{hero}は『内側に手引きがいる』と結論する。",
        choices: [
          {
            outcome: CHOICE_OUTCOME_PLUS,
            text: "現場導線を逆算し、持ち去り可能時刻を特定する",
            affection: 5,
            tension: 2,
            reaction: "{hero}は『これで内部犯の範囲が絞れる』とすぐに共有を飛ばした。",
            routeEffects: { clue: 2, suspicion: -1 },
          },
          {
            outcome: CHOICE_OUTCOME_MINUS,
            text: "まず外部犯のせいにして内部確認を遅らせる",
            affection: 3,
            tension: 2,
            reaction: "{hero}は『その先入観が一番危ない』と強く制した。",
            routeEffects: { suspicion: 1 },
          },
        ],
      },
      20: {
        situation: "帰路",
        title: "言いかけた続きを",
        story: "長い追跡の帰り道、{hero}は沈黙のまま並んで歩く。事件と感情の境界が曖昧になり、互いに踏み込みきれない。",
        choices: [
          {
            outcome: CHOICE_OUTCOME_PLUS,
            text: "『一人で抱えるな。次も並走する』と伝える",
            affection: 6,
            tension: 3,
            reaction: "{hero}は視線を合わせ、『次は…最後まで言う』と小さく笑った。",
            routeEffects: { trust: 2 },
          },
          {
            outcome: CHOICE_OUTCOME_MINUS,
            text: "事件優先だと言って距離を戻す",
            affection: 3,
            tension: 2,
            reaction: "{hero}は無言で頷き、肩の距離だけが広がった。",
            routeEffects: { trust: -1, suspicion: 1 },
          },
        ],
      },
      21: {
        situation: "証拠保管庫",
        title: "内通者",
        story: "証拠保管庫から重要ファイルが消え、{hero}自身が不正アクセスの疑いをかけられる。あなたにも再び容疑の目が向いた。",
        choices: [
          {
            outcome: CHOICE_OUTCOME_PLUS,
            text: "入退室ログの欠番を洗い出し、改ざん時刻を提示する",
            affection: 5,
            tension: 2,
            reaction: "{hero}は『疑われる側で冷静に動けるの、ほんとすごい』と息を吐いた。",
            routeEffects: { trust: 1, clue: 2 },
          },
          {
            outcome: CHOICE_OUTCOME_MINUS,
            text: "{hero}にも責任があると責め、距離を取る",
            affection: 3,
            tension: 2,
            reaction: "{hero}は反論せず、『それがあなたの判断なら受ける』と背を向けた。",
            routeEffects: { trust: -2, suspicion: 2 },
          },
        ],
      },
      22: {
        situation: "内部監察",
        title: "疑われる二人",
        story: "内部監察の聴取で、あなたと{hero}は別室に分けられる。供述がズレれば二人とも終わる状況だ。",
        choices: [
          {
            outcome: CHOICE_OUTCOME_PLUS,
            text: "事実だけを揃えて供述し、感情論を挟まない",
            affection: 5,
            tension: 2,
            reaction: "{hero}は聴取後に『噛み合ってた。助かった』と小さく笑った。",
            routeEffects: { trust: 1, suspicion: -1, clue: 1 },
          },
          {
            outcome: CHOICE_OUTCOME_MINUS,
            text: "自分の保身を優先し、責任の一部を曖昧に押し戻す",
            affection: 3,
            tension: 2,
            reaction: "{hero}は何も言わず、視線だけで失望を示した。",
            routeEffects: { trust: -2, suspicion: 2 },
          },
        ],
      },
      23: {
        situation: "再逮捕寸前",
        title: "容疑者に仕立てられる",
        story: "犯人はあなたの端末IDを複製し、証拠改ざんのログに上書きした。{hero}は『これは罠』と言うが、時間がない。",
        choices: [
          {
            outcome: CHOICE_OUTCOME_PLUS,
            text: "端末ログの整合性を即時提出し、偽装経路を証明する",
            affection: 5,
            tension: 2,
            reaction: "{hero}は資料を抱えて走り、『まだ終わらせない』と背中を押した。",
            routeEffects: { trust: 1, suspicion: -1, clue: 2 },
          },
          {
            outcome: CHOICE_OUTCOME_MINUS,
            text: "証拠提出を諦め、身を隠そうとする",
            affection: 3,
            tension: 2,
            reaction: "{hero}は『逃げたら本当に終わる』と必死に引き止めた。",
            routeEffects: { trust: -1, suspicion: 2 },
          },
        ],
      },
      24: {
        situation: "作戦室",
        title: "信じるか、離れるか",
        story: "内通者の存在が確定し、作戦情報は最小共有に制限された。{hero}は『あなたまで失うのは嫌』と、かすかに本音を漏らす。",
        choices: [
          {
            outcome: CHOICE_OUTCOME_PLUS,
            text: "{hero}を信じて共同で報告書を出し、正面から監察に挑む",
            affection: 6,
            tension: 3,
            reaction: "{hero}は書類にサインし、『ここからは共犯ね。正しい意味で』と笑った。",
            routeEffects: { trust: 2, suspicion: -1, clue: 1 },
          },
          {
            outcome: CHOICE_OUTCOME_MINUS,
            text: "念のため距離を置き、単独で情報を集める",
            affection: 3,
            tension: 2,
            reaction: "{hero}は『分かった』と言ったが、声が少し震えていた。",
            routeEffects: { trust: -2, suspicion: 1 },
          },
        ],
      },
      25: {
        situation: "情報屋との接触",
        title: "偽りの地図",
        story: "匿名の情報屋が黒幕の居場所を示す地図を渡してくる。{hero}は『出来すぎてる』と疑うが、手掛かりはこれしかない。",
        choices: [
          {
            outcome: CHOICE_OUTCOME_PLUS,
            text: "地図の版下番号から出所を逆引きして真偽を確認する",
            affection: 5,
            tension: 2,
            reaction: "{hero}は『偽物を掴まされるところだった』と息を吐いた。",
            routeEffects: { clue: 2, suspicion: -1 },
          },
          {
            outcome: CHOICE_OUTCOME_MINUS,
            text: "地図を信じて即行動し、待ち伏せを受ける",
            affection: 3,
            tension: 2,
            reaction: "{hero}はあなたを庇って壁に押し付け、『だから確認が要るって言った』と叫んだ。",
            routeEffects: { trust: -1, suspicion: 1 },
          },
        ],
      },
      26: {
        situation: "時計塔前夜",
        title: "最後の推理準備",
        story: "黒幕は時計塔の保守ルートを使って証拠搬送を操作していた。{hero}は師匠の名前が捜査線上にあることを認め、拳を握る。",
        choices: [
          {
            outcome: CHOICE_OUTCOME_PLUS,
            text: "動機と経路を分けて整理し、感情より事実で詰める",
            affection: 5,
            tension: 2,
            reaction: "{hero}は目を閉じ、『正義を選ぶ準備ができた』と静かに言った。",
            routeEffects: { trust: 1, clue: 2 },
          },
          {
            outcome: CHOICE_OUTCOME_MINUS,
            text: "復讐心を煽って強引な突入を提案する",
            affection: 3,
            tension: 2,
            reaction: "{hero}は鋭く睨み、『私は私刑をしない』と一線を引いた。",
            routeEffects: { trust: -1, suspicion: 1 },
          },
        ],
      },
      27: {
        situation: "時計塔内部",
        title: "崩れる均衡",
        story: "時計塔内部は古い配線と死角だらけ。先読みしてくる黒幕に対し、一手でも遅れれば証拠は消える。",
        choices: [
          {
            outcome: CHOICE_OUTCOME_PLUS,
            text: "見取り図から退路を先に確保し、追跡と保全を両立する",
            affection: 5,
            tension: 2,
            reaction: "{hero}は『その判断、現場向き』と短く称賛した。",
            routeEffects: { trust: 1, clue: 1 },
          },
          {
            outcome: CHOICE_OUTCOME_MINUS,
            text: "証拠確保を後回しにして正面から追い詰める",
            affection: 3,
            tension: 2,
            reaction: "{hero}は『焦るな、全部失う』と腕を引いた。",
            routeEffects: { suspicion: 1 },
          },
        ],
      },
      28: {
        situation: "時計塔最上階",
        title: "三つの証拠線",
        story: "黒幕のアリバイを崩すには、時刻ログ・移動導線・内通連絡の三点を同時に成立させる必要がある。{hero}は最後の判断をあなたに委ねた。",
        choices: [
          {
            outcome: CHOICE_OUTCOME_PLUS,
            text: "三つの証拠を連結し、矛盾の逃げ道を塞ぐ",
            affection: 6,
            tension: 3,
            reaction: "{hero}は真っ直ぐ前を見て、『これで終わらせる』と宣言した。",
            routeEffects: { trust: 1, suspicion: -1, clue: 2 },
          },
          {
            outcome: CHOICE_OUTCOME_MINUS,
            text: "一つの証拠だけで押し切ろうとする",
            affection: 3,
            tension: 2,
            reaction: "{hero}は首を振り、『それじゃ裁判で崩される』と声を荒げた。",
            routeEffects: { clue: -1, suspicion: 1 },
          },
        ],
      },
      29: {
        situation: "対峙",
        title: "正義か復讐か",
        story: "黒幕は{hero}の師匠だった。『正義は結果だ』と嘲る相手に、{hero}の怒りは限界まで達している。",
        choices: [
          {
            outcome: CHOICE_OUTCOME_PLUS,
            text: "法に委ねることが{hero}の正義だと強く支える",
            affection: 6,
            tension: 3,
            reaction: "{hero}は震える拳を下ろし、『ありがとう、踏み外さずに済んだ』と涙を堪えた。",
            routeEffects: { trust: 2, suspicion: -1 },
          },
          {
            outcome: CHOICE_OUTCOME_MINUS,
            text: "感情のままにやり返せと煽る",
            affection: 3,
            tension: 2,
            reaction: "{hero}は一瞬揺れたあと、『それは私が一番嫌う答え』と目を逸らした。",
            routeEffects: { trust: -2, suspicion: 2 },
          },
        ],
      },
      30: {
        situation: "時計塔の夜明け",
        title: "最後の推理",
        story: "黒幕の逮捕が決まり、あなたの冤罪も最終確認の段階に入る。夜明けの時計塔で、{hero}はようやく『事件が終わったら、話したいことがある』と言った。",
        choices: [
          {
            outcome: CHOICE_OUTCOME_PLUS,
            text: "『事件も未来も、二人で選ぼう』と伝える",
            affection: 6,
            tension: 3,
            reaction: "{hero}は真っ直ぐ見つめ返し、『次は捜査じゃなく、恋人として隣にいて』と告げた。",
            routeEffects: { trust: 2, suspicion: -1, clue: 1 },
          },
          {
            outcome: CHOICE_OUTCOME_MINUS,
            text: "事件だけ片づけばいいと感情を閉ざす",
            affection: 3,
            tension: 2,
            reaction: "{hero}は微笑んだが、『了解。報告はここまで』と距離を戻した。",
            routeEffects: { trust: -2, suspicion: 1 },
          },
        ],
      },
    },
    aoi: {
      1: {
        situation: "図書館",
        title: "開いてはいけない本",
        story: "古書の棚で光る文字列が浮かび上がり、{hero}は慌てて封印術式を重ねた。あなたはその瞬間を見てしまう。",
        choices: [
          {
            outcome: CHOICE_OUTCOME_PLUS,
            text: "問い詰めず、落ち着くまで待って事情を聞く",
            affection: 5,
            tension: 2,
            reaction: "{hero}は安堵し、『忘却の呪文をかけるつもりだった。でも、やめる』と告げた。",
            routeEffects: { trust: 2, suspicion: -1, clue: 1 },
          },
          {
            outcome: CHOICE_OUTCOME_MINUS,
            text: "魔法を見せろと迫り、その場で本を開き直す",
            affection: 3,
            tension: 2,
            reaction: "{hero}は本を閉じ、『今は危険すぎる』と距離を取った。",
            routeEffects: { trust: -1, suspicion: 2 },
          },
        ],
      },
      2: {
        situation: "放課後の教室",
        title: "秘密の授業",
        story: "{hero}は机の上に小さな光の花を咲かせ、『あなたにだけ見せる』と囁いた。窓の外には監視の影が揺れる。",
        choices: [
          {
            outcome: CHOICE_OUTCOME_PLUS,
            text: "驚きを抑え、魔法の使用条件を丁寧に確認する",
            affection: 5,
            tension: 2,
            reaction: "{hero}は『理解しようとしてくれるの、嬉しい』と笑みを見せた。",
            routeEffects: { trust: 1, clue: 1 },
          },
          {
            outcome: CHOICE_OUTCOME_MINUS,
            text: "派手な魔法をもっと見たいとせがむ",
            affection: 3,
            tension: 2,
            reaction: "{hero}は首を振り、『見せるほど痕跡が残るの』と声を潜めた。",
            routeEffects: { suspicion: 1 },
          },
        ],
      },
      3: {
        situation: "中庭",
        title: "星を寄せる指先",
        story: "{hero}が指を振ると、小さな光粒が手元に集まる。『本当はもっと綺麗な魔法もあるけど、今は抑える』と寂しそうに言った。",
        choices: [
          {
            outcome: CHOICE_OUTCOME_PLUS,
            text: "無理をさせず、使う量を抑える提案をする",
            affection: 5,
            tension: 2,
            reaction: "{hero}は『その配慮、魔法より効くね』と目を細めた。",
            routeEffects: { trust: 1, suspicion: -1, clue: 1 },
          },
          {
            outcome: CHOICE_OUTCOME_MINUS,
            text: "人の少ない場所で練習を続けるよう勧める",
            affection: 3,
            tension: 2,
            reaction: "{hero}は『痕跡は場所じゃなく回数で追われる』と首を振った。",
            routeEffects: { suspicion: 1 },
          },
        ],
      },
      4: {
        situation: "通学路",
        title: "監視者の気配",
        story: "街灯の反射に、同じ外套の人物が何度も映る。{hero}は『もう見つかってる』と息を詰めた。",
        choices: [
          {
            outcome: CHOICE_OUTCOME_PLUS,
            text: "通常ルートを捨て、人混みと死角を使って移動する",
            affection: 5,
            tension: 2,
            reaction: "{hero}は『判断が早いと生き残れる』と短く頷いた。",
            routeEffects: { clue: 1, suspicion: -1 },
          },
          {
            outcome: CHOICE_OUTCOME_MINUS,
            text: "気のせいだとして正面から帰る",
            affection: 3,
            tension: 2,
            reaction: "{hero}はあなたの前に立ち、『もう油断できない』と警戒を強めた。",
            routeEffects: { suspicion: 1 },
          },
        ],
      },
      5: {
        situation: "夜の電車",
        title: "結界が割れる音",
        story: "終電前の車内で窓ガラスにひびのような光が走る。{hero}は『結界が割れた。来る』とあなたの手を強く握った。",
        choices: [
          {
            outcome: CHOICE_OUTCOME_PLUS,
            text: "指示に従って車両移動し、痕跡を最小化する",
            affection: 5,
            tension: 2,
            reaction: "{hero}は『離さないで』と言って、手を握る力を強めた。",
            routeEffects: { trust: 1, clue: 1 },
          },
          {
            outcome: CHOICE_OUTCOME_MINUS,
            text: "追跡者を確認しようと窓際に残る",
            affection: 3,
            tension: 2,
            reaction: "{hero}はあなたを引き寄せ、『見るより生き残る』と声を荒げた。",
            routeEffects: { suspicion: 1 },
          },
        ],
      },
      6: {
        situation: "駅構内",
        title: "追跡者の侵入",
        story: "異世界の追跡者が現代側へ干渉し、駅照明が一斉に明滅する。{hero}は短い詠唱で退路を開いた。",
        choices: [
          {
            outcome: CHOICE_OUTCOME_PLUS,
            text: "人流誘導を担当し、一般客を巻き込まない",
            affection: 5,
            tension: 2,
            reaction: "{hero}は『その冷静さ、現場で一番助かる』と頷いた。",
            routeEffects: { trust: 1, clue: 1, suspicion: -1 },
          },
          {
            outcome: CHOICE_OUTCOME_MINUS,
            text: "追跡者に叫んで注意を引く",
            affection: 3,
            tension: 2,
            reaction: "{hero}はあなたを庇い、『感情で前に出ると危ない』と息を切らした。",
            routeEffects: { suspicion: 1 },
          },
        ],
      },
      7: {
        situation: "避難先",
        title: "離さない手",
        story: "逃走の最中、{hero}は一度も手を離さなかった。『怖いのは追跡じゃない。あなたを見失うこと』と小さく漏らす。",
        choices: [
          {
            outcome: CHOICE_OUTCOME_PLUS,
            text: "同じ温度で手を握り返し、次の動きを確認する",
            affection: 6,
            tension: 3,
            reaction: "{hero}は頬を染め、『その返事だけで進める』と微笑んだ。",
            routeEffects: { trust: 2, suspicion: -1 },
          },
          {
            outcome: CHOICE_OUTCOME_MINUS,
            text: "照れ隠しで手を離してしまう",
            affection: 3,
            tension: 2,
            reaction: "{hero}は『ごめん』と一歩引き、距離を測り直した。",
            routeEffects: { trust: -1, suspicion: 1 },
          },
        ],
      },
      8: {
        situation: "仮拠点",
        title: "魔法式の地図",
        story: "床に描かれた術式図には、現代と異世界を繋ぐ複数の門座標が示されている。{hero}は『閉じる順番を間違えると戻れない』と言った。",
        choices: [
          {
            outcome: CHOICE_OUTCOME_PLUS,
            text: "門座標を記録して閉鎖順序を整理する",
            affection: 5,
            tension: 2,
            reaction: "{hero}は『完璧。これで次の誤差を減らせる』と安堵した。",
            routeEffects: { clue: 2, trust: 1 },
          },
          {
            outcome: CHOICE_OUTCOME_MINUS,
            text: "難解だとして詳細確認を後回しにする",
            affection: 3,
            tension: 2,
            reaction: "{hero}は頷いたが、『後回しは門に嫌われる』と苦く笑った。",
            routeEffects: { suspicion: 1 },
          },
        ],
      },
      9: {
        situation: "夜の公園",
        title: "星門の前触れ",
        story: "空間が歪み、半開きの門が夜空に浮かぶ。{hero}は『長くは保たない』と言い、あなたを庇う位置に立った。",
        choices: [
          {
            outcome: CHOICE_OUTCOME_PLUS,
            text: "門周辺の時間差を測り、崩落タイミングを読む",
            affection: 5,
            tension: 2,
            reaction: "{hero}は『その計測、向こうでも通用する』と頷いた。",
            routeEffects: { clue: 2, suspicion: -1 },
          },
          {
            outcome: CHOICE_OUTCOME_MINUS,
            text: "勢いで門に近づき内部を覗く",
            affection: 3,
            tension: 2,
            reaction: "{hero}はあなたを引き戻し、『崩落に巻き込まれる』と声を強めた。",
            routeEffects: { suspicion: 1 },
          },
        ],
      },
      10: {
        situation: "中世世界",
        title: "数分だけの異世界",
        story: "門が半開きのまま揺れ、二人は石畳の市場へ落ちる。魔法灯と喧騒、見たことのない世界が数分だけ広がった。",
        choices: [
          {
            outcome: CHOICE_OUTCOME_PLUS,
            text: "短時間で地形を記憶し、帰還導線を確保する",
            affection: 5,
            tension: 2,
            reaction: "{hero}は『落ち着いてる。だから一緒に来られる』と笑った。",
            routeEffects: { clue: 1, trust: 1 },
          },
          {
            outcome: CHOICE_OUTCOME_MINUS,
            text: "景色に見入って合流時刻を忘れる",
            affection: 3,
            tension: 2,
            reaction: "{hero}はあなたの手を掴み、『見惚れるのは帰ってから』と走り出した。",
            routeEffects: { suspicion: 1 },
          },
        ],
      },
      11: {
        situation: "帰還直後",
        title: "落差の痛み",
        story: "現代に戻ると、さっきまでの魔法灯は遠い記憶のように消えた。{hero}は『帰る現実が近づいた』と静かに言う。",
        choices: [
          {
            outcome: CHOICE_OUTCOME_PLUS,
            text: "現実を受け止め、残り時間で出来ることを整理する",
            affection: 5,
            tension: 2,
            reaction: "{hero}は『その話し方、私を前に向かせる』と頷いた。",
            routeEffects: { trust: 1, clue: 1 },
          },
          {
            outcome: CHOICE_OUTCOME_MINUS,
            text: "帰還の話を避け、今だけを見ると言う",
            affection: 3,
            tension: 2,
            reaction: "{hero}は微笑んだが、『逃げても門は待ってくれない』と目を伏せた。",
            routeEffects: { suspicion: 1 },
          },
        ],
      },
      12: {
        situation: "校舎裏",
        title: "追跡の再開",
        story: "追跡者が再び現れ、校舎裏の空間に裂け目が走る。{hero}は最小出力で結界を張り、消耗した息を隠せない。",
        choices: [
          {
            outcome: CHOICE_OUTCOME_PLUS,
            text: "結界維持の時間を測り、撤退判断を主導する",
            affection: 5,
            tension: 2,
            reaction: "{hero}は『任せられるの、ほんと心強い』と息を整えた。",
            routeEffects: { clue: 1, trust: 1, suspicion: -1 },
          },
          {
            outcome: CHOICE_OUTCOME_MINUS,
            text: "応戦を促し、結界を長引かせる",
            affection: 3,
            tension: 2,
            reaction: "{hero}は苦笑して『ここで消耗したら終わる』と首を振った。",
            routeEffects: { suspicion: 1 },
          },
        ],
      },
      13: {
        situation: "資料室",
        title: "代償の断片",
        story: "古文書には『滞在延長の代償は記憶』と記されていた。{hero}はページを閉じ、『知らないままでもよかったのに』と呟く。",
        choices: [
          {
            outcome: CHOICE_OUTCOME_PLUS,
            text: "代償を前提にせず、別解を一緒に探す",
            affection: 6,
            tension: 3,
            reaction: "{hero}は目を潤ませ、『その言葉、ずっと欲しかった』と笑った。",
            routeEffects: { trust: 2, suspicion: -1 },
          },
          {
            outcome: CHOICE_OUTCOME_MINUS,
            text: "残るなら記憶くらい仕方ないと言う",
            affection: 3,
            tension: 2,
            reaction: "{hero}は固い笑顔で、『軽く言える話じゃないよ』と返した。",
            routeEffects: { trust: -1, suspicion: 2 },
          },
        ],
      },
      14: {
        situation: "放課後",
        title: "普通を演じる日",
        story: "教室での日常を装うが、{hero}は時計を見る回数が増えている。普通の会話ほど、別れの輪郭が濃くなる。",
        choices: [
          {
            outcome: CHOICE_OUTCOME_PLUS,
            text: "短い日常を大切にし、帰還準備も並行する",
            affection: 5,
            tension: 2,
            reaction: "{hero}は『そのバランス、私に足りなかった』と頷いた。",
            routeEffects: { trust: 1, clue: 1 },
          },
          {
            outcome: CHOICE_OUTCOME_MINUS,
            text: "帰還準備を止め、日常だけに縋る",
            affection: 3,
            tension: 2,
            reaction: "{hero}は首を振り、『準備しない優しさは残酷』と小さく言った。",
            routeEffects: { suspicion: 1 },
          },
        ],
      },
      15: {
        situation: "夜",
        title: "記憶の綻び",
        story: "{hero}は同じ質問を二度繰り返し、すぐに誤魔化した。代償の影が既に始まっているのかもしれない。",
        choices: [
          {
            outcome: CHOICE_OUTCOME_PLUS,
            text: "会話ログを記録し、失われる前に思い出を残す",
            affection: 5,
            tension: 2,
            reaction: "{hero}は『消えるなら、残してくれるのが嬉しい』と微笑んだ。",
            routeEffects: { clue: 2, trust: 1 },
          },
          {
            outcome: CHOICE_OUTCOME_MINUS,
            text: "不安を隠して見ないふりを続ける",
            affection: 3,
            tension: 2,
            reaction: "{hero}は気づいていたようで、『怖いよね』とだけ言った。",
            routeEffects: { suspicion: 1 },
          },
        ],
      },
      16: {
        situation: "河川敷",
        title: "取引の提案",
        story: "追跡者が現れ、『{hero}が戻ればあなたは助ける』と条件を提示する。甘い取引ほど罠の匂いが強い。",
        choices: [
          {
            outcome: CHOICE_OUTCOME_PLUS,
            text: "提案の裏条件を確認し、即答を避ける",
            affection: 5,
            tension: 2,
            reaction: "{hero}は『助かった、飲み込まれるところだった』と息を吐いた。",
            routeEffects: { clue: 2, suspicion: -1 },
          },
          {
            outcome: CHOICE_OUTCOME_MINUS,
            text: "あなたを守るなら戻るべきだと即断する",
            affection: 3,
            tension: 2,
            reaction: "{hero}は顔を曇らせ、『その優しさは私を壊す』と呟いた。",
            routeEffects: { trust: -1, suspicion: 1 },
          },
        ],
      },
      17: {
        situation: "帰り道",
        title: "自分のために戻ると言いかける夜",
        story: "{hero}は『あなたのために戻る』と言いかけて止まった。自分の意思と責任の境界で、言葉が揺れている。",
        choices: [
          {
            outcome: CHOICE_OUTCOME_PLUS,
            text: "『誰かのためじゃなく、あなたの意志で選んで』と伝える",
            affection: 6,
            tension: 3,
            reaction: "{hero}は涙を堪え、『その言葉で迷いが減る』と頷いた。",
            routeEffects: { trust: 2, suspicion: -1 },
          },
          {
            outcome: CHOICE_OUTCOME_MINUS,
            text: "どちらでもいいから早く決めてと言ってしまう",
            affection: 3,
            tension: 2,
            reaction: "{hero}は目を閉じ、『急がされると間違える』と静かに返した。",
            routeEffects: { trust: -1, suspicion: 1 },
          },
        ],
      },
      18: {
        situation: "研究室",
        title: "残る方法の検証",
        story: "残留術式には記憶か魔力の一部を支払う条件があった。{hero}は術式盤を前に、ペン先を止めたまま動かない。",
        choices: [
          {
            outcome: CHOICE_OUTCOME_PLUS,
            text: "残留・帰還・同行の3案を並べ、条件を比較する",
            affection: 5,
            tension: 2,
            reaction: "{hero}は『整理してもらえると、選べる』と深呼吸した。",
            routeEffects: { clue: 2, trust: 1 },
          },
          {
            outcome: CHOICE_OUTCOME_MINUS,
            text: "気持ちだけで残留を強く勧める",
            affection: 3,
            tension: 2,
            reaction: "{hero}は苦く笑い、『想いだけじゃ術式は動かない』と首を振った。",
            routeEffects: { suspicion: 1 },
          },
        ],
      },
      19: {
        situation: "屋上",
        title: "私のために残れ？",
        story: "風の強い屋上で{hero}は『あなたが望むなら残る』と言う。言葉は甘いが、目はどこか怯えていた。",
        choices: [
          {
            outcome: CHOICE_OUTCOME_PLUS,
            text: "『犠牲で縛りたくない』と残留強制を拒む",
            affection: 6,
            tension: 3,
            reaction: "{hero}は目を見開き、『それ、救われる』と笑った。",
            routeEffects: { trust: 2, suspicion: -1 },
          },
          {
            outcome: CHOICE_OUTCOME_MINUS,
            text: "離れたくないから残ってほしいと迫る",
            affection: 3,
            tension: 2,
            reaction: "{hero}は頷いたが、『それで本当に幸せかな』と声を落とした。",
            routeEffects: { trust: -1, suspicion: 2 },
          },
        ],
      },
      20: {
        situation: "図書館裏",
        title: "一緒に行く可能性",
        story: "同行可能性の文献が一冊だけ見つかる。条件は厳しく、門安定値が不足すれば双方が孤立する危険がある。",
        choices: [
          {
            outcome: CHOICE_OUTCOME_PLUS,
            text: "同行条件を精査し、必要素材を洗い出す",
            affection: 5,
            tension: 2,
            reaction: "{hero}は『夢物語じゃなくなってきた』と希望を浮かべた。",
            routeEffects: { clue: 2, trust: 1 },
          },
          {
            outcome: CHOICE_OUTCOME_MINUS,
            text: "難しいと決めつけ、検証を打ち切る",
            affection: 3,
            tension: 2,
            reaction: "{hero}は『諦めるには早い』と資料を抱え直した。",
            routeEffects: { suspicion: 1 },
          },
        ],
      },
      21: {
        situation: "深夜の教室",
        title: "魔力漏出",
        story: "{hero}の周囲でインク瓶が浮き、制御が不安定になる。帰還期限が迫るほど、門との共鳴が強くなっていた。",
        choices: [
          {
            outcome: CHOICE_OUTCOME_PLUS,
            text: "呼吸タイミングを合わせて魔力波形を安定させる",
            affection: 5,
            tension: 2,
            reaction: "{hero}は『落ち着いた…あなたの声、効く』と呟いた。",
            routeEffects: { clue: 1, suspicion: -1, trust: 1 },
          },
          {
            outcome: CHOICE_OUTCOME_MINUS,
            text: "危険を恐れて距離を取り、会話を止める",
            affection: 3,
            tension: 2,
            reaction: "{hero}は頷いたが、『怖がらせたよね』と目を伏せた。",
            routeEffects: { trust: -1, suspicion: 1 },
          },
        ],
      },
      22: {
        situation: "駅前",
        title: "最後のデート計画",
        story: "{hero}は『普通のデートを一回だけしたい』と言った。期限を知っているからこそ、何気ない約束が重い。",
        choices: [
          {
            outcome: CHOICE_OUTCOME_PLUS,
            text: "短い時間でも、やりたいことを一つずつ叶える",
            affection: 6,
            tension: 3,
            reaction: "{hero}は嬉しそうに笑い、『この時間、忘れたくない』と囁いた。",
            routeEffects: { trust: 2 },
          },
          {
            outcome: CHOICE_OUTCOME_MINUS,
            text: "感傷を避けて準備だけを優先する",
            affection: 3,
            tension: 2,
            reaction: "{hero}は理解を示したが、『少しだけ寂しい』と微笑んだ。",
            routeEffects: { trust: -1 },
          },
        ],
      },
      23: {
        situation: "夜の公園",
        title: "記憶の代償を拒む",
        story: "残留術式の最終条件が確定する。『記憶を削れば残れる』という選択肢に、{hero}は明確な拒否を示した。",
        choices: [
          {
            outcome: CHOICE_OUTCOME_PLUS,
            text: "記憶を代償にしない方針を支持し、別案に集中する",
            affection: 6,
            tension: 3,
            reaction: "{hero}は強く頷き、『あなたがそう言うなら迷わない』と答えた。",
            routeEffects: { trust: 2, suspicion: -1 },
          },
          {
            outcome: CHOICE_OUTCOME_MINUS,
            text: "思い出より残留を優先する案を押す",
            affection: 3,
            tension: 2,
            reaction: "{hero}は首を振り、『あなたを忘れて残る意味はない』と言い切った。",
            routeEffects: { trust: -1, suspicion: 2 },
          },
        ],
      },
      24: {
        situation: "星門跡地",
        title: "門前の襲撃",
        story: "門形成地点で追跡者が再襲来。地面に浮かぶ術式が不安定で、少しのミスで門が歪む危険がある。",
        choices: [
          {
            outcome: CHOICE_OUTCOME_PLUS,
            text: "防御優先で術式を守り、追撃は後回しにする",
            affection: 5,
            tension: 2,
            reaction: "{hero}は『正しい。門を守れれば道は残る』と詠唱を続けた。",
            routeEffects: { clue: 2, suspicion: -1 },
          },
          {
            outcome: CHOICE_OUTCOME_MINUS,
            text: "追跡者の撃退を優先して術式から離れる",
            affection: 3,
            tension: 2,
            reaction: "{hero}は『術式が崩れる！』と叫び、崩落を辛うじて抑えた。",
            routeEffects: { suspicion: 1, clue: -1 },
          },
        ],
      },
      25: {
        situation: "門前の休息",
        title: "三つの選択",
        story: "選択肢は三つ。『残る』『帰る』『一緒に行く』。{hero}はあなたの言葉で決めたいと、まっすぐに見つめた。",
        choices: [
          {
            outcome: CHOICE_OUTCOME_PLUS,
            text: "どの選択でも後悔しないよう、条件を再確認する",
            affection: 5,
            tension: 2,
            reaction: "{hero}は『現実を見た優しさ、好き』と微笑んだ。",
            routeEffects: { clue: 1, trust: 1 },
          },
          {
            outcome: CHOICE_OUTCOME_MINUS,
            text: "感情だけで答えを急がせる",
            affection: 3,
            tension: 2,
            reaction: "{hero}は目を伏せ、『急ぐほど間違えるのに』と呟いた。",
            routeEffects: { suspicion: 1 },
          },
        ],
      },
      26: {
        situation: "門が閉じる夜",
        title: "最後の詠唱",
        story: "門閉鎖まで残りわずか。{hero}は詠唱を重ねながら、『言いたいこと、あとで全部言う』と笑った。",
        choices: [
          {
            outcome: CHOICE_OUTCOME_PLUS,
            text: "詠唱補助を担当し、周囲警戒を引き受ける",
            affection: 5,
            tension: 2,
            reaction: "{hero}は『助かる、集中が切れない』と頷いた。",
            routeEffects: { clue: 2, trust: 1 },
          },
          {
            outcome: CHOICE_OUTCOME_MINUS,
            text: "不安で話し続け、詠唱を中断させる",
            affection: 3,
            tension: 2,
            reaction: "{hero}は優しく制し、『今だけは静かに支えて』と頼んだ。",
            routeEffects: { suspicion: 1 },
          },
        ],
      },
      27: {
        situation: "門前",
        title: "言えなかった言葉",
        story: "門が脈動し、時間が削られる。抱きしめる時間すら短い。{hero}は『恋は、呪いより強いって信じたい』と囁いた。",
        choices: [
          {
            outcome: CHOICE_OUTCOME_PLUS,
            text: "『どの世界でも探しに行く』と真っ直ぐ伝える",
            affection: 6,
            tension: 3,
            reaction: "{hero}は涙を浮かべ、『その約束、門より強い』と微笑んだ。",
            routeEffects: { trust: 2, suspicion: -1 },
          },
          {
            outcome: CHOICE_OUTCOME_MINUS,
            text: "言葉を飲み込み、頷くだけにする",
            affection: 3,
            tension: 2,
            reaction: "{hero}は優しく笑ったが、どこか寂しそうだった。",
            routeEffects: { trust: -1, suspicion: 1 },
          },
        ],
      },
      28: {
        situation: "門の境界",
        title: "帰還か同行か",
        story: "門の安定値はぎりぎり。{hero}が帰還すれば安全だが、同行は条件次第で成功率が変わる。",
        choices: [
          {
            outcome: CHOICE_OUTCOME_PLUS,
            text: "安定値を確認し、成立条件を満たす手順で進む",
            affection: 5,
            tension: 2,
            reaction: "{hero}は『これなら選択肢が残る』と詠唱を続けた。",
            routeEffects: { clue: 2, trust: 1 },
          },
          {
            outcome: CHOICE_OUTCOME_MINUS,
            text: "根拠なく『きっと大丈夫』で進める",
            affection: 3,
            tension: 2,
            reaction: "{hero}は不安げに頷き、『願いだけだと門は応えない』と呟いた。",
            routeEffects: { suspicion: 1 },
          },
        ],
      },
      29: {
        situation: "閉門直前",
        title: "最終決断",
        story: "閉門まで秒読み。{hero}はあなたの手を離さないまま、『どの未来を選んでも、後悔しないように』と告げる。",
        choices: [
          {
            outcome: CHOICE_OUTCOME_PLUS,
            text: "彼女の意思を尊重し、最善の出口を選ぶ",
            affection: 6,
            tension: 3,
            reaction: "{hero}は強く頷き、『じゃあ、行こう。私たちの答えで』と笑った。",
            routeEffects: { trust: 2, suspicion: -1, clue: 1 },
          },
          {
            outcome: CHOICE_OUTCOME_MINUS,
            text: "不安で引き止め、決断を遅らせる",
            affection: 3,
            tension: 2,
            reaction: "{hero}は涙を堪え、『時間だけは待ってくれない』と手を握り返した。",
            routeEffects: { suspicion: 2, trust: -1 },
          },
        ],
      },
      30: {
        situation: "門が閉じる夜",
        title: "最後の一歩",
        story: "門が閉じる直前、世界の境界が細く光る。{hero}は『どの終わりでも、あなたと出会えたことは奇跡』と言って最後の選択を促した。",
        choices: [
          {
            outcome: CHOICE_OUTCOME_PLUS,
            text: "恐れより未来を選び、彼女の手を取る",
            affection: 6,
            tension: 3,
            reaction: "{hero}は笑って頷き、『これで本当に、同じ物語になる』と囁いた。",
            routeEffects: { trust: 2, clue: 1, suspicion: -1 },
          },
          {
            outcome: CHOICE_OUTCOME_MINUS,
            text: "迷い続けて選択を先延ばしにする",
            affection: 3,
            tension: 2,
            reaction: "{hero}は優しく微笑み、『迷うあなたも好き。でも門は閉じる』と目を伏せた。",
            routeEffects: { trust: -1, suspicion: 1 },
          },
        ],
      },
    },
    sakura: {
      1: {
        situation: "夕方の路地",
        title: "カフェの笑顔、路地の殺気",
        story: "カフェ帰りの裏路地で突然の襲撃。{hero}はあり得ない反応速度であなたを引き寄せ、『今のは見間違い。忘れて』とだけ言った。",
        choices: [
          {
            outcome: CHOICE_OUTCOME_PLUS,
            text: "追及せず、まずは無事を確認して落ち着かせる",
            affection: 5,
            tension: 2,
            reaction: "{hero}は視線を伏せ、『…ありがとう。今はそれでいい』と小さく頷いた。",
            routeEffects: { trust: 2, suspicion: -1, clue: 1 },
          },
          {
            outcome: CHOICE_OUTCOME_MINUS,
            text: "その場で正体を問い詰める",
            affection: 3,
            tension: 2,
            reaction: "{hero}は表情を固くし、『今は聞かないで』と距離を取った。",
            routeEffects: { trust: -1, suspicion: 2 },
          },
        ],
      },
      2: {
        situation: "校舎裏",
        title: "三つのルール",
        story: "{hero}は低い声でルールを示した。『追ってこない、質問しない、一人で動かない』。破れば守れないと断言する。",
        choices: [
          {
            outcome: CHOICE_OUTCOME_PLUS,
            text: "ルールを受け入れ、連絡手段だけ確認する",
            affection: 5,
            tension: 2,
            reaction: "{hero}は短く息を吐き、『それが一番助かる』と答えた。",
            routeEffects: { trust: 1, suspicion: -1, clue: 1 },
          },
          {
            outcome: CHOICE_OUTCOME_MINUS,
            text: "曖昧に返事し、独自に動くつもりを隠す",
            affection: 3,
            tension: 2,
            reaction: "{hero}はあなたの目を見て、『嘘はすぐ分かる』と静かに告げた。",
            routeEffects: { trust: -1, suspicion: 1 },
          },
        ],
      },
      3: {
        situation: "放課後",
        title: "沈黙の同行",
        story: "下校中も{hero}は背後を何度も確認していた。日常の景色なのに、彼女だけが常に戦場を歩いているように見える。",
        choices: [
          {
            outcome: CHOICE_OUTCOME_PLUS,
            text: "歩幅を合わせ、周囲の人流を共有する",
            affection: 5,
            tension: 2,
            reaction: "{hero}は『その報告、すごく助かる』とわずかに笑った。",
            routeEffects: { trust: 1, clue: 1 },
          },
          {
            outcome: CHOICE_OUTCOME_MINUS,
            text: "気まずさを避けて距離を空ける",
            affection: 3,
            tension: 2,
            reaction: "{hero}は何も言わなかったが、守る位置取りが遠くなった。",
            routeEffects: { trust: -1, suspicion: 1 },
          },
        ],
      },
      4: {
        situation: "駅前",
        title: "監視の視線",
        story: "駅前のガラス越しに同じ人物が三度映る。{hero}は即座に進路を変え、『尾行がついた』と囁いた。",
        choices: [
          {
            outcome: CHOICE_OUTCOME_PLUS,
            text: "人の多い導線を選び、追跡者の死角を潰す",
            affection: 5,
            tension: 2,
            reaction: "{hero}は『判断が速い』と手首を引いて安全圏へ誘導した。",
            routeEffects: { trust: 1, suspicion: -1, clue: 1 },
          },
          {
            outcome: CHOICE_OUTCOME_MINUS,
            text: "気のせいだと笑って通常ルートを進む",
            affection: 3,
            tension: 2,
            reaction: "{hero}はあなたを庇う形で前に出て、険しい顔のまま歩いた。",
            routeEffects: { suspicion: 1 },
          },
        ],
      },
      5: {
        situation: "帰り道",
        title: "秘密保持のキス（未遂）",
        story: "追っ手をやり過ごすため、{hero}は顔を寄せたまま動かない。触れる寸前で離れ、『これは偽装。忘れて』と耳元で告げる。",
        choices: [
          {
            outcome: CHOICE_OUTCOME_PLUS,
            text: "意図を理解して演技を合わせる",
            affection: 6,
            tension: 3,
            reaction: "{hero}は離れ際に『助かった』と頬を赤くした。",
            routeEffects: { trust: 2, suspicion: -1 },
          },
          {
            outcome: CHOICE_OUTCOME_MINUS,
            text: "動揺して声を上げ、偽装を崩す",
            affection: 3,
            tension: 2,
            reaction: "{hero}は咄嗟に腕を引き、『今は感情より生存』と低く言った。",
            routeEffects: { trust: -1, suspicion: 1 },
          },
        ],
      },
      6: {
        situation: "隠れ家",
        title: "近すぎる一夜",
        story: "古い隠れ家に避難し、外には追っ手の車影。{hero}は眠らず窓を見続け、指先だけが僅かに震えていた。",
        choices: [
          {
            outcome: CHOICE_OUTCOME_PLUS,
            text: "見張りを交代し、休息を取るよう促す",
            affection: 5,
            tension: 2,
            reaction: "{hero}は少し迷ったあと、『10分だけ』と肩の力を抜いた。",
            routeEffects: { trust: 1, clue: 1 },
          },
          {
            outcome: CHOICE_OUTCOME_MINUS,
            text: "不安を煽る質問を続ける",
            affection: 3,
            tension: 2,
            reaction: "{hero}は視線を逸らし、『今は集中させて』と会話を切った。",
            routeEffects: { suspicion: 1 },
          },
        ],
      },
      7: {
        situation: "隠れ家",
        title: "眠れない手",
        story: "深夜、うなされて目を覚ますと{hero}が短剣を握りしめていた。あなたに気づくと、彼女は慌てて手を離す。",
        choices: [
          {
            outcome: CHOICE_OUTCOME_PLUS,
            text: "そっと手を握り、落ち着くまでそばにいる",
            affection: 6,
            tension: 3,
            reaction: "{hero}は震えを止め、『普通に触れられるの、久しぶり』と呟いた。",
            routeEffects: { trust: 2, suspicion: -1 },
          },
          {
            outcome: CHOICE_OUTCOME_MINUS,
            text: "危険だと距離を取り、見張りに戻る",
            affection: 3,
            tension: 2,
            reaction: "{hero}は表情を消し、『その判断は正しい』とだけ言った。",
            routeEffects: { trust: -1, suspicion: 1 },
          },
        ],
      },
      8: {
        situation: "路地裏",
        title: "追跡の反転",
        story: "追っているつもりが、逆に誘導されていた。{hero}は地面の靴跡を見て『罠の導線』を即座に見抜く。",
        choices: [
          {
            outcome: CHOICE_OUTCOME_PLUS,
            text: "退路を先に確保し、追跡を打ち切る",
            affection: 5,
            tension: 2,
            reaction: "{hero}は『撤退判断、正解』と短く頷いた。",
            routeEffects: { clue: 2, suspicion: -1 },
          },
          {
            outcome: CHOICE_OUTCOME_MINUS,
            text: "手掛かりを惜しんで奥へ進む",
            affection: 3,
            tension: 2,
            reaction: "{hero}はあなたを庇って壁に押しつけ、『二度と単独で突っ込まないで』と叱った。",
            routeEffects: { suspicion: 1 },
          },
        ],
      },
      9: {
        situation: "祭り準備",
        title: "短い平穏",
        story: "追跡の気配が薄れ、祭り準備の街を二人で歩く。{hero}は『こういう時間、続けばいいのに』と珍しく素直に笑った。",
        choices: [
          {
            outcome: CHOICE_OUTCOME_PLUS,
            text: "屋台を回り、今日は守るより楽しもうと提案する",
            affection: 6,
            tension: 3,
            reaction: "{hero}は目を細め、『あなたとなら普通ができる』と肩を寄せた。",
            routeEffects: { trust: 2 },
          },
          {
            outcome: CHOICE_OUTCOME_MINUS,
            text: "危険を理由に早めに解散を提案する",
            affection: 3,
            tension: 2,
            reaction: "{hero}は頷いたが、笑顔が少しだけ曇った。",
            routeEffects: { trust: -1 },
          },
        ],
      },
      10: {
        situation: "祭りの夜",
        title: "幸せが長すぎると死ぬ",
        story: "祭りの喧騒の中、急に照明が落ちる。{hero}はあなたの手を引いて非常階段へ走り、『甘い時間は狙われる』と唇を噛んだ。",
        choices: [
          {
            outcome: CHOICE_OUTCOME_PLUS,
            text: "指示に従い、移動中の監視役を担う",
            affection: 5,
            tension: 2,
            reaction: "{hero}は『背中を任せられる』と息を整えた。",
            routeEffects: { trust: 1, clue: 1 },
          },
          {
            outcome: CHOICE_OUTCOME_MINUS,
            text: "犯人を見ようとして立ち止まる",
            affection: 3,
            tension: 2,
            reaction: "{hero}は苛立ちを押し殺し、『生き残ってから追う』と腕を引いた。",
            routeEffects: { suspicion: 1 },
          },
        ],
      },
      11: {
        situation: "避難先",
        title: "突き放す言葉",
        story: "避難した倉庫で{hero}は『私のせいであなたが傷つく。もう関わらないで』と背を向けた。本心ではないことだけが痛いほど分かる。",
        choices: [
          {
            outcome: CHOICE_OUTCOME_PLUS,
            text: "拒絶を受け止めつつ、離れないと伝える",
            affection: 6,
            tension: 3,
            reaction: "{hero}は『ずるい…その言い方』と涙をこらえた。",
            routeEffects: { trust: 2, suspicion: -1 },
          },
          {
            outcome: CHOICE_OUTCOME_MINUS,
            text: "言葉どおり距離を置くと告げる",
            affection: 3,
            tension: 2,
            reaction: "{hero}は微笑んだが、『それが正解』と声を震わせた。",
            routeEffects: { trust: -2, suspicion: 2 },
          },
        ],
      },
      12: {
        situation: "移動車両",
        title: "嘘で守る癖",
        story: "移動中も{hero}は位置情報を偽装していた。守るための嘘だと分かっていても、信じたい気持ちが削られていく。",
        choices: [
          {
            outcome: CHOICE_OUTCOME_PLUS,
            text: "理由を聞き、共有できる範囲を決める",
            affection: 5,
            tension: 2,
            reaction: "{hero}は『全部は無理でも、半分は渡す』と地図を開いた。",
            routeEffects: { trust: 1, suspicion: -1, clue: 1 },
          },
          {
            outcome: CHOICE_OUTCOME_MINUS,
            text: "無断で端末を調べ、隠しログを探す",
            affection: 3,
            tension: 2,
            reaction: "{hero}は端末を閉じ、『それは信頼じゃない』と静かに言った。",
            routeEffects: { trust: -1, suspicion: 2 },
          },
        ],
      },
      13: {
        situation: "高架下",
        title: "契約の印",
        story: "あなたの腕に見覚えのない印が浮かぶ。{hero}は顔色を変え、『契約標識…もう狙いは確定』と低く呟いた。",
        choices: [
          {
            outcome: CHOICE_OUTCOME_PLUS,
            text: "印の発現時刻と場所を記録し、追跡経路を逆算する",
            affection: 5,
            tension: 2,
            reaction: "{hero}は『冷静に残せるの、ほんと助かる』と資料を受け取った。",
            routeEffects: { clue: 2, trust: 1 },
          },
          {
            outcome: CHOICE_OUTCOME_MINUS,
            text: "印を隠して単独で外す方法を探す",
            affection: 3,
            tension: 2,
            reaction: "{hero}は気づいた瞬間に声を荒げ、『一人で抱えるなって言った』と拳を握った。",
            routeEffects: { suspicion: 1, trust: -1 },
          },
        ],
      },
      14: {
        situation: "学内",
        title: "裏切りの噂",
        story: "{hero}が追っ手と接触していたという噂が広がる。証拠は曖昧だが、あなたの周囲もざわつき始めた。",
        choices: [
          {
            outcome: CHOICE_OUTCOME_PLUS,
            text: "本人に直接確認し、第三者情報は保留にする",
            affection: 5,
            tension: 2,
            reaction: "{hero}は目を閉じ、『先に私に聞いてくれてありがとう』と答えた。",
            routeEffects: { trust: 2, suspicion: -1 },
          },
          {
            outcome: CHOICE_OUTCOME_MINUS,
            text: "噂を信じて監視する",
            affection: 3,
            tension: 2,
            reaction: "{hero}は尾行に気づき、『疑うなら、もう近づかないで』と背を向けた。",
            routeEffects: { trust: -2, suspicion: 2 },
          },
        ],
      },
      15: {
        situation: "夜道",
        title: "離れるか、残るか",
        story: "{hero}は『これ以上巻き込めない』と最終警告を出す。ここでの選択が、今後の立ち位置を決める。",
        choices: [
          {
            outcome: CHOICE_OUTCOME_PLUS,
            text: "危険を理解した上で、対等に残ると伝える",
            affection: 6,
            tension: 3,
            reaction: "{hero}は長い沈黙のあと、『じゃあ、最後まで一緒に来て』と手を差し出した。",
            routeEffects: { trust: 2, clue: 1 },
          },
          {
            outcome: CHOICE_OUTCOME_MINUS,
            text: "安全優先で一度離れる",
            affection: 3,
            tension: 2,
            reaction: "{hero}は頷いたが、あなたを見送る目はひどく寂しかった。",
            routeEffects: { trust: -1, suspicion: 1 },
          },
        ],
      },
      16: {
        situation: "呼び出し",
        title: "帰還命令",
        story: "差出人不明の封筒に『帰還せよ』の一文。{hero}は『来ると思ってた』と呟き、覚悟を決めた顔になる。",
        choices: [
          {
            outcome: CHOICE_OUTCOME_PLUS,
            text: "命令書の紙質と印字癖から発信元を絞る",
            affection: 5,
            tension: 2,
            reaction: "{hero}は『この分析、屋敷側の系統に刺さる』と即座に記録した。",
            routeEffects: { clue: 2, trust: 1 },
          },
          {
            outcome: CHOICE_OUTCOME_MINUS,
            text: "怒りに任せて命令書を破り捨てる",
            affection: 3,
            tension: 2,
            reaction: "{hero}は『感情は分かる。でも痕跡を消すな』と冷静に拾い集めた。",
            routeEffects: { suspicion: 1 },
          },
        ],
      },
      17: {
        situation: "屋上",
        title: "あなたを残す嘘",
        story: "{hero}は『ここで終わりにしよう』と言って背を向ける。守るための嘘だと分かっても、胸の痛みは消えない。",
        choices: [
          {
            outcome: CHOICE_OUTCOME_PLUS,
            text: "嘘だと見抜いた上で、『終わらせない』と伝える",
            affection: 6,
            tension: 3,
            reaction: "{hero}は目を潤ませ、『ほんとに、逃げないんだね』と呟いた。",
            routeEffects: { trust: 2, suspicion: -1 },
          },
          {
            outcome: CHOICE_OUTCOME_MINUS,
            text: "傷つく前に受け入れて離れる",
            affection: 3,
            tension: 2,
            reaction: "{hero}は笑って頷いたが、拳だけが震えていた。",
            routeEffects: { trust: -2, suspicion: 1 },
          },
        ],
      },
      18: {
        situation: "分岐点",
        title: "追うか、待つか",
        story: "{hero}は単独で集合地点へ向かった。追えば危険、待てば失う。どちらにも痛みがある選択。",
        choices: [
          {
            outcome: CHOICE_OUTCOME_PLUS,
            text: "追うと決め、合流地点を暗号で共有する",
            affection: 5,
            tension: 2,
            reaction: "{hero}は通信の最後に『来ると思ってた』と小さく笑った。",
            routeEffects: { trust: 1, clue: 2 },
          },
          {
            outcome: CHOICE_OUTCOME_MINUS,
            text: "待機を選び、連絡だけを待つ",
            affection: 3,
            tension: 2,
            reaction: "{hero}からの返信は遅く、『無理しないで』の一文だけだった。",
            routeEffects: { trust: -1, suspicion: 1 },
          },
        ],
      },
      19: {
        situation: "地下市場",
        title: "裏社会の入口",
        story: "追跡先は地下市場。顔を隠した売人たちの間で、{hero}は『ここから先は言葉より観察』と囁く。",
        choices: [
          {
            outcome: CHOICE_OUTCOME_PLUS,
            text: "取引の合図と金額パターンを記録し、接点を特定する",
            affection: 5,
            tension: 2,
            reaction: "{hero}は『完璧。これで脈絡が繋がる』と資料を受け取った。",
            routeEffects: { clue: 2, trust: 1 },
          },
          {
            outcome: CHOICE_OUTCOME_MINUS,
            text: "目立つ動きをして注目を集める",
            affection: 3,
            tension: 2,
            reaction: "{hero}はあなたを引き寄せ、『今は目立つな』と低く叱った。",
            routeEffects: { suspicion: 1 },
          },
        ],
      },
      20: {
        situation: "廃ビル",
        title: "偽りの協力者",
        story: "協力者を名乗る人物が安全ルートを提示するが、{hero}は『話が綺麗すぎる』と疑う。罠か救いか、見極めが必要だ。",
        choices: [
          {
            outcome: CHOICE_OUTCOME_PLUS,
            text: "提示情報の整合性を確認し、偽装箇所を突く",
            affection: 5,
            tension: 2,
            reaction: "{hero}は『見抜いたね。これで主導権を取れる』と頷いた。",
            routeEffects: { clue: 2, suspicion: -1 },
          },
          {
            outcome: CHOICE_OUTCOME_MINUS,
            text: "好条件を信じ、即座に合意する",
            affection: 3,
            tension: 2,
            reaction: "{hero}は即座に遮り、『安い親切ほど高くつく』と撤回した。",
            routeEffects: { suspicion: 1 },
          },
        ],
      },
      21: {
        situation: "避難先",
        title: "血筋の告白",
        story: "{hero}はついに言った。『私は暗殺を家業とする血の家系。それでも、あなたが好き』。沈黙が長く伸びる。",
        choices: [
          {
            outcome: CHOICE_OUTCOME_PLUS,
            text: "恐れを認めた上で、彼女自身を受け入れる",
            affection: 6,
            tension: 3,
            reaction: "{hero}は涙を堪え、『その言葉で立てる』と微笑んだ。",
            routeEffects: { trust: 2, suspicion: -1 },
          },
          {
            outcome: CHOICE_OUTCOME_MINUS,
            text: "血筋への恐怖を優先して拒絶する",
            affection: 3,
            tension: 2,
            reaction: "{hero}は目を閉じ、『…分かった。責めない』と静かに言った。",
            routeEffects: { trust: -2, suspicion: 2 },
          },
        ],
      },
      22: {
        situation: "路地",
        title: "受け入れの証明",
        story: "言葉だけでは足りない局面。{hero}は『本当に受け入れたなら、次の危険にも残れる？』と試すように問う。",
        choices: [
          {
            outcome: CHOICE_OUTCOME_PLUS,
            text: "条件付きで同行し、役割を明確化する",
            affection: 5,
            tension: 2,
            reaction: "{hero}は『対等でいてくれるの、嬉しい』と頷いた。",
            routeEffects: { trust: 1, clue: 1 },
          },
          {
            outcome: CHOICE_OUTCOME_MINUS,
            text: "気持ちだけ伝えて危険は全て任せる",
            affection: 3,
            tension: 2,
            reaction: "{hero}は笑ったが、『守られるだけは嫌』と視線を落とした。",
            routeEffects: { trust: -1, suspicion: 1 },
          },
        ],
      },
      23: {
        situation: "山道",
        title: "屋敷への道",
        story: "一族の屋敷へ向かう山道。退路は少なく、通信は断続的。{hero}は『ここからは戻れない』と告げる。",
        choices: [
          {
            outcome: CHOICE_OUTCOME_PLUS,
            text: "撤退条件を先に決め、最悪時の合図を共有する",
            affection: 5,
            tension: 2,
            reaction: "{hero}は『生きて帰る設計、好き』と力強く頷いた。",
            routeEffects: { clue: 2, trust: 1 },
          },
          {
            outcome: CHOICE_OUTCOME_MINUS,
            text: "勢いで進み、計画を後回しにする",
            affection: 3,
            tension: 2,
            reaction: "{hero}は眉をひそめ、『無計画は勇気じゃない』と制した。",
            routeEffects: { suspicion: 1 },
          },
        ],
      },
      24: {
        situation: "屋敷外周",
        title: "境界線の侵入",
        story: "屋敷外周の監視が予想より厳しい。{hero}は過去の導線を覚えているが、使えば彼女の出自が露見するリスクがある。",
        choices: [
          {
            outcome: CHOICE_OUTCOME_PLUS,
            text: "彼女の判断を尊重し、補助観測に徹する",
            affection: 5,
            tension: 2,
            reaction: "{hero}は『信じてくれるなら、やり切れる』と前を向いた。",
            routeEffects: { trust: 1, suspicion: -1, clue: 1 },
          },
          {
            outcome: CHOICE_OUTCOME_MINUS,
            text: "勝手に別ルートへ回り込み、合流を乱す",
            affection: 3,
            tension: 2,
            reaction: "{hero}は焦った声で『単独行動は禁止！』と通信を飛ばした。",
            routeEffects: { trust: -1, suspicion: 1 },
          },
        ],
      },
      25: {
        situation: "中庭",
        title: "最後の契約書",
        story: "当主代理から契約書が示される。『戻れば相手は解放、拒めば追跡継続』。{hero}の拳が白くなるほど握られていた。",
        choices: [
          {
            outcome: CHOICE_OUTCOME_PLUS,
            text: "条件の抜け穴を探し、時間を稼ぐ",
            affection: 5,
            tension: 2,
            reaction: "{hero}は『その視点、私にはなかった』と表情を引き締めた。",
            routeEffects: { clue: 2, trust: 1 },
          },
          {
            outcome: CHOICE_OUTCOME_MINUS,
            text: "感情のまま契約を拒絶する",
            affection: 3,
            tension: 2,
            reaction: "{hero}はあなたを庇って前に出て、『ここは言葉で負ける場所じゃない』と囁いた。",
            routeEffects: { suspicion: 1 },
          },
        ],
      },
      26: {
        situation: "屋敷内部",
        title: "掟か未来か",
        story: "追跡班が迫る中、{hero}は『血の掟を守ればあなたは助かる。でも私は消える』と告げる。答えを急かす時間はない。",
        choices: [
          {
            outcome: CHOICE_OUTCOME_PLUS,
            text: "彼女の意思を最優先にし、未来を選ぶ言葉を渡す",
            affection: 6,
            tension: 3,
            reaction: "{hero}は深く息を吸い、『私の意志で終わらせる』と宣言した。",
            routeEffects: { trust: 2, suspicion: -1 },
          },
          {
            outcome: CHOICE_OUTCOME_MINUS,
            text: "守ってもらう前提で判断を委ねる",
            affection: 3,
            tension: 2,
            reaction: "{hero}は目を伏せ、『それだとまた同じだよ』と悲しげに笑った。",
            routeEffects: { trust: -1, suspicion: 1 },
          },
        ],
      },
      27: {
        situation: "連絡回廊",
        title: "崩れる回廊",
        story: "脱出経路の一部が封鎖され、回廊の照明が順に落ちる。{hero}は『合図通りに動けば抜けられる』と指示を飛ばした。",
        choices: [
          {
            outcome: CHOICE_OUTCOME_PLUS,
            text: "合図を復唱し、後方警戒を担当する",
            affection: 5,
            tension: 2,
            reaction: "{hero}は『完璧、リズムが合ってる』と速度を上げた。",
            routeEffects: { clue: 1, trust: 1 },
          },
          {
            outcome: CHOICE_OUTCOME_MINUS,
            text: "独自判断で近道を選び、隊列を崩す",
            affection: 3,
            tension: 2,
            reaction: "{hero}は進路を戻し、『勝手に消えるのは二度目だよ』と強く言った。",
            routeEffects: { suspicion: 1, trust: -1 },
          },
        ],
      },
      28: {
        situation: "外門",
        title: "最後の追撃",
        story: "外門前で追撃班に囲まれる。{hero}は突破口を探しながら、『ここで終わらせる』とあなたの手を強く握った。",
        choices: [
          {
            outcome: CHOICE_OUTCOME_PLUS,
            text: "脱出策を優先し、囮導線で包囲を崩す",
            affection: 5,
            tension: 2,
            reaction: "{hero}は頷き、『生きて抜ける、それが勝ち』と走り出した。",
            routeEffects: { clue: 2, suspicion: -1 },
          },
          {
            outcome: CHOICE_OUTCOME_MINUS,
            text: "感情で突っ込み、正面突破を試みる",
            affection: 3,
            tension: 2,
            reaction: "{hero}はあなたを庇い、『次は計算して』と息を切らした。",
            routeEffects: { suspicion: 1 },
          },
        ],
      },
      29: {
        situation: "山麓",
        title: "夜明け前の誓い",
        story: "追跡を振り切った夜明け前、{hero}は『普通の朝を迎える資格が私にあるかな』と不安を漏らす。",
        choices: [
          {
            outcome: CHOICE_OUTCOME_PLUS,
            text: "『資格じゃない。今ここで選んだ未来だ』と肯定する",
            affection: 6,
            tension: 3,
            reaction: "{hero}は涙をこぼし、『その言葉で帰れる』と笑った。",
            routeEffects: { trust: 2, suspicion: -1 },
          },
          {
            outcome: CHOICE_OUTCOME_MINUS,
            text: "返答を濁し、先の話を避ける",
            affection: 3,
            tension: 2,
            reaction: "{hero}は頷いたが、表情は硬いままだった。",
            routeEffects: { trust: -1, suspicion: 1 },
          },
        ],
      },
      30: {
        situation: "新しい朝",
        title: "最後の契約を破る",
        story: "契約網からの離脱手続きが完了し、追跡信号は停止した。静かな朝、{hero}は『これからは嘘じゃなく、好きって言う』と真正面から告げる。",
        choices: [
          {
            outcome: CHOICE_OUTCOME_PLUS,
            text: "『守るも守られるも半分ずつでいこう』と応える",
            affection: 6,
            tension: 3,
            reaction: "{hero}は微笑み、『うん、今度は普通の恋人として』と手を重ねた。",
            routeEffects: { trust: 2, clue: 1, suspicion: -1 },
          },
          {
            outcome: CHOICE_OUTCOME_MINUS,
            text: "事件のことだけを話し、感情を伏せる",
            affection: 3,
            tension: 2,
            reaction: "{hero}は笑って『了解』と返したが、少しだけ目を逸らした。",
            routeEffects: { trust: -2, suspicion: 1 },
          },
        ],
      },
    },
  },
};

const SCENARIO_CHOICE_OVERRIDES = {
  ver2: {
    1: [
      {
        outcome: CHOICE_OUTCOME_PLUS,
        text: "『今年もよろしく、最後まで一緒に頑張ろう』と先に伝える",
        reaction: "{hero}は少し驚いたあと、まっすぐ『うん、約束ね』と返した。",
      },
      {
        outcome: CHOICE_OUTCOME_MINUS,
        text: "軽く会釈だけして教室へ急ぐ",
        reaction: "{hero}は視線を追ったが、言葉はそのまま飲み込んだ。",
      },
    ],
    2: [
      {
        outcome: CHOICE_OUTCOME_PLUS,
        text: "進路希望調査の空欄を一緒に整理しようと提案する",
        reaction: "{hero}はペンを握り直し、『一緒なら書けそう』と笑った。",
      },
      {
        outcome: CHOICE_OUTCOME_MINUS,
        text: "『あとで書けば大丈夫』とだけ言って話題を終える",
        reaction: "{hero}は頷いたが、表情の迷いは残ったままだった。",
      },
    ],
    3: [
      {
        outcome: CHOICE_OUTCOME_PLUS,
        text: "中庭で将来の不安を順番に話して共有する",
        reaction: "{hero}は胸の内を打ち明け、『言えて少し軽くなった』と息をついた。",
      },
      {
        outcome: CHOICE_OUTCOME_MINUS,
        text: "進路の話は避けて天気の話だけで済ませる",
        reaction: "{hero}は合わせて笑ったが、どこか物足りなそうだった。",
      },
    ],
    4: [
      {
        outcome: CHOICE_OUTCOME_PLUS,
        text: "課題の分担表を作って効率よく進める",
        reaction: "{hero}は『助かる、さすが』と肩の力を抜いた。",
      },
      {
        outcome: CHOICE_OUTCOME_MINUS,
        text: "自分の分だけ終わらせて先に帰る",
        reaction: "{hero}は『お疲れさま』と手を振ったが、距離は縮まらなかった。",
      },
    ],
    5: [
      {
        outcome: CHOICE_OUTCOME_PLUS,
        text: "文具店で{hero}の志望校に合う参考書を一緒に選ぶ",
        reaction: "{hero}は真剣にページをめくり、『この時間ありがたい』と微笑んだ。",
      },
      {
        outcome: CHOICE_OUTCOME_MINUS,
        text: "買い物を済ませて短く別れる",
        reaction: "{hero}は少し名残惜しそうにレジへ向かった。",
      },
    ],
    6: [
      {
        outcome: CHOICE_OUTCOME_PLUS,
        text: "濡れたノートを守るため自分のタオルを差し出す",
        reaction: "{hero}は照れながら受け取り、『こういうの嬉しい』と笑った。",
      },
      {
        outcome: CHOICE_OUTCOME_MINUS,
        text: "雨が弱まるまで無言でスマホを見続ける",
        reaction: "{hero}は気を遣って距離を取り、会話は生まれなかった。",
      },
    ],
    7: [
      {
        outcome: CHOICE_OUTCOME_PLUS,
        text: "課題後に『合格したら行きたい場所』を聞く",
        reaction: "{hero}は目を輝かせ、未来の話を自然に続けてくれた。",
      },
      {
        outcome: CHOICE_OUTCOME_MINUS,
        text: "課題だけ終えてすぐ解散する",
        reaction: "{hero}は礼を言ったが、話したいことを飲み込んだようだった。",
      },
    ],
    8: [
      {
        outcome: CHOICE_OUTCOME_PLUS,
        text: "模試前の1週間プランを一緒に細かく組む",
        reaction: "{hero}は不安がほどけ、『これなら回せる』と頷いた。",
      },
      {
        outcome: CHOICE_OUTCOME_MINUS,
        text: "『気合で乗り切ろう』と勢いだけで励ます",
        reaction: "{hero}は笑ったが、表情の硬さは残っていた。",
      },
    ],
    9: [
      {
        outcome: CHOICE_OUTCOME_PLUS,
        text: "屋上で{hero}の夢に対して具体的な応援策を提案する",
        reaction: "{hero}は真剣に聞き、『本気で考えてくれてるんだね』と目を細めた。",
      },
      {
        outcome: CHOICE_OUTCOME_MINUS,
        text: "曖昧に相づちだけ打って話を終える",
        reaction: "{hero}は空を見上げたまま、少し寂しそうに黙った。",
      },
    ],
    10: [
      {
        outcome: CHOICE_OUTCOME_PLUS,
        text: "通話で最後まで話を聞き、明日の行動を一緒に決める",
        reaction: "{hero}は声のトーンを取り戻し、『明日、やってみる』と答えた。",
      },
      {
        outcome: CHOICE_OUTCOME_MINUS,
        text: "『大丈夫でしょ』と短く返して通話を切る",
        reaction: "{hero}は『うん』と言ったが、沈黙が長く残った。",
      },
    ],
    11: [
      {
        outcome: CHOICE_OUTCOME_PLUS,
        text: "面談想定の受け答えをロールプレイする",
        reaction: "{hero}は何度も練習し、最後には自信のある声になった。",
      },
      {
        outcome: CHOICE_OUTCOME_MINUS,
        text: "提出物だけ確認して会話を切り上げる",
        reaction: "{hero}は感謝したが、まだ不安は拭えていないようだった。",
      },
    ],
    12: [
      {
        outcome: CHOICE_OUTCOME_PLUS,
        text: "展示を回りながら『最近一番頑張ったこと』を褒める",
        reaction: "{hero}は照れつつ、『見ててくれたんだ』と嬉しそうに笑った。",
      },
      {
        outcome: CHOICE_OUTCOME_MINUS,
        text: "写真だけ撮ってすぐ次の予定へ向かう",
        reaction: "{hero}は合わせて歩いたが、会話は短いままだった。",
      },
    ],
    13: [
      {
        outcome: CHOICE_OUTCOME_PLUS,
        text: "志望校パンフを見ながら一緒に比較メモを作る",
        reaction: "{hero}は『整理できた』と安堵し、会話が弾んだ。",
      },
      {
        outcome: CHOICE_OUTCOME_MINUS,
        text: "『どこでも似たようなもの』と言って流す",
        reaction: "{hero}は小さく頷き、話題を閉じてしまった。",
      },
    ],
    14: [
      {
        outcome: CHOICE_OUTCOME_PLUS,
        text: "朝の短時間で今日の目標を言い合う",
        reaction: "{hero}は笑顔で拳を軽く合わせ、『今日もいける』と言った。",
      },
      {
        outcome: CHOICE_OUTCOME_MINUS,
        text: "眠そうに挨拶だけして去る",
        reaction: "{hero}は気を遣ってそれ以上は話しかけなかった。",
      },
    ],
    15: [
      {
        outcome: CHOICE_OUTCOME_PLUS,
        text: "迷いを聞いたうえで選択肢を一緒に書き出す",
        reaction: "{hero}は『整理できたら怖くなくなるね』と表情を和らげた。",
      },
      {
        outcome: CHOICE_OUTCOME_MINUS,
        text: "『考えすぎだよ』と片づけてしまう",
        reaction: "{hero}は笑ってごまかしたが、視線は沈んだままだった。",
      },
    ],
    16: [
      {
        outcome: CHOICE_OUTCOME_PLUS,
        text: "競技後すぐに努力を具体的に褒める",
        reaction: "{hero}は息を切らしながらも、『あなたに言われると報われる』と笑った。",
      },
      {
        outcome: CHOICE_OUTCOME_MINUS,
        text: "遠くから拍手だけして帰る",
        reaction: "{hero}はあなたを探したが、目が合う前に人波に消えた。",
      },
    ],
    17: [
      {
        outcome: CHOICE_OUTCOME_PLUS,
        text: "時間割を一緒に作り、休憩の取り方まで決める",
        reaction: "{hero}は『現実的で助かる』とメモを取り始めた。",
      },
      {
        outcome: CHOICE_OUTCOME_MINUS,
        text: "『とりあえず頑張ろう』で終わらせる",
        reaction: "{hero}は頷いたが、具体策は残らなかった。",
      },
    ],
    18: [
      {
        outcome: CHOICE_OUTCOME_PLUS,
        text: "リハ後に良かった点と改善点を丁寧に伝える",
        reaction: "{hero}は深く頷き、『次、もっと良くできる』と前を向いた。",
      },
      {
        outcome: CHOICE_OUTCOME_MINUS,
        text: "『完璧だったよ』とだけ言って終える",
        reaction: "{hero}は笑ったが、本音を話す機会を逃した。",
      },
    ],
    19: [
      {
        outcome: CHOICE_OUTCOME_PLUS,
        text: "必要なものを確認して保健室まで付き添う",
        reaction: "{hero}は安心したように肩を預け、『いてくれて助かった』と呟いた。",
      },
      {
        outcome: CHOICE_OUTCOME_MINUS,
        text: "連絡だけ入れて遠くから見守る",
        reaction: "{hero}は気遣いに感謝したが、心細さは残っていた。",
      },
    ],
    20: [
      {
        outcome: CHOICE_OUTCOME_PLUS,
        text: "歩道橋で自分の本音も正直に伝える",
        reaction: "{hero}は驚いた後、同じ温度で気持ちを返してくれた。",
      },
      {
        outcome: CHOICE_OUTCOME_MINUS,
        text: "無難な話題で時間をやり過ごす",
        reaction: "{hero}は頷きつつ、言いかけた言葉を飲み込んだ。",
      },
    ],
    21: [
      {
        outcome: CHOICE_OUTCOME_PLUS,
        text: "結果に一喜一憂せず次の改善点を一緒に決める",
        reaction: "{hero}は『次に進める』と前向きな顔を見せた。",
      },
      {
        outcome: CHOICE_OUTCOME_MINUS,
        text: "点数だけを褒めて終える",
        reaction: "{hero}は礼を言ったが、どこか噛み合わない空気が残った。",
      },
    ],
    22: [
      {
        outcome: CHOICE_OUTCOME_PLUS,
        text: "願書資料の優先順位を一緒に整理する",
        reaction: "{hero}は『迷いが減った』と資料を抱え直した。",
      },
      {
        outcome: CHOICE_OUTCOME_MINUS,
        text: "自分の買い物を優先して先に帰る",
        reaction: "{hero}は『また今度』と笑ったが、声は少し細かった。",
      },
    ],
    23: [
      {
        outcome: CHOICE_OUTCOME_PLUS,
        text: "現実的なスケジュールまで落とし込んで共有する",
        reaction: "{hero}は真剣な表情でメモし、『一緒に進めたい』と頷いた。",
      },
      {
        outcome: CHOICE_OUTCOME_MINUS,
        text: "夢の話だけして具体案を避ける",
        reaction: "{hero}は笑顔を保ったが、納得はしていないようだった。",
      },
    ],
    24: [
      {
        outcome: CHOICE_OUTCOME_PLUS,
        text: "本番前に『終わったら気持ちを聞かせて』と伝える",
        reaction: "{hero}は緊張をほぐし、『うん、約束』と目を合わせた。",
      },
      {
        outcome: CHOICE_OUTCOME_MINUS,
        text: "客席で見たあとそのまま解散する",
        reaction: "{hero}はあなたを探していたが、会えないまま夜になった。",
      },
    ],
    25: [
      {
        outcome: CHOICE_OUTCOME_PLUS,
        text: "帰り道で『卒業後も隣にいたい』と真剣に話す",
        reaction: "{hero}は足を止め、頬を染めて小さく頷いた。",
      },
      {
        outcome: CHOICE_OUTCOME_MINUS,
        text: "冗談だけ言って感情を隠す",
        reaction: "{hero}は笑ったが、本音に触れないまま別れた。",
      },
    ],
    26: [
      {
        outcome: CHOICE_OUTCOME_PLUS,
        text: "提出前に深呼吸を合わせて背中を押す",
        reaction: "{hero}は強く頷き、『行ってくる』と迷いなく歩き出した。",
      },
      {
        outcome: CHOICE_OUTCOME_MINUS,
        text: "離れた場所から見守るだけにする",
        reaction: "{hero}は振り返って微笑んだが、少し不安そうだった。",
      },
    ],
    27: [
      {
        outcome: CHOICE_OUTCOME_PLUS,
        text: "合格祈願の約束を具体的な日程まで決める",
        reaction: "{hero}は白い息を吐き、『その日を楽しみに頑張る』と言った。",
      },
      {
        outcome: CHOICE_OUTCOME_MINUS,
        text: "寒いからと早めに解散する",
        reaction: "{hero}は手を振ったが、言いたいことを残した顔だった。",
      },
    ],
    28: [
      {
        outcome: CHOICE_OUTCOME_PLUS,
        text: "撮影前に緊張をほぐす言葉をかける",
        reaction: "{hero}は自然な笑顔になり、『この一枚、宝物にする』と笑った。",
      },
      {
        outcome: CHOICE_OUTCOME_MINUS,
        text: "撮影が終わるまで離れて待つ",
        reaction: "{hero}は気づいていたが、距離を埋められないままだった。",
      },
    ],
    29: [
      {
        outcome: CHOICE_OUTCOME_PLUS,
        text: "『明日、ちゃんと気持ちを伝える』と約束する",
        reaction: "{hero}は少し間を置いて、『待ってる』と返信した。",
      },
      {
        outcome: CHOICE_OUTCOME_MINUS,
        text: "スタンプだけ返して会話を終える",
        reaction: "{hero}からの既読は早かったが、言葉は続かなかった。",
      },
    ],
    30: [
      {
        outcome: CHOICE_OUTCOME_PLUS,
        text: "中庭で真正面から想いと将来を伝える",
        reaction: "{hero}は目を潤ませながら、同じ未来を選ぶと答えてくれた。",
      },
      {
        outcome: CHOICE_OUTCOME_MINUS,
        text: "曖昧な言葉で別れを濁す",
        reaction: "{hero}は微笑んだが、答えは胸の中に残ったままだった。",
      },
    ],
  },
};

let state = loadState();
let storyStarted = false;
let bgmAudio = null;
let bgmStarted = false;
let bgmMode = "daily";
let bgmEnabled = loadBgmEnabled();
let tapSfxContext = null;
let lastTapSfxTime = 0;
let lastRenderedAffection = state.affection;
let lastRenderedTension = state.tension;
let memoryFocusTimer = null;
let endingStingerTimer = null;
let endingStingerShown = false;
let endingCinematicOpen = false;
let menuOpen = false;
let openingDismissed = false;
let openingAutostartTimer = null;
let openingMaxShowTimer = null;
let openingVideoStarted = false;
let openingSkipBound = false;

const dom = {
  appRoot: document.getElementById("appRoot"),
  openingScreen: document.getElementById("openingScreen"),
  openingVideo: document.getElementById("openingVideo"),
  openingLoading: document.getElementById("openingLoading"),
  skipOpeningButton: document.getElementById("skipOpeningButton"),
  startScreen: document.getElementById("startScreen"),
  startButton: document.getElementById("startButton"),
  startLead: document.getElementById("startLead"),
  heroinePicker: document.getElementById("heroinePicker"),
  routeTag: document.getElementById("routeTag"),
  routeName: document.getElementById("routeName"),
  routeCatch: document.getElementById("routeCatch"),
  dayLabel: document.getElementById("dayLabel"),
  affectionVal: document.getElementById("affectionVal"),
  tensionVal: document.getElementById("tensionVal"),
  menuToggleButton: document.getElementById("menuToggleButton"),
  menuCloseButton: document.getElementById("menuCloseButton"),
  menuBackdrop: document.getElementById("menuBackdrop"),
  hamburgerMenu: document.getElementById("hamburgerMenu"),
  affectionBar: document.getElementById("affectionBar"),
  tensionBar: document.getElementById("tensionBar"),
  situationBadge: document.getElementById("situationBadge"),
  sceneTitle: document.getElementById("sceneTitle"),
  sceneImage: document.getElementById("sceneImage"),
  speakerName: document.getElementById("speakerName"),
  sceneText: document.getElementById("sceneText"),
  choiceA: document.getElementById("choiceA"),
  choiceB: document.getElementById("choiceB"),
  heroineFace: document.getElementById("heroineFace"),
  heroineName: document.getElementById("heroineName"),
  heroineMood: document.getElementById("heroineMood"),
  profileNickname: document.getElementById("profileNickname"),
  profileAgeGrade: document.getElementById("profileAgeGrade"),
  profileBirthday: document.getElementById("profileBirthday"),
  profileBloodType: document.getElementById("profileBloodType"),
  profileHeight: document.getElementById("profileHeight"),
  profileAffiliation: document.getElementById("profileAffiliation"),
  profileHobby: document.getElementById("profileHobby"),
  profileSpecialty: document.getElementById("profileSpecialty"),
  profileLikes: document.getElementById("profileLikes"),
  profileDislikes: document.getElementById("profileDislikes"),
  profilePersonality: document.getElementById("profilePersonality"),
  profileRelation: document.getElementById("profileRelation"),
  profileQuote: document.getElementById("profileQuote"),
  profileSource: document.getElementById("profileSource"),
  toggleBgmButton: document.getElementById("toggleBgmButton"),
  replacePath: document.getElementById("replacePath"),
  routeSelectButton: document.getElementById("routeSelectButton"),
  clearSaveButton: document.getElementById("clearSaveButton"),
  eventFeed: document.getElementById("eventFeed"),
  endingPanel: document.getElementById("endingPanel"),
  endingTitle: document.getElementById("endingTitle"),
  endingImage: document.getElementById("endingImage"),
  endingImagePath: document.getElementById("endingImagePath"),
  endingText: document.getElementById("endingText"),
  replayEndingCinematicButton: document.getElementById("replayEndingCinematicButton"),
  endingCinematic: document.getElementById("endingCinematic"),
  memoryRain: document.getElementById("memoryRain"),
  cinematicKind: document.getElementById("cinematicKind"),
  cinematicTitle: document.getElementById("cinematicTitle"),
  cinematicText: document.getElementById("cinematicText"),
  memoryFocusImage: document.getElementById("memoryFocusImage"),
  memoryFocusCaption: document.getElementById("memoryFocusCaption"),
  closeCinematicButton: document.getElementById("closeCinematicButton"),
  endingStinger: document.getElementById("endingStinger"),
  stingerImage: document.getElementById("stingerImage"),
  stingerSequelText: document.getElementById("stingerSequelText"),
};

init();

function init() {
  setupBgm();
  renderHeroinePicker();
  bindEvents();
  bindTapSfx();
  setupOpeningScreen();
  bindLifecycleEvents();
  renderAll();
}

function bindEvents() {
  dom.startButton.addEventListener("click", () => startStory());
  dom.choiceA.addEventListener("click", () => applyChoice(0));
  dom.choiceB.addEventListener("click", () => applyChoice(1));
  dom.menuToggleButton.addEventListener("click", () => toggleHamburgerMenu());
  dom.menuCloseButton.addEventListener("click", () => closeHamburgerMenu());
  dom.menuBackdrop.addEventListener("click", () => closeHamburgerMenu());
  dom.toggleBgmButton.addEventListener("click", () => {
    setBgmEnabled(!bgmEnabled);
  });

  dom.routeSelectButton.addEventListener("click", () => {
    closeHamburgerMenu(true);
    openStartScreen();
    renderAll();
  });

  dom.clearSaveButton.addEventListener("click", () => {
    const ok = window.confirm("セーブデータを削除して最初からに戻しますか？");
    if (!ok) {
      return;
    }

    window.localStorage.removeItem(SAVE_KEY);
    state = createDefaultState();
    storyStarted = false;
    closeHamburgerMenu(true);
    openStartScreen();
    renderAll();
  });

  dom.replayEndingCinematicButton.addEventListener("click", () => {
    closeHamburgerMenu(true);
    openEndingCinematic();
  });

  dom.closeCinematicButton.addEventListener("click", () => {
    closeEndingCinematic();
  });

  dom.endingStinger.addEventListener("click", () => {
    closeEndingCinematic();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") {
      return;
    }

    if (endingCinematicOpen) {
      closeEndingCinematic();
      return;
    }

    if (menuOpen) {
      closeHamburgerMenu();
    }
  });
}

function bindLifecycleEvents() {
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      stopBgm({ resetPosition: true });
    }
  });

  window.addEventListener("pagehide", () => {
    stopBgm({ resetPosition: true });
  });

  window.addEventListener("beforeunload", () => {
    stopBgm({ resetPosition: true });
  });
}

function setupOpeningScreen() {
  if (!dom.openingScreen) {
    setStartScreenVisible(true);
    return;
  }
  openingDismissed = false;
  openingVideoStarted = false;
  dom.openingScreen.classList.remove("hidden");
  dom.openingScreen.style.removeProperty("display");
  dom.openingScreen.style.removeProperty("pointer-events");
  dom.openingScreen.setAttribute("aria-hidden", "false");
  document.body.classList.add("opening-active");
  setStartScreenVisible(false);
  if (!dom.openingVideo) {
    closeOpeningScreen();
    return;
  }

  if (dom.openingLoading) {
    dom.openingLoading.textContent = "Now Loading...";
  }

  dom.openingVideo.src = OPENING_MOVIE_PATH;
  dom.openingVideo.muted = true;
  dom.openingVideo.playsInline = true;
  dom.openingVideo.preload = "metadata";
  dom.openingVideo.setAttribute("muted", "");
  dom.openingVideo.setAttribute("playsinline", "");
  dom.openingVideo.setAttribute("webkit-playsinline", "");

  dom.openingVideo.addEventListener("playing", () => {
    openingVideoStarted = true;
    clearOpeningAutostartTimer();
    if (dom.openingLoading) {
      dom.openingLoading.textContent = "Now Loading... Tap SKIP to continue";
    }
  });
  dom.openingVideo.addEventListener("ended", () => closeOpeningScreen());
  dom.openingVideo.addEventListener("error", () => closeOpeningScreen());

  bindOpeningSkipHandlers();

  dom.openingVideo.load();
  const playPromise = dom.openingVideo.play();
  if (playPromise && typeof playPromise.catch === "function") {
    playPromise.catch(() => {
      // Autoplay can fail on some devices; fallback timer will reveal start screen.
    });
  }

  clearOpeningAutostartTimer();
  openingAutostartTimer = window.setTimeout(() => {
    if (!openingVideoStarted) {
      closeOpeningScreen();
    }
  }, OPENING_AUTOSTART_FALLBACK_MS);

  clearOpeningMaxShowTimer();
  openingMaxShowTimer = window.setTimeout(() => {
    closeOpeningScreen();
  }, OPENING_MAX_SHOW_MS);
}

function bindOpeningSkipHandlers() {
  if (!dom.skipOpeningButton || openingSkipBound) {
    return;
  }
  openingSkipBound = true;
  const skip = (event) => {
    if (event && typeof event.preventDefault === "function") {
      event.preventDefault();
    }
    if (event && typeof event.stopPropagation === "function") {
      event.stopPropagation();
    }
    window.setTimeout(() => {
      closeOpeningScreen();
    }, 0);
  };
  dom.skipOpeningButton.addEventListener("click", skip);
  dom.skipOpeningButton.addEventListener("pointerup", skip, { passive: false });
  dom.skipOpeningButton.addEventListener("touchend", skip, { passive: false });
  dom.skipOpeningButton.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" && event.key !== " ") {
      return;
    }
    skip(event);
  });
}

function clearOpeningAutostartTimer() {
  if (!openingAutostartTimer) {
    return;
  }
  window.clearTimeout(openingAutostartTimer);
  openingAutostartTimer = null;
}

function clearOpeningMaxShowTimer() {
  if (!openingMaxShowTimer) {
    return;
  }
  window.clearTimeout(openingMaxShowTimer);
  openingMaxShowTimer = null;
}

function closeOpeningScreen() {
  if (openingDismissed) {
    return;
  }
  openingDismissed = true;
  clearOpeningAutostartTimer();
  clearOpeningMaxShowTimer();
  if (dom.openingVideo) {
    dom.openingVideo.pause();
    dom.openingVideo.currentTime = 0;
  }
  if (dom.openingScreen) {
    hideOpeningScreenImmediately();
  }
  document.body.classList.remove("opening-active");
  storyStarted = false;
  if (dom.appRoot) {
    dom.appRoot.classList.add("locked");
  }
  setStartScreenVisible(true);
  window.setTimeout(() => {
    if (storyStarted) {
      return;
    }
    setStartScreenVisible(true);
    if (dom.appRoot) {
      dom.appRoot.classList.add("locked");
    }
  }, 80);
  renderAll();
}

function hideOpeningScreenImmediately() {
  if (!dom.openingScreen) {
    return;
  }
  dom.openingScreen.classList.add("hidden");
  dom.openingScreen.setAttribute("aria-hidden", "true");
  dom.openingScreen.style.display = "none";
  dom.openingScreen.style.pointerEvents = "none";
}

function setStartScreenVisible(visible) {
  if (!dom.startScreen) {
    return;
  }
  const shouldShow = Boolean(visible);
  dom.startScreen.classList.toggle("hidden", !shouldShow);
  dom.startScreen.setAttribute("aria-hidden", shouldShow ? "false" : "true");
}

function bindTapSfx() {
  document.addEventListener(
    "pointerdown",
    (event) => {
      const target = event.target;
      if (!(target instanceof Element)) {
        return;
      }
      const button = target.closest("button");
      if (!button || button.disabled) {
        return;
      }
      playTapSfx();
    },
    { passive: true }
  );
}

function playTapSfx() {
  const context = getTapSfxContext();
  if (!context) {
    return;
  }

  const now = context.currentTime;
  if (now - lastTapSfxTime < TAP_SFX_INTERVAL_SEC) {
    return;
  }
  lastTapSfxTime = now;

  const master = context.createGain();
  master.gain.setValueAtTime(0.0001, now);
  master.gain.exponentialRampToValueAtTime(TAP_SFX_ENVELOPE_GAIN, now + 0.01);
  master.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);
  master.connect(context.destination);

  playTapTone(context, master, now, 659.26, 0.11, "sine", 0.66);
  playTapTone(context, master, now + 0.045, 783.99, 0.12, "triangle", 0.44);
}

function playTapTone(context, output, startTime, frequency, duration, type, gainLevel) {
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, startTime);
  oscillator.frequency.exponentialRampToValueAtTime(frequency * 1.03, startTime + duration);

  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.exponentialRampToValueAtTime(gainLevel, startTime + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  oscillator.connect(gain);
  gain.connect(output);
  oscillator.start(startTime);
  oscillator.stop(startTime + duration + 0.02);
}

function getTapSfxContext() {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) {
    return null;
  }

  if (!tapSfxContext) {
    tapSfxContext = new AudioContextClass();
  }
  if (tapSfxContext.state === "suspended") {
    tapSfxContext.resume().catch(() => {});
  }
  return tapSfxContext;
}

function renderHeroinePicker() {
  dom.heroinePicker.innerHTML = "";

  for (const heroine of HEROINES) {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "picker-card";
    card.dataset.heroineId = heroine.id;
    card.innerHTML = `
      <span class="picker-thumb">
        <img src="${heroine.pickerFace || heroine.face}" alt="${heroine.name}の画像" loading="lazy" decoding="async">
      </span>
      <strong>${heroine.name}</strong>
      <p>${heroine.catchCopy}</p>
    `;

    card.addEventListener("click", () => {
      selectHeroine(heroine.id);
    });

    dom.heroinePicker.appendChild(card);
  }
}

function selectHeroine(heroineId) {
  const heroine = getHeroine(heroineId);
  if (!heroine) {
    return;
  }

  const sameHeroine = state.selectedHeroineId === heroineId;
  const hasProgress = state.day > 1 || state.ended || state.history.length > 1;
  if (!sameHeroine && hasProgress) {
    const ok = window.confirm("別のヒロインに変更すると進行はリセットされます。切り替えますか？");
    if (!ok) {
      return;
    }
  }

  if (!sameHeroine) {
    state = createRouteState(heroineId);
  } else if (!state.selectedHeroineId) {
    state.selectedHeroineId = heroineId;
  }

  saveState();
  renderAll();
}

function startStory() {
  if (!state.selectedHeroineId) {
    return;
  }

  document.body.classList.remove("opening-active");
  closeHamburgerMenu(true);
  storyStarted = true;
  setStartScreenVisible(false);
  dom.appRoot.classList.remove("locked");
  syncBgmByState();
  renderAll();

  if (state.ended) {
    openEndingCinematic();
  }
}

function openStartScreen() {
  document.body.classList.remove("opening-active");
  storyStarted = false;
  closeHamburgerMenu(true);
  setStartScreenVisible(true);
  dom.appRoot.classList.add("locked");
  closeEndingCinematic(true);
  setBgmMode("daily");
  stopBgm();
}

function toggleHamburgerMenu() {
  if (menuOpen) {
    closeHamburgerMenu();
    return;
  }
  openHamburgerMenu();
}

function openHamburgerMenu() {
  if (menuOpen) {
    return;
  }

  menuOpen = true;
  dom.hamburgerMenu.classList.add("open");
  dom.hamburgerMenu.setAttribute("aria-hidden", "false");
  dom.menuToggleButton.setAttribute("aria-expanded", "true");
  dom.menuBackdrop.classList.remove("hidden");
  window.requestAnimationFrame(() => {
    if (!menuOpen) {
      return;
    }
    dom.menuBackdrop.classList.add("open");
  });
  document.body.classList.add("menu-open");
}

function closeHamburgerMenu(immediate = false) {
  if (!menuOpen && !immediate) {
    return;
  }

  const activeElement = document.activeElement;
  if (activeElement instanceof HTMLElement && dom.hamburgerMenu.contains(activeElement)) {
    dom.menuToggleButton.focus({ preventScroll: true });
  }

  menuOpen = false;
  dom.hamburgerMenu.classList.remove("open");
  dom.hamburgerMenu.setAttribute("aria-hidden", "true");
  dom.menuToggleButton.setAttribute("aria-expanded", "false");
  dom.menuBackdrop.classList.remove("open");
  document.body.classList.remove("menu-open");

  const finalize = () => {
    if (!menuOpen) {
      dom.menuBackdrop.classList.add("hidden");
    }
  };

  if (immediate) {
    finalize();
    return;
  }

  window.setTimeout(finalize, 190);
}

function applyChoice(choiceIndex) {
  if (!storyStarted || state.ended) {
    return;
  }

  const heroine = getCurrentHeroine();
  if (!heroine) {
    return;
  }

  const scene = buildScene(heroine, state.day);
  const choice = scene.choices[choiceIndex];
  if (!choice) {
    return;
  }

  const beforeAffection = state.affection;
  const beforeTension = state.tension;
  state.affection = clamp(state.affection + choice.affection, 0, 100);
  state.tension = clamp(state.tension + choice.tension, 0, 100);
  const deltaAffection = state.affection - beforeAffection;
  const deltaTension = state.tension - beforeTension;
  applyRouteChoiceEffects(choice, heroine, state.day);

  pushHistory(
    `[Day ${state.day}] 親密度 ${formatSigned(deltaAffection)} / 緊張度 ${formatSigned(deltaTension)}`,
    "strong"
  );
  pushHistory(`[Day ${state.day}] ${choice.reaction}`, "strong");

  if (state.day >= MAX_DAY) {
    state.ended = true;
    state.ending = buildEnding(heroine);
    pushHistory(`[Day ${MAX_DAY}] ${heroine.name}ルートの物語が結末へ到達した。`, "strong");
  } else {
    state.day += 1;
    pushHistory(`[Day ${state.day}] 次のシチュエーションへ。`, "normal");
  }

  saveState();
  renderAll();
  syncBgmByState();

  if (state.ended) {
    openEndingCinematic();
  }
}

function renderAll() {
  renderStartPanel();
  renderRouteHeader();
  renderScene();
  renderSidePanel();
  renderFeed();
  renderEnding();
  syncControls();
}

function renderStartPanel() {
  const heroine = getCurrentHeroine();
  const cards = dom.heroinePicker.querySelectorAll(".picker-card");
  for (const card of cards) {
    card.classList.toggle("selected", card.dataset.heroineId === state.selectedHeroineId);
  }

  if (!heroine) {
    dom.startLead.innerHTML = "付き合いたいヒロインを選択して、30日間の物語を始めよう。<br>ルートごとにシチュエーションと会話が進みます。";
    dom.startButton.textContent = "ヒロインを選択してください";
    dom.startButton.disabled = true;
    return;
  }

  if (state.ended) {
    dom.startLead.innerHTML = `${heroine.name}ルートは最終日まで進行済みです。<br>スタートして結末を確認できます。`;
    dom.startButton.textContent = "エンディングを見る";
    dom.startButton.disabled = false;
    return;
  }

  if (state.day > 1) {
    dom.startLead.innerHTML = `${heroine.name}ルートのDay ${state.day} から再開します。<br>ここから先はあなたの選択次第。`;
    dom.startButton.textContent = `Day ${state.day} から始める`;
    dom.startButton.disabled = false;
    return;
  }

  dom.startLead.innerHTML = `${heroine.name}ルートを開始します。<br>30日間の選択で、ふたりの距離を変えてください。`;
  dom.startButton.textContent = `${heroine.name}との物語を始める`;
  dom.startButton.disabled = false;
}

function renderRouteHeader() {
  const heroine = getCurrentHeroine();
  if (!heroine) {
    dom.routeTag.textContent = "ROUTE";
    dom.routeName.textContent = "ヒロインを選択してください";
    dom.routeCatch.textContent = "日ごとの選択で結末が変化します。";
    dom.dayLabel.textContent = "1 / 30";
    dom.affectionVal.textContent = "0";
    dom.tensionVal.textContent = "100";
    dom.affectionBar.style.width = "0%";
    dom.tensionBar.style.width = "100%";
    lastRenderedAffection = 0;
    lastRenderedTension = 100;
    return;
  }

  const deltaAffection = state.affection - lastRenderedAffection;
  const deltaTension = state.tension - lastRenderedTension;

  dom.routeTag.textContent = heroine.routeTag;
  dom.routeName.textContent = heroine.name;
  dom.routeCatch.textContent = heroine.catchCopy;
  dom.dayLabel.textContent = `${Math.min(state.day, MAX_DAY)} / ${MAX_DAY}`;
  dom.affectionVal.textContent = String(state.affection);
  dom.tensionVal.textContent = String(state.tension);
  dom.affectionBar.style.width = `${state.affection}%`;
  dom.tensionBar.style.width = `${state.tension}%`;

  animateMeter(dom.affectionBar, deltaAffection);
  animateMeter(dom.tensionBar, deltaTension);
  lastRenderedAffection = state.affection;
  lastRenderedTension = state.tension;
}

function renderScene() {
  const heroine = getCurrentHeroine();
  if (!heroine) {
    dom.situationBadge.textContent = "Scene";
    dom.sceneTitle.textContent = "物語の準備中";
    dom.speakerName.textContent = "Narrator";
    dom.sceneText.textContent = "スタート画面でヒロインを選択してください。";
    dom.choiceA.textContent = "ヒロイン選択待ち";
    dom.choiceB.textContent = "ヒロイン選択待ち";
    dom.sceneImage.src = heroineFallbackImage();
    dom.replacePath.textContent = "assets/scenes/heroine/day-01.png";
    return;
  }

  const day = Math.min(state.day, MAX_DAY);
  const scene = buildScene(heroine, day);
  const scenePath = getSceneImagePath(heroine.id, day);

  dom.situationBadge.textContent = scene.situation;
  dom.sceneTitle.textContent = scene.title;
  dom.speakerName.textContent = heroine.name;
  dom.sceneText.innerHTML = scene.story.replaceAll("\n", "<br>");
  dom.choiceA.textContent = scene.choices[0].text;
  dom.choiceB.textContent = scene.choices[1].text;
  dom.replacePath.textContent = scenePath;

  dom.sceneImage.onerror = () => {
    dom.sceneImage.onerror = null;
    dom.sceneImage.src = heroine.face;
  };
  dom.sceneImage.src = scenePath;
}

function renderSidePanel() {
  renderBgmToggle();
  const heroine = getCurrentHeroine();
  if (!heroine) {
    dom.heroineFace.src = heroineFallbackImage();
    dom.heroineName.textContent = "ヒロイン未選択";
    dom.heroineMood.textContent = "選択すると専用ルートが表示されます。";
    setProfileField(dom.profileNickname, "-");
    setProfileField(dom.profileAgeGrade, "-");
    setProfileField(dom.profileBirthday, "-");
    setProfileField(dom.profileBloodType, "-");
    setProfileField(dom.profileHeight, "-");
    setProfileField(dom.profileAffiliation, "-");
    setProfileField(dom.profileHobby, "-");
    setProfileField(dom.profileSpecialty, "-");
    setProfileField(dom.profileLikes, "-");
    setProfileField(dom.profileDislikes, "-");
    dom.profilePersonality.textContent = "ヒロインを選択すると性格情報が表示されます。";
    dom.profileRelation.textContent = "主人公との関係性もここに表示されます。";
    dom.profileQuote.textContent = "";
    dom.profileSource.textContent = "docs/*.md";
    return;
  }

  dom.heroineFace.src = heroine.face;
  dom.heroineName.textContent = heroine.name;
  dom.heroineMood.textContent = getMoodLine(heroine, state.affection, state.tension);

  const docProfile = getDocProfile(heroine.id);
  const basics = docProfile && docProfile.basics ? docProfile.basics : null;
  const summary = docProfile && docProfile.summary ? docProfile.summary : null;

  setProfileField(dom.profileNickname, basics ? basics.nickname : heroine.name);
  setProfileField(dom.profileAgeGrade, basics ? basics.ageGrade : "不明");
  setProfileField(dom.profileBirthday, basics ? basics.birthday : "不明");
  setProfileField(dom.profileBloodType, basics ? basics.bloodType : "不明");
  setProfileField(dom.profileHeight, basics ? basics.height : "不明");
  setProfileField(dom.profileAffiliation, basics ? basics.affiliation : "未設定");
  setProfileField(dom.profileHobby, basics ? basics.hobby : "未設定");
  setProfileField(dom.profileSpecialty, basics ? basics.specialty : "未設定");
  setProfileField(dom.profileLikes, basics ? basics.likes : "未設定");
  setProfileField(dom.profileDislikes, basics ? basics.dislikes : "未設定");
  dom.profilePersonality.textContent =
    summary && summary.personality
      ? summary.personality
      : `${heroine.name}の詳細プロフィールはdocsを参照してください。`;
  dom.profileRelation.textContent =
    summary && summary.relation ? summary.relation : "主人公との関係性はゲーム進行に応じて深まります。";
  dom.profileQuote.textContent = summary && summary.quote ? `「${summary.quote}」` : "";
  dom.profileSource.textContent = docProfile && docProfile.source ? docProfile.source : "docs/*.md";
}

function getDocProfile(heroineId) {
  const allProfiles = window.HEROINE_DOC_PROFILES;
  if (!allProfiles || typeof allProfiles !== "object") {
    return null;
  }
  return allProfiles[heroineId] || null;
}

function setProfileField(element, value) {
  if (!element) {
    return;
  }
  const text = typeof value === "string" ? value.trim() : String(value || "").trim();
  element.textContent = text || "未設定";
}

function renderFeed() {
  dom.eventFeed.innerHTML = "";
  for (const item of state.history) {
    const p = document.createElement("p");
    p.className = `feed-item${item.tone === "strong" ? " strong" : ""}`;
    p.textContent = item.text;
    dom.eventFeed.appendChild(p);
  }
}

function renderEnding() {
  if (!state.ended || !state.ending) {
    dom.endingPanel.classList.add("hidden");
    closeEndingCinematic(true);
    return;
  }

  const heroine = getCurrentHeroine();
  const endingKind = inferEndingKind(state.ending);
  const endingPath =
    heroine ? getEndingImagePath(heroine.id, endingKind) : "assets/endings/heroine-happy.png";

  dom.endingTitle.textContent = state.ending.title;
  dom.endingImagePath.textContent = endingPath;
  dom.endingImage.onerror = () => {
    dom.endingImage.onerror = null;
    dom.endingImage.src = heroine ? getSceneImagePath(heroine.id, MAX_DAY) : heroineFallbackImage();
  };
  dom.endingImage.src = endingPath;
  dom.endingText.textContent = state.ending.text;
  dom.endingPanel.classList.remove("hidden");
}

function syncControls() {
  const enableChoices = storyStarted && !!state.selectedHeroineId && !state.ended;
  dom.choiceA.disabled = !enableChoices;
  dom.choiceB.disabled = !enableChoices;
}

function getScenarioDisplayName() {
  return SCENARIO_DISPLAY_NAMES[ACTIVE_SCENARIO_ID] || ACTIVE_SCENARIO_ID;
}

function getScenarioDayOverride(day) {
  return SCENARIO_DAY_OVERRIDES[ACTIVE_SCENARIO_ID]
    ? SCENARIO_DAY_OVERRIDES[ACTIVE_SCENARIO_ID][day] || null
    : null;
}

function getScenarioHeroineSpecialOverride(heroineId, day) {
  const scenario = SCENARIO_HEROINE_SPECIAL_OVERRIDES[ACTIVE_SCENARIO_ID];
  if (!scenario || !scenario[heroineId]) {
    return null;
  }
  return scenario[heroineId][day] || null;
}

function getScenarioChoiceOverride(day) {
  const scenario = SCENARIO_CHOICE_OVERRIDES[ACTIVE_SCENARIO_ID];
  if (!scenario) {
    return null;
  }
  return scenario[day] || null;
}

function mergeChoiceOverrides(baseChoices, overrideChoices) {
  if (!Array.isArray(baseChoices) || !Array.isArray(overrideChoices)) {
    return baseChoices;
  }
  return baseChoices.map((choice, index) => ({
    ...choice,
    ...(overrideChoices[index] || {}),
  }));
}

function getEndingRule() {
  return {
    ...DEFAULT_ENDING_RULE,
    ...(SCENARIO_ENDING_RULE_OVERRIDES[ACTIVE_SCENARIO_ID] || {}),
  };
}

function createInitialRouteFlags(heroineId) {
  if (ACTIVE_SCENARIO_ID === "ver2") {
    if (heroineId === "minami") {
      return {
        trust: 1,
        suspicion: 2,
        clue: 0,
      };
    }
    if (heroineId === "aoi") {
      return {
        trust: 1,
        suspicion: 2,
        clue: 1,
      };
    }
    if (heroineId === "sakura") {
      return {
        trust: 1,
        suspicion: 2,
        clue: 1,
      };
    }
  }
  return null;
}

function normalizeRouteFlags(rawFlags, heroineId) {
  const base = createInitialRouteFlags(heroineId);
  if (!base) {
    return null;
  }
  if (!rawFlags || typeof rawFlags !== "object") {
    return { ...base };
  }

  return {
    trust: clamp(
      Number.isFinite(rawFlags.trust) ? Math.round(rawFlags.trust) : base.trust,
      ROUTE_FLAG_MIN,
      ROUTE_FLAG_MAX
    ),
    suspicion: clamp(
      Number.isFinite(rawFlags.suspicion) ? Math.round(rawFlags.suspicion) : base.suspicion,
      ROUTE_FLAG_MIN,
      ROUTE_FLAG_MAX
    ),
    clue: clamp(
      Number.isFinite(rawFlags.clue) ? Math.round(rawFlags.clue) : base.clue,
      ROUTE_FLAG_MIN,
      ROUTE_FLAG_MAX
    ),
  };
}

function applyRouteChoiceEffects(choice, heroine, day) {
  if (!choice || !heroine || !choice.routeEffects || typeof choice.routeEffects !== "object") {
    return;
  }

  const current = normalizeRouteFlags(state.routeFlags, heroine.id);
  if (!current) {
    return;
  }

  const effectMap = choice.routeEffects;
  const labels = getRouteFlagLabels(heroine.id);
  const updates = [];
  for (const key of ["trust", "suspicion", "clue"]) {
    const delta = Number.isFinite(effectMap[key]) ? Math.round(effectMap[key]) : 0;
    if (delta === 0) {
      continue;
    }
    current[key] = clamp(current[key] + delta, ROUTE_FLAG_MIN, ROUTE_FLAG_MAX);
    updates.push(`${labels[key]} ${formatSigned(delta)}`);
  }

  state.routeFlags = current;

  if (updates.length > 0) {
    pushHistory(`[Day ${day}] ${labels.prefix} ${updates.join(" / ")}`, "normal");
  }
}

function getRouteFlagLabels(heroineId) {
  if (ACTIVE_SCENARIO_ID === "ver2" && heroineId === "minami") {
    return {
      trust: "信頼",
      suspicion: "疑念",
      clue: "証拠",
      prefix: "捜査フラグ",
    };
  }
  if (ACTIVE_SCENARIO_ID === "ver2" && heroineId === "sakura") {
    return {
      trust: "信頼",
      suspicion: "亀裂",
      clue: "脱出策",
      prefix: "逃亡フラグ",
    };
  }
  if (ACTIVE_SCENARIO_ID === "ver2" && heroineId === "aoi") {
    return {
      trust: "信頼",
      suspicion: "時間圧",
      clue: "門安定",
      prefix: "星門フラグ",
    };
  }
  return {
    trust: "信頼",
    suspicion: "疑念",
    clue: "鍵",
    prefix: "ルートフラグ",
  };
}

function buildScene(heroine, day) {
  const baseTemplate = DAY_SCENES[day - 1];
  const dayOverride = getScenarioDayOverride(day);
  const base = dayOverride ? { ...baseTemplate, ...dayOverride } : baseTemplate;
  const scenarioSpecial = getScenarioHeroineSpecialOverride(heroine.id, day);
  const defaultSpecial = HEROINE_SPECIAL[heroine.id] ? HEROINE_SPECIAL[heroine.id][day] : null;
  const special = scenarioSpecial || defaultSpecial;
  const rawChoices = special && special.choices ? special.choices : base.choices;
  const useGlobalChoiceOverride = !(special && Array.isArray(special.choices));
  const sourceChoices = useGlobalChoiceOverride
    ? mergeChoiceOverrides(rawChoices, getScenarioChoiceOverride(day))
    : rawChoices;
  const plusChoiceIndex = resolvePlusChoiceIndex(sourceChoices, day);

  const scene = {
    situation: special && special.situation ? special.situation : base.situation,
    title: special && special.title ? special.title : base.title,
    story: interpolate(special && special.story ? special.story : base.story, heroine),
    choices: sourceChoices.map((choice, index) => {
      const outcome = index === plusChoiceIndex ? CHOICE_OUTCOME_PLUS : CHOICE_OUTCOME_MINUS;
      const effect = resolveChoiceEffect(choice, outcome);
      return {
        text: interpolate(choice.text, heroine),
        affection: effect.affection,
        tension: effect.tension,
        reaction: interpolate(choice.reaction, heroine),
        routeEffects: choice.routeEffects || null,
        outcome,
      };
    }),
  };

  return scene;
}

function resolvePlusChoiceIndex(choices, day) {
  if (!Array.isArray(choices) || choices.length < 2) {
    return 0;
  }

  const explicitPlusIndex = choices.findIndex((choice) => choice.outcome === CHOICE_OUTCOME_PLUS);
  const explicitMinusIndex = choices.findIndex((choice) => choice.outcome === CHOICE_OUTCOME_MINUS);

  if (
    explicitPlusIndex !== -1 &&
    explicitMinusIndex !== -1 &&
    explicitPlusIndex !== explicitMinusIndex
  ) {
    return explicitPlusIndex;
  }

  if (explicitPlusIndex !== -1) {
    return explicitPlusIndex;
  }

  const firstScore = getChoiceScore(choices[0]);
  const secondScore = getChoiceScore(choices[1]);

  if (firstScore === secondScore) {
    return day % 2 === 1 ? 0 : 1;
  }
  return firstScore > secondScore ? 0 : 1;
}

function getChoiceScore(choice) {
  const affection = Number.isFinite(choice.affection) ? choice.affection : 0;
  const tension = Number.isFinite(choice.tension) ? choice.tension : 0;
  return affection - tension;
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
    return {
      affection: affectionMagnitude,
      tension: -tensionMagnitude,
    };
  }

  return {
    affection: -affectionMagnitude,
    tension: tensionMagnitude,
  };
}

function buildEnding(heroine) {
  if (ACTIVE_SCENARIO_ID === "ver2" && heroine.id === "minami") {
    return buildMinamiDetectiveEnding(heroine);
  }
  if (ACTIVE_SCENARIO_ID === "ver2" && heroine.id === "aoi") {
    return buildAoiPortalEnding(heroine);
  }
  if (ACTIVE_SCENARIO_ID === "ver2" && heroine.id === "sakura") {
    return buildSakuraShadowEnding(heroine);
  }

  const endingRule = getEndingRule();
  const score = state.affection - state.tension * 0.35;

  if (
    score >= endingRule.happyScoreThreshold &&
    state.affection >= endingRule.happyAffectionThreshold &&
    state.tension <= endingRule.happyTensionThreshold
  ) {
    return {
      kind: "happy",
      title: `${heroine.name} ${endingRule.happyTitleSuffix}`,
      text: endingRule.happyTextTemplate.replaceAll("{hero}", heroine.name),
    };
  }

  return {
    kind: "bad",
    title: `${heroine.name} ${endingRule.badTitleSuffix}`,
    text: endingRule.badTextTemplate.replaceAll("{hero}", heroine.name),
  };
}

function buildAoiPortalEnding(heroine) {
  const flags = normalizeRouteFlags(state.routeFlags, heroine.id) || {
    trust: 0,
    suspicion: 0,
    clue: 0,
  };
  const score = state.affection - state.tension * 0.35;

  const isGoodEnding =
    flags.trust >= 7 &&
    flags.suspicion <= 6 &&
    flags.clue >= 8 &&
    score >= 60 &&
    state.affection >= 68 &&
    state.tension <= 64;

  if (isGoodEnding) {
    return {
      kind: "happy",
      title: `${heroine.name} GOOD END「星門を越えて」`,
      text:
        "門安定値が閾値を超え、あなたは" +
        `${heroine.name}と共に中世世界へ渡ることに成功した。` +
        "石畳の朝、彼女は『ここから先は二人の新生活』と微笑んだ。",
    };
  }

  const isTrueEnding =
    flags.trust >= 7 &&
    flags.suspicion <= 8 &&
    flags.clue >= 5 &&
    score >= 52 &&
    state.affection >= 63 &&
    state.tension <= 72;

  if (isTrueEnding) {
    return {
      kind: "happy",
      title: `${heroine.name} TRUE END 異世界からの手紙`,
      text:
        `${heroine.name}は期限どおり異世界へ帰還した。` +
        "別れは痛かったが、数日後に届いた手紙にはこう綴られていた。" +
        "『恋は、世界の距離より強かった』。",
    };
  }

  return {
    kind: "bad",
    title: `${heroine.name} BAD END「歪んだ門」`,
    text:
      "無理な選択で門が歪み、二人は境界の孤立領域へ取り残された。 " +
      `${heroine.name}の手は離れなかったが、帰る場所への道は見えなかった。`,
  };
}

function buildMinamiDetectiveEnding(heroine) {
  const flags = normalizeRouteFlags(state.routeFlags, heroine.id) || {
    trust: 0,
    suspicion: 0,
    clue: 0,
  };
  const score = state.affection - state.tension * 0.35;

  const isTrueEnding =
    flags.trust >= 8 &&
    flags.suspicion <= 5 &&
    flags.clue >= 8 &&
    score >= 66 &&
    state.affection >= 76 &&
    state.tension <= 58;

  if (isTrueEnding) {
    return {
      kind: "happy",
      title: `${heroine.name} TRUE END「時計塔の誓約」`,
      text:
        "黒幕は逮捕され、あなたの冤罪も正式に完全否定された。夜明けの時計塔で、" +
        `${heroine.name}は『今度は捜査じゃなくて、恋人としてあなたを守る』と告げる。`,
    };
  }

  const isGoodEnding =
    flags.trust >= 5 &&
    flags.suspicion <= 8 &&
    flags.clue >= 5 &&
    score >= 55 &&
    state.affection >= 61 &&
    state.tension <= 73;

  if (isGoodEnding) {
    return {
      kind: "happy",
      title: `${heroine.name} GOOD END「次の事件も、隣で」`,
      text:
        "犯人の逮捕には成功したが、背後の資金役は逃げたままだった。事件は続く。 " +
        `${heroine.name}はあなたに手を差し出し、『次も一緒に追う。今度は最初から相棒で』と笑った。`,
    };
  }

  return {
    kind: "bad",
    title: `${heroine.name} BAD END「疑念の雨」`,
    text:
      "疑いの連鎖は最後まで断ち切れず、あなたの立場は守り切れなかった。 " +
      `${heroine.name}は単独で突入し負傷。言えなかった言葉だけが、雨音の中に残った。`,
  };
}

function buildSakuraShadowEnding(heroine) {
  const flags = normalizeRouteFlags(state.routeFlags, heroine.id) || {
    trust: 0,
    suspicion: 0,
    clue: 0,
  };
  const score = state.affection - state.tension * 0.35;

  const isTrueEnding =
    flags.trust >= 8 &&
    flags.suspicion <= 5 &&
    flags.clue >= 8 &&
    score >= 65 &&
    state.affection >= 73 &&
    state.tension <= 57;

  if (isTrueEnding) {
    return {
      kind: "happy",
      title: `${heroine.name} TRUE END「夜明けの離脱」`,
      text:
        "一族の追跡網は切断され、{hero}は血の掟から正式に離脱した。".replaceAll(
          "{hero}",
          heroine.name
        ) +
        "新しい部屋の窓辺で、彼女は『これからは嘘じゃなく、好きって言う』とあなたの手を握った。",
    };
  }

  const isGoodEnding =
    flags.trust >= 5 &&
    flags.suspicion <= 8 &&
    flags.clue >= 5 &&
    score >= 54 &&
    state.affection >= 60 &&
    state.tension <= 72;

  if (isGoodEnding) {
    return {
      kind: "happy",
      title: `${heroine.name} GOOD END「逃亡の誓い」`,
      text:
        "追跡はまだ終わらない。それでも二人は同じ道を選び、移動し続ける生活に身を置いた。 " +
        `${heroine.name}は『安定はないけど、隣にいるなら進める』と笑った。`,
    };
  }

  return {
    kind: "bad",
    title: `${heroine.name} BAD END「消えた足音」`,
    text:
      "追跡の網を断ち切れず、{hero}はあなたを守るために姿を消した。".replaceAll(
        "{hero}",
        heroine.name
      ) + "最後の通信は短かった。『生きて。いつか、別の朝で』。",
  };
}

function getMoodLine(heroine, affection, tension) {
  if (affection >= 80 && tension <= 45) {
    return `${heroine.name}「あなたといると、自然に笑える」`;
  }
  if (affection >= 65) {
    return `${heroine.name}「もっと${heroine.style}に話せる気がする」`;
  }
  if (tension >= 70) {
    return `${heroine.name}「少し焦ってるかも。ゆっくりでいいよ」`;
  }
  return `${heroine.name}「${heroine.focus}を大事にして進みたい」`;
}

function pushHistory(text, tone) {
  state.history.unshift({ text, tone });
  if (state.history.length > 120) {
    state.history = state.history.slice(0, 120);
  }
}

function interpolate(template, heroine) {
  return template
    .replaceAll("{hero}", heroine.name)
    .replaceAll("{focus}", heroine.focus)
    .replaceAll("{dream}", heroine.dream)
    .replaceAll("{style}", heroine.style);
}

function getSceneImagePath(heroineId, day) {
  return `assets/scenes/${heroineId}/day-${String(day).padStart(2, "0")}.png`;
}

function getEndingImagePath(heroineId, endingKind) {
  return `assets/endings/${heroineId}-${endingKind}.png`;
}

function getMemorySources(heroineId) {
  const list = [];
  for (let day = 1; day <= MAX_DAY; day += 1) {
    list.push({ day, src: getSceneImagePath(heroineId, day) });
  }
  return list;
}

function getHeroine(heroineId) {
  return HEROINES.find((heroine) => heroine.id === heroineId);
}

function getCurrentHeroine() {
  if (!state.selectedHeroineId) {
    return null;
  }
  return getHeroine(state.selectedHeroineId);
}

function heroineFallbackImage() {
  return "assets/characters/minami-face.png";
}

function createDefaultState() {
  return {
    selectedHeroineId: null,
    day: 1,
    affection: 0,
    tension: 100,
    routeFlags: createInitialRouteFlags(null),
    ended: false,
    ending: null,
    history: [
      {
        text: `ヒロインを選択してスタートすると、${getScenarioDisplayName()}の30日ルートが始まります。`,
        tone: "normal",
      },
    ],
  };
}

function createRouteState(heroineId) {
  const heroine = getHeroine(heroineId);
  const base = createDefaultState();
  base.selectedHeroineId = heroineId;
  base.routeFlags = createInitialRouteFlags(heroineId);
  base.history = [
    {
      text: `${heroine ? heroine.name : "ヒロイン"}ルートを選択。${getScenarioDisplayName()} Day 1 から物語を開始できます。`,
      tone: "strong",
    },
  ];
  return base;
}

function loadState() {
  const raw = window.localStorage.getItem(SAVE_KEY);
  if (!raw) {
    return createDefaultState();
  }

  try {
    const parsed = JSON.parse(raw);
    if (!isValidState(parsed)) {
      return createDefaultState();
    }
    // Backward compatibility: migrate untouched pre-route data to latest defaults.
    if (
      parsed.day === 1 &&
      parsed.ended === false &&
      parsed.affection === 40
    ) {
      parsed.affection = 0;
    }
    if (
      parsed.day === 1 &&
      parsed.ended === false &&
      parsed.tension === 30
    ) {
      parsed.tension = 100;
    }
    if (parsed.ending && typeof parsed.ending === "object" && typeof parsed.ending.title === "string") {
      parsed.ending.title = normalizeEndingTitle(parsed.ending.title);
    }
    parsed.routeFlags = normalizeRouteFlags(parsed.routeFlags, parsed.selectedHeroineId);
    return parsed;
  } catch (error) {
    return createDefaultState();
  }
}

function normalizeEndingTitle(title) {
  if (typeof title !== "string") {
    return title;
  }
  return title
    .replace(/TRUE END「異世界からの手紙」+/g, "TRUE END 異世界からの手紙")
    .replace(/TRUE END 異世界からの手紙」+/g, "TRUE END 異世界からの手紙");
}

function saveState() {
  window.localStorage.setItem(SAVE_KEY, JSON.stringify(state));
}

function loadBgmEnabled() {
  const raw = window.localStorage.getItem(BGM_PREF_KEY);
  if (raw === null) {
    return true;
  }
  return raw !== "0";
}

function saveBgmEnabled() {
  window.localStorage.setItem(BGM_PREF_KEY, bgmEnabled ? "1" : "0");
}

function setBgmEnabled(enabled) {
  bgmEnabled = Boolean(enabled);
  saveBgmEnabled();

  if (bgmAudio) {
    bgmAudio.muted = !bgmEnabled;
  }

  if (!bgmEnabled) {
    stopBgm();
  } else {
    syncBgmByState();
  }
  renderBgmToggle();
}

function renderBgmToggle() {
  if (!dom.toggleBgmButton) {
    return;
  }
  dom.toggleBgmButton.textContent = bgmEnabled ? "BGM: ON" : "BGM: OFF";
  dom.toggleBgmButton.classList.toggle("danger", !bgmEnabled);
}

function isValidState(value) {
  if (!value || typeof value !== "object") {
    return false;
  }
  if (typeof value.day !== "number" || value.day < 1 || value.day > MAX_DAY) {
    return false;
  }
  if (typeof value.affection !== "number" || typeof value.tension !== "number") {
    return false;
  }
  if (typeof value.ended !== "boolean") {
    return false;
  }
  if (!Array.isArray(value.history)) {
    return false;
  }
  if (value.selectedHeroineId !== null && !getHeroine(value.selectedHeroineId)) {
    return false;
  }
  return true;
}

function setupBgm() {
  bgmAudio = new Audio(resolveBgmSource("daily"));
  bgmAudio.loop = true;
  bgmAudio.volume = BGM_VOLUME;
  bgmAudio.muted = !bgmEnabled;
  bgmAudio.preload = "auto";

  bgmAudio.addEventListener("error", () => {
    const path = bgmAudio && bgmAudio.src ? bgmAudio.src : resolveBgmSource(bgmMode);
    pushHistory(`BGMファイル \`${path}\` を読み込めませんでした。`, "strong");
    renderFeed();
  });
}

function tryStartBgm() {
  if (!bgmAudio || bgmStarted || !bgmEnabled) {
    return;
  }

  const playPromise = bgmAudio.play();
  if (!playPromise || typeof playPromise.then !== "function") {
    bgmStarted = true;
    return;
  }

  playPromise
    .then(() => {
      bgmStarted = true;
    })
    .catch(() => {
      // Autoplay restrictions are expected before user gestures.
    });
}

function stopBgm(options = {}) {
  if (!bgmAudio) {
    return;
  }

  const { resetPosition = false } = options;
  bgmAudio.pause();
  if (resetPosition) {
    bgmAudio.currentTime = 0;
  }
  bgmStarted = false;
}

function setBgmMode(mode) {
  if (!bgmAudio) {
    return;
  }

  const nextMode =
    mode === "happy" || mode === "bad" || mode === "teaser" ? mode : "daily";
  const nextSrc = resolveBgmSource(nextMode);
  const currentSrc = bgmAudio.src || "";
  if (bgmMode === nextMode && currentSrc === toAbsoluteMediaUrl(nextSrc)) {
    return;
  }

  bgmMode = nextMode;
  bgmStarted = false;
  bgmAudio.pause();
  bgmAudio.src = nextSrc;
  bgmAudio.load();
}

function syncBgmByState() {
  if (!storyStarted) {
    return;
  }
  if (!bgmEnabled) {
    stopBgm();
    return;
  }

  if (!state.ended || !state.ending) {
    setBgmMode("daily");
    tryStartBgm();
    return;
  }

  if (endingCinematicOpen && endingStingerShown) {
    setBgmMode("teaser");
    tryStartBgm();
    return;
  }

  const kind = inferEndingKind(state.ending);
  setBgmMode(kind === "happy" ? "happy" : "bad");
  tryStartBgm();
}

function resolveBgmSource(mode) {
  if (mode === "happy") {
    return HAPPY_END_BGM_PATH;
  }
  if (mode === "bad") {
    return BAD_END_BGM_PATH;
  }
  if (mode === "teaser") {
    return NEXT_MOVIE_BGM_PATH;
  }
  return getRouteDailyBgmPath();
}

function getRouteDailyBgmPath() {
  if (!state || !state.selectedHeroineId) {
    return DEFAULT_DAILY_BGM_PATH;
  }
  return ROUTE_DAILY_BGM_PATHS[state.selectedHeroineId] || DEFAULT_DAILY_BGM_PATH;
}

function toAbsoluteMediaUrl(path) {
  try {
    return new URL(path, window.location.href).href;
  } catch (error) {
    return path;
  }
}

function inferEndingKind(ending) {
  if (!ending) {
    return "bad";
  }
  if (ending.kind === "happy" || ending.kind === "bad") {
    return ending.kind;
  }
  if (typeof ending.title === "string" && ending.title.includes("ハッピー")) {
    return "happy";
  }
  return "bad";
}

function openEndingCinematic() {
  if (!state.ended || !state.ending) {
    return;
  }

  const heroine = getCurrentHeroine();
  if (!heroine) {
    return;
  }

  closeHamburgerMenu(true);
  const endingKind = inferEndingKind(state.ending);
  const memories = getMemorySources(heroine.id);
  endingCinematicOpen = true;
  clearEndingStingerTimer();
  hideEndingStinger();
  dom.endingCinematic.classList.remove("hidden");
  dom.endingCinematic.classList.toggle("happy", endingKind === "happy");
  dom.endingCinematic.classList.toggle("bad", endingKind !== "happy");
  dom.cinematicKind.textContent = endingKind === "happy" ? "HAPPY END CINEMATIC" : "BAD END CINEMATIC";
  dom.cinematicTitle.textContent = state.ending.title;
  dom.cinematicText.textContent = state.ending.text;

  renderMemoryRain(memories);
  startMemoryFocus(memories);
  scheduleEndingStinger();
}

function closeEndingCinematic(silent = false) {
  endingCinematicOpen = false;
  clearMemoryFocusTimer();
  clearEndingStingerTimer();
  hideEndingStinger();
  dom.endingCinematic.classList.add("hidden");
  dom.memoryRain.innerHTML = "";

  if (!silent) {
    dom.memoryFocusCaption.textContent = "Day 01";
  }

  syncBgmByState();
}

function renderMemoryRain(memories) {
  dom.memoryRain.innerHTML = "";

  for (let i = 0; i < memories.length; i += 1) {
    const memory = memories[i];
    const card = document.createElement("figure");
    card.className = "memory-card";
    card.style.setProperty("--x-start", String(randInt(6, 94)));
    card.style.setProperty("--x-drift", `${randInt(-16, 16)}vw`);
    card.style.setProperty("--delay", `${(i * 0.42).toFixed(2)}s`);
    card.style.setProperty("--duration", `${(15 + (i % 8) * 1.15).toFixed(2)}s`);
    card.style.setProperty("--rot-start", `${randInt(-12, 12)}deg`);
    card.style.setProperty("--rot-end", `${randInt(-7, 7)}deg`);

    const img = document.createElement("img");
    img.src = memory.src;
    img.alt = `Day ${String(memory.day).padStart(2, "0")} の思い出`;
    img.loading = "lazy";
    img.decoding = "async";
    img.onerror = () => {
      img.onerror = null;
      img.src = heroineFallbackImage();
    };

    card.appendChild(img);
    dom.memoryRain.appendChild(card);
  }
}

function startMemoryFocus(memories) {
  clearMemoryFocusTimer();
  if (memories.length === 0) {
    return;
  }

  let index = 0;
  const show = () => {
    const memory = memories[index];
    const title = DAY_SCENES[memory.day - 1] ? DAY_SCENES[memory.day - 1].title : "思い出";
    dom.memoryFocusImage.src = memory.src;
    dom.memoryFocusImage.onerror = () => {
      dom.memoryFocusImage.onerror = null;
      dom.memoryFocusImage.src = heroineFallbackImage();
    };
    dom.memoryFocusImage.classList.remove("focus-flash");
    void dom.memoryFocusImage.offsetWidth;
    dom.memoryFocusImage.classList.add("focus-flash");
    dom.memoryFocusCaption.textContent = `Day ${String(memory.day).padStart(2, "0")} - ${title}`;
    index = (index + 1) % memories.length;
  };

  show();
  memoryFocusTimer = window.setInterval(show, MEMORY_FOCUS_INTERVAL_MS);
}

function clearMemoryFocusTimer() {
  if (!memoryFocusTimer) {
    return;
  }
  window.clearInterval(memoryFocusTimer);
  memoryFocusTimer = null;
}

function scheduleEndingStinger() {
  if (endingStingerShown) {
    return;
  }
  clearEndingStingerTimer();
  endingStingerTimer = window.setTimeout(() => {
    endingStingerTimer = null;
    showEndingStinger();
  }, ENDING_STINGER_DELAY_MS);
}

function clearEndingStingerTimer() {
  if (!endingStingerTimer) {
    return;
  }
  window.clearTimeout(endingStingerTimer);
  endingStingerTimer = null;
}

function showEndingStinger() {
  if (!endingCinematicOpen || endingStingerShown || !state.ended || !state.ending) {
    return;
  }

  const heroine = getCurrentHeroine();
  endingStingerShown = true;
  clearMemoryFocusTimer();
  dom.stingerSequelText.textContent = "次回作に続く";
  dom.stingerImage.onerror = () => {
    dom.stingerImage.onerror = null;
    dom.stingerImage.src = heroine ? heroine.face : heroineFallbackImage();
  };
  dom.stingerImage.src = ENDING_STINGER_IMAGE_PATH;
  dom.endingStinger.classList.remove("hidden");
  if (bgmEnabled) {
    setBgmMode("teaser");
    tryStartBgm();
  }
}

function hideEndingStinger() {
  endingStingerShown = false;
  dom.endingStinger.classList.add("hidden");
  dom.stingerImage.removeAttribute("src");
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function formatSigned(value) {
  if (value > 0) {
    return `+${value}`;
  }
  return String(value);
}

function animateMeter(element, delta) {
  element.classList.remove("bump-up", "bump-down");
  if (delta > 0) {
    element.classList.add("bump-up");
  } else if (delta < 0) {
    element.classList.add("bump-down");
  } else {
    return;
  }

  window.setTimeout(() => {
    element.classList.remove("bump-up", "bump-down");
  }, 320);
}

function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

