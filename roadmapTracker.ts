export interface RoadmapBatchSummary {
  batch: number;
  range: string;
  titleJa: string;
  titleEn: string;
  doneCount: number;
  totalCount: number;
  status: 'complete' | 'in_progress' | 'upcoming';
  highlightsJa: string[];
  highlightsEn: string[];
}

export const ROADMAP_BATCHES: RoadmapBatchSummary[] = [
  {
    batch: 1,
    range: '#001〜#100',
    titleJa: 'カテゴリ1：新ステージ全20夜＆3Dギミック100種',
    titleEn: 'Cat 1: 20 Full Nights & 100 3D Stage Gimmicks',
    doneCount: 100,
    totalCount: 100,
    status: 'complete',
    highlightsJa: [
      '#001〜#010：EX第11〜20夜（海底・特急・サーカス・忍者・空中植物園・時計塔・ピラミッド・スイーツ・図書館・月面基地）全10夜完走！',
      '#011〜#082：回転ドア・油圧リフト・逆転コンベア・テレポーター・スロー砂時計・ハック端末・願いの噴水・巨大鐘時計・新聞印刷機・木箱破壊など全40種超インタラクティブ3Dギミック完全統合！',
      '#083〜#100：カメラ死角ガイド・天候変化・背景周回ビークル・隠し壁落書きアート20箇所・撮影用照明カラー盤6種・無限ダンジョン自動生成フロア（#100）実装完了！',
    ],
    highlightsEn: [
      '#001–#010: All 10 EX Nights (N11–N20: Abyss, Express, Circus, Ninja, Jungle, Clock Tower, Pyramid, Sweets, Library, Lunar Base)!',
      '#011–#082: Unified 3D Gimmick Engine — Revolving Doors, Hydraulic Lifts, Teleporters, Slow-Mo Hourglass, Hack Terminals, Wishing Fountain, Bell Clock, Printing Press & more!',
      '#083–#100: Camera Blind-Spot Paint, Mid-Night Weather Shifts, Perimeter Vehicles, 20 Hidden Graffiti Murals, Floor Lighting Console & Infinite Procedural Dungeon (#100)!',
    ],
  },
  {
    batch: 2,
    range: '#101〜#200',
    titleJa: 'カテゴリ2：新NPC・動物・性格AI＆掛け合い100種',
    titleEn: 'Cat 2: New NPCs, Animals, Trait AI & Banter (100)',
    doneCount: 100,
    totalCount: 100,
    status: 'complete',
    highlightsJa: [
      '#101〜#120/#174〜#195：詩人ポエマー・TVアナウンサーリナ・占い師ルナ・曲芸師アクロ・大富豪VIPリッチ・極秘査察官グランデ・カメラ修理工ゲン・お天気ソラほか全22種NPC完走！',
      '#121〜#130：伝書バトポッポ・お昼寝パンダモフ・お祭りペンギンペン太・温泉カピバラユズ・脱走ウサギピョン・名馬プリンス・看板猫ミケ・ニワトリ全動物実装！',
      '#131〜#200：性格タグ全16種・番長vs看守長睨み合い・箱コーヒーコント・好感度♥5見逃し特典・停電懐中電灯・名鑑セリフ再生＆相関図・推しパートナー指名・全員集合グランドパレード（#200）完全達成！',
    ],
    highlightsEn: [
      '#101–#120/#174–#195: 22 Unique NPC Roles incl. Poet, TV Anchor Rina, Fortune Teller Luna, Acrobat, VIP Rich, Inspector Grande, Camera Mechanic & Weather Caster!',
      '#121–#130: Full 3D Companion Animals — Carrier Pigeon Poppo, Nap Panda Mofu, Slide Penguin Penta, Spa Capybara Yuzu & Hop Bunny Pyon!',
      '#131–#200: 16 Guard Traits, Boss-vs-Warden Standoff, Box Coffee Gag, ♥5 Forgiveness Shield, Blackout Flashlights, Cast Quote/Relations, Today’s Partner & Grand Finale Cast Parade (#200)!',
    ],
  },
  {
    batch: 3,
    range: '#201〜#300',
    titleJa: 'カテゴリ3：新ガジェット・変装＆アクション100種',
    titleEn: 'Cat 3: New Gadgets, Disguises & Actions (100)',
    doneCount: 100,
    totalCount: 100,
    status: 'complete',
    highlightsJa: [
      '#201〜#230：ブーブークッション(💨)・紙吹雪クラッカー砲(🎉)・ミニディスコボール(🪩)・怪盗グラップルフック(🪝)・レーザー反射鏡シールド(🛡️)ほか全21種ガジェット完走！',
      '#231〜#260：コメディ変装全7種（シェフ・医者・清掃員・忍者🥷・貴族🎩・宇宙飛行士🧑‍🚀・ゆるキャラ🐻）＆開幕変装ラック選択＋緊急回避・口笛・決めポーズ(G)！',
      '#286〜#300：ガジェット合成工房（3大レシピ融合）・ガジェット熟練度バッジ（銅/銀/金+20%得点）・全54種図鑑達成！',
    ],
    highlightsEn: [
      '#201–#230: 21 Total Gadgets incl. Whoopee Cushion (💨), Confetti Cannon (🎉), Mini Disco Ball (🪩), Grapple Hook (🪝) & Laser Mirror Shield (🛡️)!',
      '#231–#260: 7 Comedy Disguises (Chef, Doctor, Janitor, Ninja 🥷, Noble 🎩, Astronaut 🧑‍🚀, Mascot 🐻) + Starter Disguise Rack, Dodge Roll, Whistle & Stylish Pose (G)!',
      '#286–#300: Gadget Crafting Bench (3 Fusion Recipes), Gadget Mastery Badges (Bronze/Silver/Gold +20% Score) & 54 Total Scoop Cards!',
    ],
  },
  {
    batch: 4,
    range: '#301〜#400',
    titleJa: 'カテゴリ4：恋愛・修羅場・噂連鎖＆カオス連動100種',
    titleEn: 'Cat 4: Romance, Drama, Rumor Chains & Chaos (100)',
    doneCount: 100,
    totalCount: 100,
    status: 'complete',
    highlightsJa: [
      '#301〜#315：突発監獄カオスイベント全15種（ファッションショー・大運動会・模擬チャペル挙式・防災訓練・ゴシップ嵐・枕投げ大会・料理対決・スター公開審査・猫集会・大福引き他）完走！',
      '#321〜#360：看守公認ファンクラブ結成(💖+25%)・監獄五角関係愛のビッグバンUR(+1000pt)・噂連鎖ドミノチェイン・手紙全5種（熱烈ファンレター⭐＆ニセ破局💔追加）実装！',
      '#361〜#400：カオスヒート100%で「🌈超カオスカーニバル(1.8x)」発動・今夜の全キャスト＆名場面エンドロール劇場（🎬）・全58種激写図鑑達成！',
    ],
    highlightsEn: [
      '#301–#315: 15 Live Chaos Events (Fashion Show, Sports Fest, Chapel Wedding, Fire Drill, Gossip Storm, Pillow Fight, Cooking Duel, Audition, Cat Rally, Raffle & more)!',
      '#321–#360: Guard Fan Club (💖+25%), UR Love Pentagon Big Bang (+1000pt), Rumor Domino Chain & 5 Letter Types (added Fan Mail ⭐ & Fake Breakup 💔)!',
      '#361–#400: 100% Chaos Heat Super Carnival (1.8x), End-of-Night Cast Credits Roll Theater (🎬) & 58 Total Scoop Cards!',
    ],
  },
  {
    batch: 5,
    range: '#401〜#500',
    titleJa: 'カテゴリ5：朝刊・見出し・激写図鑑60種＆演出100種',
    titleEn: 'Cat 5: Front Page, Headlines & 60-Card Album (100)',
    doneCount: 100,
    totalCount: 100,
    status: 'complete',
    highlightsJa: [
      '#401〜#430：ネオノワール激写図鑑 全60種完全達成！レア度内訳カウンター（R/SR/SSR/UR）＆キーワード検索・フィルター完備！',
      '#431〜#465：ポインター連動3Dチルト箔押しホログラム・新聞紙質全6種（ヴィンテージ/純白/ピンク/黒金VIP/サイバー電脳/桜限定）・見出しカスタム＆3語ミキサー実装！',
      '#471〜#500：今夜の珍事件から自動生成する「📖 4コマあらすじ漫画＆PNG保存」＆「🎞️ 朝刊アーカイブシアター（全号外スライド劇場）」完全実装！',
    ],
    highlightsEn: [
      '#401–#430: Full 60-Card Neo-Noir Scoop Album with R/SR/SSR/UR rarity breakdown & instant keyword search!',
      '#431–#465: Interactive 3D Pointer-Tilt Foil Hologram, 6 Newspaper Paper Styles (Vintage/White/Pink/VIP Gold/Cyber/Sakura) & Custom Headline Word Mixer!',
      '#471–#500: Auto-Generated 4-Panel Comedy Strip with PNG Export (📖) & Widescreen Front-Page Archive Theater (🎞️)!',
    ],
  },
  {
    batch: 6,
    range: '#501〜#600',
    titleJa: 'カテゴリ6：3Dフォトスタジオ・着せ替え＆アクセ100種',
    titleEn: 'Cat 6: 3D Photo Studio, Outfits & Accessories (100)',
    doneCount: 100,
    totalCount: 100,
    status: 'complete',
    highlightsJa: [
      '#501〜#530：3Dスタジオ超進化！最大7人/動物集合（名馬プリンス＆パンダモフ追加）・3D撮影小物5種（ピアノ/ケーキ/ソファ/赤絨毯/ハートアーチ）・2人同時吹き出し・仰角＆ダッチチルト・縦/正方形/横3規格PNG保存・プリセット3枠保存！',
      '#531〜#565：プレイヤー着せ替え衣装全10種（名探偵・夜桜振袖・サイバー・舞踏会・シノビ・ディスコ・真朝刊神を追加）・3Dアクセ全20種＆4部位同時装備（頭＋顔＋背中＋相棒）！',
      '#566〜#600：カスタム衣装カラーパレット全10種（オーロラ・ワイン・ムーンライト・マカロン追加）＆プレイ中＋スタジオ完全同期！',
    ],
    highlightsEn: [
      '#501–#530: 3D Studio Mega Upgrade — Up to 7 Cast/Animals, 5 3D Props (Piano/Cake/Sofa/Carpet/Heart Arch), Dual Speech Bubbles, Pitch/Roll Angles, 3 Export Aspect Ratios & 3 Saved Presets!',
      '#531–#565: 10 Unlockable Player Outfits with real perks + 20 3D Accessories with Simultaneous 4-Slot Equip (Head + Face + Back + Buddy)!',
      '#566–#600: 10 Custom Color Palettes (added Aurora, Velvet Wine, Moonlight Silver & Pastel Macaron) synced across Live 3D & Studio!',
    ],
  },
  {
    batch: 7,
    range: '#601〜#700',
    titleJa: 'カテゴリ7：新モード・縛り・RTA・実績100種',
    titleEn: 'Cat 7: Game Modes, Modifiers, RTA & Trophies (100)',
    doneCount: 100,
    totalCount: 100,
    status: 'complete',
    highlightsJa: [
      '#601〜#620：新モード3種追加（🧩詰将棋ステルス・パズル全5問／📸75秒ノーバトル激写サファリ／👑オールスター所長ボスタワー2x）＆RTA即リトライボタン完備！',
      '#621〜#650：縛りルール全8種（素手ステルス・高速看守・開幕手配★5・超短期締切-35%・完全無発見ゴースト追加）＆ローグライク編集長特命カード全12種へ拡張！',
      '#651〜#700：実績トロフィー全24種達成＆全8種マルチエンディングを回収・閲覧できる「🎬 ED図鑑」をアーカイブへ完全実装！',
    ],
    highlightsEn: [
      '#601–#620: 3 New Modes — 🧩 5 Curated Stealth Puzzles, 📸 75s Peaceful Photo Safari & 👑 All-Star Boss Tower (2x) + 1-Tap RTA Quick Retry!',
      '#621–#650: 8 Challenge Modifiers (added No Gadgets, Turbo Guards, Start Wanted ★5, Short Clock -35%, Zero-Spot Ghost) & 12 Roguelike Editor Directives!',
      '#651–#700: 24 Achievements / Trophies & Collectible 8-Ending Gallery Tab (🎬 ENDINGS) inside the Archive!',
    ],
  },
  {
    batch: 8,
    range: '#701〜#800',
    titleJa: 'カテゴリ8：サウンド・BGM・SE・ボイス＆振動100種',
    titleEn: 'Cat 8: Audio, Dynamic BGM, SFX & Haptics (100)',
    doneCount: 100,
    totalCount: 100,
    status: 'complete',
    highlightsJa: [
      '#701〜#730：動的BGMテンポ制御（警戒1.12x／フィーバー1.08x／スロー砂時計0.86x）・BGM自動ダッキング・コンボ音階チャイム・ピンチ心音鼓動を完全実装！',
      '#735〜#765：プロシージャル環境音エンジン4種（深夜の雨／海風波音／宇宙ハミング／ジャズ喧騒）＆環境音ボリューム・3D左右ステレオ定位パン・キャラ擬似ボイス4種搭載！',
      '#770〜#800：全24種SE＆ボイスを試聴できる「🎵 サウンドテスト＆オーディオミキサー」＆振動強度3段階（強/弱/OFF）実装完了！',
    ],
    highlightsEn: [
      '#701–#730: Dynamic BGM Tempo (1.12x Chase / 1.08x Fever / 0.86x Slow-Mo), Auto-Ducking, Ascending Combo Scale Chimes & Low-HP Heartbeat!',
      '#735–#765: Procedural 4-Mode Ambient Soundscape (Night Rain / Ocean Breeze / Space Hum / Jazz Crowd), Ambient Slider, 3D Stereo Panning & 4 Synth Voice Callouts!',
      '#770–#800: Interactive 24-SFX Sound Test Jukebox & 3-Channel Audio Mixer (BGM/SFX/Ambient) + 3-Level Haptics Strength!',
    ],
  },
  {
    batch: 9,
    range: '#801〜#900',
    titleJa: 'カテゴリ9：モバイル操作・UI/UX・軽量化100種',
    titleEn: 'Cat 9: Mobile UX, Accessibility & Perf (100)',
    doneCount: 100,
    totalCount: 100,
    status: 'complete',
    highlightsJa: [
      '#801〜#835：固定／フローティング移動スティック切替・タッチ透過度3段階・HキーHUD完全非表示（シネマ撮影モード）・キーボード片手配置切替（標準/ZXCVBN）実装！',
      '#840〜#860：ワンタップ快適プリセット（📱快適モバイル／🔋超省電力）・ブラウザタブ切替＆電話着信時の自動ポーズ保護（visibilitychange）完全実装！',
      '#865〜#900：バッテリー節約Ecoモード（DPR軽量化＆パーティクル最適化）＆リアルタイムFPSパフォーマンス計（📊）を搭載しモバイル60fps快適化を達成！',
    ],
    highlightsEn: [
      '#801–#835: Fixed vs Floating Stick Toggle, 3-Step Touch Opacity, H-Key Cinema Hide-HUD Mode & Alternate Keyboard Scheme (Std / ZXCVBN)!',
      '#840–#860: 1-Tap Comfort Mobile & Battery Eco Presets + Safe Auto-Pause on Tab Switch / Backgrounding!',
      '#865–#900: Battery-Saver Eco Mode (Dynamic DPR Scaling) & Live FPS Performance Counter (📊) for silky-smooth mobile play!',
    ],
  },
  {
    batch: 10,
    range: '#901〜#1000',
    titleJa: 'カテゴリ10：継続報酬・公開準備・コミュニティ＆1000案グランドフィナーレ',
    titleEn: 'Cat 10: Live-Ops, World Tour, Community & 1000-Idea Grand Finale',
    doneCount: 100,
    totalCount: 100,
    status: 'complete',
    highlightsJa: [
      '#901〜#930：時間帯別リアルタイム特派員挨拶（朝/昼/夕/深夜）・週末プレススター2倍フェス自動開催・1,000案達成記念ギフト(+500pt & +100★)を実装！',
      '#931〜#970：🌍 ワールドツアー全20夜制覇スタンプパスポート＆総合コンプリート率(%)メーター・📝 朝刊速報レポートSNSテキストコピー・📋 診断情報コピーを完全実装！',
      '#971〜#1000：🏆 1,000案完走・朝刊殿堂ゴールデン認定証PNG出力（1280×860）＆🎊 1,000/1,000 グランドフィナーレ祝賀ホール完成!!',
    ],
    highlightsEn: [
      '#901–#930: Dynamic Time-of-Day Reporter Greetings, Automatic Weekend 2x Press Star Festival & 1,000-Idea Celebration Gift (+500pt & +100★)!',
      '#931–#970: 🌍 20-Night World Tour Stamp Passport & Overall Completion %, 📝 1-Tap Newspaper Summary Share Copy & 📋 System Diagnostics Copy!',
      '#971–#1000: 🏆 Golden Grand Finale Hall-of-Fame Diploma PNG Export (1280×860) & 🎊 1,000/1,000 Milestone Celebration Hall COMPLETE!!',
    ],
  },
];

export function getTotalRoadmapImplemented(): number {
  return ROADMAP_BATCHES.reduce((acc, b) => acc + b.doneCount, 0);
}
