import type {DifficultyMode, Lang, ScoopCardId} from './types';

export const UI_TEXT = {
  ja: {
    gameTitle: 'プリズンロマンス',
    tagline: '正義も悪名も無名に勝る・朝刊スニーキング♡',
    startDesc:
      '全4夜（屋上報道ヘリ決戦まで）！偽放送・所長なりすまし・ライバル記者対決・全12種レア図鑑コンプを目指せ！',
    startBtn: '潜入スタート',
    howToPlayBtn: '遊び方・操作',
    albumBtn: '激写図鑑',
    albumTitle: '📸 朝刊スクープ激写図鑑＆衣装室',
    albumLocked: '未発見スクープ',
    albumCompleteBadge: '👑 真・朝刊神!! 全12種完全コンプリート！',
    wardrobeTitle: '👔 図鑑報酬・シークレット衣装',
    equippedTag: '装備中',
    equipBtn: '着替える',
    unlockAt: (n: number) => `図鑑${n}枚で解放`,
    radarTitle: 'フロアレーダー',
    radarLegend: '●自分 👑所長 ♥現場 🎙️放送 ⚡停電 🌀ダクト 📮ゴール',
    liveSnapHud: '📸 BEST SHOT! E/Kで生激写（1.5倍＆箔押し✨）',
    scandalWebTitle: '🕸️ 今夜のスキャンダル相関図',
    menuTitle: 'ゲームメニュー',
    resumeBtn: 'ゲーム再開',
    retryNightBtn: 'この夜をやり直す',
    howToShort: '遊び方',
    toTitleBtn: 'タイトルへ',
    closeBtn: '閉じる',
    nightLabel: (lvl: number, total: number) => `夜${lvl}/${total}`,
    scoopLabel: '報道',
    disguiseShort: '看守変装',
    directorDisguiseShort: '👑所長変装',
    blackoutBadge: '🌙停電',
    broadcastBadge: '🎙️偽放送',
    comboTrending: '話題沸騰',
    comboViral: '社会現象',
    alignJustice: (v: number) => `正義+${v}`,
    alignInfamy: (v: number) => `悪名${v}`,
    alignNobody: '無名 0',
    missionPrefix: '📰号外指令:',
    missionDone: '✅ 指令達成!',
    shutterTag: '📸 激写!',
    keyHint:
      'WASD:移動(走ると足音!) ・ Shift:忍び足 ・ Space/J:不意打/潜伏/停電/放送/ダクト ・ E/K:生激写/恋文/買収/投菓子',
    htpTitle: '遊び方・スクープの極意',
    htpRow1Title: '★不意打・🎙️偽放送・⚡停電・🌀ダクト (Space/J)：',
    htpRow1Body:
      '背後強奪（所長バッジで「所長なりすまし」進化→看守が敬礼！）。🎙️放送マイクで全員集合させ、⚡停電で監視カメラ停止、🌀ダクトで瞬間ワープ！',
    htpRow2Title: '📸生激写・♡恋文・💔修羅場・🍪お菓子 (E/K)：',
    htpRow2Body:
      '現場をファインダーに収めて生激写すると1.5倍＆✨箔押し昇格！ライバル記者に横取りされる前に叩け！走ると足音リップルが出るのでShift忍び足が有効！',
    htpRow3Title: '🚁EX第4夜屋上ヘリ＆全12種図鑑：',
    htpRow3Body:
      '最終夜は報道ヘリへスクープ束を届けろ！全12種の激写カードを集めて衣装＆「真・朝刊神」称号をコンプリートしよう！',
    extraHeader: 'プリズン日報【号外】',
    stageCleared: '制覇！',
    extraTitle: 'スクープ投函成功！世間が大騒ぎ！',
    topHeadlinesLabel: '📸 今夜の激写スクープ見出し',
    nextFloorBtn: '次のステージへ潜入',
    morningHeader: '明日の朝刊・一面トップ',
    topEventsLabel: (n: number) => `📰 本日の珍事件トップ${n}`,
    reportPrefix: (i: number) => `【第${i}報】`,
    playAgainBtn: 'もう一度一面を狙う',
    gameOverTitle: '一面掲載ならず…！',
    defaultFail: '取り押さえられてしまった！',
    timeoutFail: '朝刊の印刷締め切りに間に合わなかった！',
    earnedScore: '獲得スコア',
    retryBtn: 'リトライ',
    launchReady: '潜入開始...',
    launchGo: 'GO!',
    touchSnap: '📸激写!',
    touchSnapSub: '箔押し1.5x',
    stageSelectLabel: '出撃ステージ選択（ランク＆自己ベスト）',
    modeStory: '📖 ストーリー',
    modeFree: '♾️ フリーカオス',
    freeChaosBadge: '♾️FREE',
    feverBadge: '🪩FEVER x2',
    allyBadge: (n: string) => `🤝共犯:${n}`,
    editorTitle: '✏️ 一面カスタム（写真＆スタンプ切替）',
    editorPhotoBtn: '🖼️ 写真変更',
    editorStampBtn: '🔖 スタンプ:',
    savePngBtn: '💾 PNG保存',
    tabAlbum: '📸 図鑑',
    tabShop: '🛒 裏店',
    tabTrophies: '🏆 実績',
    tabCast: '👤 名鑑',
    tabShelf: '🗞️ 本棚',
    tabStats: '📊 戦績',
    directiveTitle: '📰 編集長の特命カードを選択！',
    directiveSub: '今夜の特別ルールを1枚選んで潜入スタート！',
    directiveSkip: '特命なしで潜入',
    statsTotalScoop: '累計スクープpt',
    statsRomances: '累計恋文',
    statsAmbushes: '累計不意打ち',
    statsBananas: 'バナナ転倒',
    statsBestShots: '箔押し生激写',
    statsEavesdrops: '盗み聞きスクープ',
    statsTunnels: '脱獄トンネル開通',
    statsSRankRate: 'Sランク制覇率',
    statsTopFav: '最推しキャラ',
    resetBtn: '⚠️ セーブデータ初期化',
    resetConfirmBtn: '本当にすべて初期化しますか？（もう一度押す）',
    resetDoneToast: 'セーブデータを初期化しました',
    paradeBanner: '🚁 報道ヘリ離陸!! 世界中へ大スクープ生中継中!! 🎉',
    touchDig: '🥄掘る!',
    touchDigSub: '脱獄穴',
    touchListen: '👂盗聴!',
    touchListenSub: '休憩ネタ',
    castAffinityLabel: '推し好感度',
    shelfEmpty: 'まだ発行した朝刊がありません。ステージをクリアして一面を飾ろう！',
    issuePrefix: (n: number) => `第${n}号`,
    bgmLabel: 'BGM:',
    bgmAutoFever: '自動(フィーバー切替)',
    bodyguardBadge: (n: string) => `💪用心棒:${n}`,
    studioBtn: '🎬 3Dスタジオ',
    diffCasual: '🌿緩め',
    diffNormal: '⚖️標準',
    diffHell: '🔥地獄(2x)',
    simpleHudLabel: 'HUD:',
    simpleHudOn: 'シンプル',
    simpleHudOff: '詳細',
    touchBoxWear: '📦箱被る',
    touchBoxDrop: '📦脱ぐ',
    touchBoxSub: '段ボール',
    touchDecoy: '🧍おとり',
    touchDecoySub: 'マネキン',
    tutStep1: '① 移動して看守の死角へ！Shiftで忍び足＆段ボール箱も使えるぞ',
    tutStep2: '② 相手に近づいて E/K(恋文) or Space/J(不意打ち)でスクープ！',
    tutStep3: '③ 目標スクープ達成！緑の矢印を辿って投函ポストへ飛び込め！',
    bankLabel: '所持スクープpt',
    maxLvLabel: 'MAX',
    camNormal: '標準',
    camWide: '俯瞰',
    camClose: '近接',
    letterLove: '💌恋文',
    letterGossip: '📰挑発',
    letterPromo: '📜偽昇進',
    trophyUnlockedToast: '🏆 実績解除:',
    posterBtn: '🗞️ 一面ポスター拡大',
    posterHeader: 'プリズン日報・特大一面ポスター保存版',
    posterClose: 'ポスターを閉じる',
    destinedPrefix: '💘運命ペア(2倍):',
    safeClueShort: (c: number, n: number) => `🔐金庫${c}/${n}`,
    touchRose: '🌹花束!',
    touchRoseSub: '2人同時♡',
    touchBanana: '🍌罠設置',
    touchBananaSub: '転倒!',
    touchSafe: '🔐開錠!',
    touchSafeSub: '極秘金庫',
    touchThrow: '🍪投げる',
    touchRomance: '♡恋文',
    touchSnack: (n: number) => `菓子${n}`,
    touchExitHide: '📦出る',
    touchHide: '📦潜伏',
    touchBreaker: '⚡停電',
    touchMic: '🎙️放送',
    touchDuct: '🌀ワープ',
    touchAmbush: '★不意打',
    touchHideSub: 'ロッカー',
    touchExitSub: '解除',
    touchBreakerSub: '暗闇',
    touchMicSub: '全員誘導',
    touchDuctSub: 'ダクト',
    touchStealSub: '強奪',
    touchSneak: '忍び足',
    touchHold: '長押し',
    hidingWorldBadge: '📦 潜伏中…',
    dogPatrol: '🐕 番犬（変装無効）',
    dogAlert: '🐕 嗅ぎつけた！',
    dogTamed: '🐕♡ お菓子でデレデレ',
  },
  en: {
    gameTitle: 'PRISON ROMANCE',
    tagline: 'FAME OR INFAMY — STEAL TOMORROW’S FRONT PAGE ♡',
    startDesc:
      '4 Nights to the Rooftop Press Heli! Fake PA broadcasts, Director impersonation, Rival Paparazzi & 12-card Album!',
    startBtn: 'START HEIST',
    howToPlayBtn: 'HOW TO PLAY',
    albumBtn: 'ALBUM',
    albumTitle: '📸 SCOOP ALBUM & WARDROBE',
    albumLocked: 'UNDISCOVERED SCOOP',
    albumCompleteBadge: '👑 TRUE PRESS GOD!! ALL 12 CARDS COMPLETE!',
    wardrobeTitle: '👔 ALBUM REWARD OUTFITS',
    equippedTag: 'EQUIPPED',
    equipBtn: 'EQUIP',
    unlockAt: (n: number) => `Unlock at ${n} cards`,
    radarTitle: 'FLOOR RADAR',
    radarLegend: '●You 👑Boss ♥Drama 🎙️PA ⚡Power 🌀Vent 📮Goal',
    liveSnapHud: '📸 BEST SHOT! Press E/K to Snap (1.5x & Gold Foil ✨)',
    scandalWebTitle: '🕸️ TONIGHT’S SCANDAL WEB',
    menuTitle: 'GAME MENU',
    resumeBtn: 'RESUME',
    retryNightBtn: 'RETRY NIGHT',
    howToShort: 'HOW TO PLAY',
    toTitleBtn: 'TITLE',
    closeBtn: 'CLOSE',
    nightLabel: (lvl: number, total: number) => `N${lvl}/${total}`,
    scoopLabel: 'SCOOP',
    disguiseShort: 'CAP',
    directorDisguiseShort: '👑DIRECTOR',
    blackoutBadge: '🌙DARK',
    broadcastBadge: '🎙️PA LIVE',
    comboTrending: 'TRENDING',
    comboViral: 'VIRAL',
    alignJustice: (v: number) => `HERO +${v}`,
    alignInfamy: (v: number) => `INFAMY ${v}`,
    alignNobody: 'NOBODY 0',
    missionPrefix: '📰EXTRA MISSION:',
    missionDone: '✅ MISSION CLEAR!',
    shutterTag: '📸 SNAP!',
    keyHint:
      'WASD:Move(Run makes noise!) • Shift:Sneak • Space/J:Bonk/Hide/Power/PA/Vent • E/K:Snap/Love/Bribe/Toss',
    htpTitle: 'HOW TO MAKE HEADLINES',
    htpRow1Title: '★Bonk / 🎙️PA Mic / ⚡Blackout / 🌀Vent (Space/J):',
    htpRow1Body:
      'Steal the Director’s Badge so guards SALUTE you! Use 🎙️PA Mic to rally the whole floor, ⚡Breaker to kill cameras, and 🌀Air Vents to warp!',
    htpRow2Title: '📸Live Snap / ♡Love / 💔Triangle / 🍪Snack (E/K):',
    htpRow2Body:
      'Snap live drama in the viewfinder for 1.5x & ✨Gold Foil! Stop Rival Paparazzi from poaching your scoops! Running emits sound ripples—hold Shift to sneak!',
    htpRow3Title: '🚁Night 4 Rooftop Heli & 12-Card Album:',
    htpRow3Body:
      'Deliver your final scoop to the Press Helicopter on Night 4! Collect all 12 illustrated cards to unlock outfits & the TRUE PRESS GOD title!',
    extraHeader: 'THE PRISON TIMES [EXTRA]',
    stageCleared: 'CLEARED!',
    extraTitle: 'SCOOP DROPPED! THE CITY GOES WILD!',
    topHeadlinesLabel: '📸 TONIGHT’S FRONT-PAGE SCOOPS',
    nextFloorBtn: 'NEXT STAGE',
    morningHeader: 'THE PRISON TIMES — FRONT PAGE',
    topEventsLabel: (n: number) => `📰 TOP ${n} SCANDALS OF THE NIGHT`,
    reportPrefix: (i: number) => `#${i} `,
    playAgainBtn: 'CHASE ANOTHER FRONT PAGE',
    gameOverTitle: 'KILLED AT PRESS…!',
    defaultFail: 'Busted red-handed!',
    timeoutFail: 'Missed the morning print deadline!',
    earnedScore: 'SCORE',
    retryBtn: 'TRY AGAIN',
    launchReady: 'SNEAK IN...',
    launchGo: 'GO!',
    touchSnap: '📸SNAP!',
    touchSnapSub: 'FOIL 1.5x',
    stageSelectLabel: 'SELECT NIGHT (RANK & BEST)',
    modeStory: '📖 STORY',
    modeFree: '♾️ FREE CHAOS',
    freeChaosBadge: '♾️FREE',
    feverBadge: '🪩FEVER x2',
    allyBadge: (n: string) => `🤝ALLY:${n}`,
    editorTitle: '✏️ CUSTOMIZE FRONT PAGE',
    editorPhotoBtn: '🖼️ SWAP PHOTO',
    editorStampBtn: '🔖 STAMP:',
    savePngBtn: '💾 SAVE PNG',
    tabAlbum: '📸 ALBUM',
    tabShop: '🛒 SHOP',
    tabTrophies: '🏆 TROPHIES',
    tabCast: '👤 CAST',
    tabShelf: '🗞️ SHELF',
    tabStats: '📊 STATS',
    directiveTitle: '📰 PICK TODAY’S EDITOR DIRECTIVE!',
    directiveSub: 'Choose 1 special roguelike rule card for tonight’s run!',
    directiveSkip: 'Start Without Directive',
    statsTotalScoop: 'Lifetime Scoop Pts',
    statsRomances: 'Total Love Letters',
    statsAmbushes: 'Total Ambushes',
    statsBananas: 'Banana Slips',
    statsBestShots: 'Gold Foil Snaps',
    statsEavesdrops: 'Coffee Eavesdrops',
    statsTunnels: 'Tunnels Dug',
    statsSRankRate: 'S-Rank Clear Rate',
    statsTopFav: 'Top Favorite Cast',
    resetBtn: '⚠️ Reset Local Progress',
    resetConfirmBtn: 'Confirm Full Reset? (Tap Again)',
    resetDoneToast: 'Local save data reset!',
    paradeBanner: '🚁 PRESS HELI LIFTOFF!! BROADCASTING LIVE WORLDWIDE!! 🎉',
    touchDig: '🥄DIG!',
    touchDigSub: 'TUNNEL',
    touchListen: '👂EAVES',
    touchListenSub: 'COFFEE',
    castAffinityLabel: 'Affinity',
    shelfEmpty: 'No published front pages yet. Clear a stage to archive your cover!',
    issuePrefix: (n: number) => `ISSUE #${n}`,
    bgmLabel: 'BGM:',
    bgmAutoFever: 'Auto (Fever Mix)',
    bodyguardBadge: (n: string) => `💪GUARD:${n}`,
    studioBtn: '🎬 3D STUDIO',
    diffCasual: '🌿CASUAL',
    diffNormal: '⚖️NORMAL',
    diffHell: '🔥HELL 2x',
    simpleHudLabel: 'HUD:',
    simpleHudOn: 'Simple',
    simpleHudOff: 'Full',
    touchBoxWear: '📦BOX ON',
    touchBoxDrop: '📦DROP',
    touchBoxSub: 'STEALTH',
    touchDecoy: '🧍DECOY',
    touchDecoySub: 'BAIT',
    tutStep1: 'Step 1: Move behind guards! Hold Shift to sneak or grab the Cardboard Box!',
    tutStep2: 'Step 2: Approach any NPC & tap E/K (Love) or Space/J (Bonk) for a scoop!',
    tutStep3: 'Step 3: Scoop ready! Follow the green arrow to the Postbox!',
    bankLabel: 'Scoop Bank',
    maxLvLabel: 'MAX',
    camNormal: 'STD',
    camWide: 'WIDE',
    camClose: 'CLOSE',
    letterLove: '💌LOVE',
    letterGossip: '📰GOSSIP',
    letterPromo: '📜PROMO',
    trophyUnlockedToast: '🏆 TROPHY UNLOCKED:',
    posterBtn: '🗞️ FULLSCREEN POSTER',
    posterHeader: 'THE PRISON TIMES • COLLECTOR FRONT-PAGE POSTER',
    posterClose: 'CLOSE POSTER',
    destinedPrefix: '💘TREND PAIR (2x):',
    safeClueShort: (c: number, n: number) => `🔐SAFE ${c}/${n}`,
    touchRose: '🌹ROSES!',
    touchRoseSub: '2x CHARM',
    touchBanana: '🍌TRAP',
    touchBananaSub: 'SLIP!',
    touchSafe: '🔐CRACK!',
    touchSafeSub: 'SAFE',
    touchThrow: '🍪TOSS',
    touchRomance: '♡LOVE',
    touchSnack: (n: number) => `SNACK ${n}`,
    touchExitHide: '📦EXIT',
    touchHide: '📦HIDE',
    touchBreaker: '⚡DARK',
    touchMic: '🎙️PA MIC',
    touchDuct: '🌀WARP',
    touchAmbush: '★BONK',
    touchHideSub: 'LOCKER',
    touchExitSub: 'OUT',
    touchBreakerSub: 'POWER',
    touchMicSub: 'RALLY',
    touchDuctSub: 'VENT',
    touchStealSub: 'STEAL',
    touchSneak: 'SNEAK',
    touchHold: 'HOLD',
    hidingWorldBadge: '📦 HIDING…',
    dogPatrol: '🐕 K9 (NO DISGUISE)',
    dogAlert: '🐕 SNIFFED OUT!',
    dogTamed: '🐕♡ SNACK PUPPY!',
  },
} as const;

export function getText(lang: Lang) {
  return UI_TEXT[lang];
}

const TRUE_ENDINGS: Record<
  string,
  {
    jaTitle: string;
    jaSub: string;
    enTitle: string;
    enSub: string;
    cardId: ScoopCardId;
  }
> = {
  director: {
    jaTitle: '【真END♡独占対談】所長・ヴィクトリアと禁断のペア一面スクープ!!',
    jaSub: '好感度MAX♥5達成！「この監獄で私を落としたのはあなただけよ♡」',
    enTitle: '[TRUE END ♡] Exclusive Duo Interview with Director Victoria!!',
    enSub: 'Max Affinity ♥5! "You are the only trickster who won my heart ♡"',
    cardId: 'director_scandal',
  },
  boss_inmate: {
    jaTitle: '【真END💪相棒宣言】伝説の番長と最強コンビ結成・監獄を完全制覇!!',
    jaSub: '好感度MAX♥5達成！「お前とのタッグなら世界一のスクープも楽勝だぜ！」',
    enTitle: '[TRUE END 💪] Unstoppable Duo with the Prison Boss Takes the Press!!',
    enSub: 'Max Affinity ♥5! "With you as my partner, we own tomorrow’s headlines!"',
    cardId: 'justice_hero',
  },
  warden: {
    jaTitle: '【真END♡特別号】鬼看守長が完全デレ化!? 秘密のツーショット特写!!',
    jaSub: '好感度MAX♥5達成！「職務中だけど…あなたの記事だけは応援してるわ♡」',
    enTitle: '[TRUE END ♡] Senior Warden’s Secret Confession Graces the Front Page!!',
    enSub: 'Max Affinity ♥5! "Strictly off the record... I’m your #1 fan ♡"',
    cardId: 'forbidden_rendezvous',
  },
  k9: {
    jaTitle: '【真END🐕♡】名犬ポチ＆クロと大人気コンビ爆誕！全国がほっこり涙!!',
    jaSub: '好感度MAX♥5達成！お菓子で結ばれた最強バディに写真集オファー殺到！',
    enTitle: '[TRUE END 🐕♡] Prison K9 & Trickster Steal Every Reader’s Heart!!',
    enSub: 'Max Affinity ♥5! Bonded over snacks—publishers are begging for a sequel!',
    cardId: 'k9_sweetheart',
  },
  informant: {
    jaTitle: '【真END🕶️】敏腕情報屋とスクープ編集部設立！朝刊界の頂点へ!!',
    jaSub: '好感度MAX♥5達成！「私たちのネタ網から逃げられる看守はいないね♡」',
    enTitle: '[TRUE END 🕶️] Mastermind Informant & You Launch a Tabloid Empire!!',
    enSub: 'Max Affinity ♥5! "No secret in this prison escapes our front page!"',
    cardId: 'broadcast_prank',
  },
  rival_paparazzi: {
    jaTitle: '【真END📷】宿敵ジロウと和解＆最強パパラッチ同盟が誕生!!',
    jaSub: '好感度MAX♥5達成！「お前のシャッターセンスには完敗だ…組もうぜ！」',
    enTitle: '[TRUE END 📷] Arch-Rival Jiro Joins Forces for the Ultimate Front Page!!',
    enSub: 'Max Affinity ♥5! "Your framing beat me fair and square—let’s team up!"',
    cardId: 'rival_paparazzi_ko',
  },
  guard: {
    jaTitle: '【真END♡】巡回看守たち全員がファンクラブ結成!? 伝説の愛され囚人!!',
    jaSub: '好感度MAX♥5達成！「サインください！明日の朝刊も絶対買います♡」',
    enTitle: '[TRUE END ♡] Cellblock Guards Launch an Official Fan Club for You!!',
    enSub: 'Max Affinity ♥5! "Sign our caps! We’re buying tomorrow’s paper ♡"',
    cardId: 'forbidden_rendezvous',
  },
};

export function computeMorningHeadlineLocalized(
  lang: Lang,
  alignment: number,
  romance: number,
  ambush: number,
  bribe: number,
  couples: number,
  triangles: number,
  scuffles: number,
  directorHit: boolean,
  musicalTriggered: boolean,
  allCardsComplete: boolean,
  maxAffinityKey?: string | null,
  difficulty: DifficultyMode = 'normal',
): {
  title: string;
  badge: string;
  sub: string;
  featuredCardId: ScoopCardId;
} {
  const hellPrefix =
    difficulty === 'hell' ? (lang === 'en' ? '🔥HELL • ' : '🔥地獄制覇・') : '';

  if (maxAffinityKey && TRUE_ENDINGS[maxAffinityKey]) {
    const te = TRUE_ENDINGS[maxAffinityKey];
    return {
      title: lang === 'en' ? te.enTitle : te.jaTitle,
      badge: `${hellPrefix}${lang === 'en' ? 'TRUE END ♥5' : '真END ♥5独占'}`,
      sub: lang === 'en' ? te.enSub : te.jaSub,
      featuredCardId: te.cardId,
    };
  }
  if (allCardsComplete) {
    return lang === 'en'
      ? {
          title: '👑 TRUE PRESS GOD!! EVERY PRISON SCANDAL CAPTURED IN HISTORY!!',
          badge: 'MYTHIC • TRUE PRESS GOD',
          sub: 'All 12 legendary scoops immortalized on the Rooftop Press Helicopter broadcast!',
          featuredCardId: musicalTriggered ? 'prison_musical' : 'director_scandal',
        }
      : {
          title: '👑 真・朝刊神降臨!! 全12種の監獄スキャンダルを完全制覇!!',
          badge: '神話級・真の朝刊神',
          sub: '屋上報道ヘリから全世界へ生中継！歴史上もっとも有名な伝説のスター誕生！',
          featuredCardId: musicalTriggered ? 'prison_musical' : 'director_scandal',
        };
  }
  if (musicalTriggered) {
    return lang === 'en'
      ? {
          title: 'MIDNIGHT PRISON MUSICAL!! ENTIRE CELLBLOCK ERUPTS IN LOVE & CHAOS!!',
          badge: 'UR EXCLUSIVE • CHAOS MAESTRO',
          sub: 'Broadcast pranks, love letters, and brawls fused into the scoop of the millennium!',
          featuredCardId: 'prison_musical',
        }
      : {
          title: '【神回】全看守大集合・監獄ミュージカル!! 恋と乱闘の空前絶後カオス!!',
          badge: 'UR特写・カオス演出王',
          sub: '偽放送と恋文と乱闘が同時爆発！朝刊は100万部増刷の社会現象に！',
          featuredCardId: 'prison_musical',
        };
  }
  if (directorHit) {
    return lang === 'en'
      ? {
          title: 'CENTURY’S BIGGEST LEAK!! PRISON DIRECTOR CAUGHT IN SCANDAL!!',
          badge: 'UR EXCLUSIVE • PRESS LEGEND',
          sub: 'The untouchable Director made front-page history—copies sold out nationwide!',
          featuredCardId: 'director_scandal',
        }
      : {
          title: '世紀の大スクープ!! 難攻不落の所長を完全攻略・独占激写!!',
          badge: 'UR特写・伝説の朝刊王',
          sub: '最高権力者のスキャンダルに全国が激震！明日の朝刊はプレミア即完売！',
          featuredCardId: 'director_scandal',
        };
  }
  if (triangles >= 1) {
    return lang === 'en'
      ? {
          title: 'EXPLOSIVE PRISON LOVE TRIANGLE CAUGHT ON CAMERA!!',
          badge: 'SSR • DRAMA MONARCH',
          sub: 'Guards and inmates tangled in an unforgettable midnight love storm!',
          featuredCardId: 'love_triangle',
        }
      : {
          title: '前代未聞の獄中・禁断三角関係を激写♡ 刑務所が修羅場に!!',
          badge: 'SSR・修羅場プロデューサー',
          sub: '看守も囚人も入り乱れる激しい恋の嵐に、朝刊は即完売の社会現象！',
          featuredCardId: 'love_triangle',
        };
  }
  if (alignment >= 40) {
    return lang === 'en'
      ? {
          title: 'PRISON HERO RISES! BOSS TKO’D & FORBIDDEN LOVE BLOOMS ♡',
          badge: 'SSR • JUSTICE STAR',
          sub: 'Righteous justice and secret romance stole every reader’s heart!',
          featuredCardId: 'justice_hero',
        }
      : {
          title: '正義の獄中ヒーロー誕生！番長を成敗し禁断の恋も成就♡',
          badge: 'SSR・正義の模範スター',
          sub: '悪を挫き恋を繋ぐ姿に全国が熱狂！「正義でも無名に勝る」を体現！',
          featuredCardId: 'justice_hero',
        };
  }
  if (scuffles >= 1 || bribe >= 2) {
    return lang === 'en'
      ? {
          title: 'SNACK BRIBES SPARK WILD CELLBLOCK BRAWL! FRONT PAGE CHAOS!',
          badge: 'SR • SHADOW FIXER',
          sub: 'Sweet treats turned guards into chaos agents overnight!',
          featuredCardId: 'cellblock_brawl',
        }
      : {
          title: 'お菓子で買収＆大乱闘！？前代未聞の獄中スキャンダル発覚！',
          badge: 'SR・闇の交渉人',
          sub: '甘い差し入れと巧みな陽動で刑務所の裏ルールを完全支配！',
          featuredCardId: 'cellblock_brawl',
        };
  }
  if (alignment <= -40 || ambush >= romance + 2) {
    return lang === 'en'
      ? {
          title: 'NOTORIOUS PHANTOM STEALS GEAR & RULES THE NIGHT!',
          badge: 'R • INFAMY PHANTOM',
          sub: 'Even the Wardens lost their hats in this legendary midnight heist!',
          featuredCardId: 'phantom_heist',
        }
      : {
          title: '悪名高き監獄の怪盗！看守装備を奪い尽くし夜を完全制圧！',
          badge: 'R・カリスマ怪盗王',
          sub: '看守長すら手玉に取る華麗な手口に読者騒然！明日の朝刊を完全ジャック！',
          featuredCardId: 'phantom_heist',
        };
  }
  if (couples >= 1 || romance >= 2) {
    return lang === 'en'
      ? {
          title: 'CUPID BEHIND BARS ♡ SECRET RENDEZVOUS ROCKS THE CELLBLOCK!',
          badge: 'R • ROMANCE SCOOP',
          sub: 'Love letters flew all night as guards and inmates fell head over heels!',
          featuredCardId: 'forbidden_rendezvous',
        }
      : {
          title: '監獄の恋のキューピッド♡ 禁断ロマンス密会が大爆発！',
          badge: 'R・恋愛スクープ王',
          sub: '看守も囚人も次々メロメロ、刑務所全体が秘密のラブコメ状態に！？',
          featuredCardId: 'forbidden_rendezvous',
        };
  }
  return lang === 'en'
    ? {
        title: 'LOVE, BRAWLS & BRIBES! A NEW PRISON SUPERSTAR IS BORN!',
        badge: 'FRONT PAGE STAR',
        sub: 'Fame or infamy beats being nobody—everyone is talking about you!',
        featuredCardId: 'forbidden_rendezvous',
      }
    : {
        title: '恋も暴力も買収も思いのまま！令和最大の監獄スター誕生！',
        badge: '一面独占・伝説のスクープ王',
        sub: '正義でも悪名でも無名に勝る！明日の朝刊はあなたの話題で持ちきり！',
        featuredCardId: 'forbidden_rendezvous',
      };
}
