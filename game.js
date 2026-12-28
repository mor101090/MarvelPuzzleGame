// =====================
// DOM
// =====================
const puzzle = document.getElementById("puzzle");
const boardViewport = document.getElementById("boardViewport");   // המסגרת האדומה (גדלה עם הזום)
const boardScroller = document.getElementById("boardScroller");   // חלון שגולל כשהמסגרת גדולה מהמסך
const puzzleWrap = document.getElementById("puzzleWrap");
const hud = document.querySelector(".hud");
const zoomInBtn = document.getElementById("zoomInBtn");
const zoomOutBtn = document.getElementById("zoomOutBtn");
const zoomResetBtn = document.getElementById("zoomResetBtn");
const winMessage = document.getElementById("winMessage");
const nextLevelBtn = document.getElementById("nextLevelBtn");

const homeScreen = document.getElementById("homeScreen");
const gameScreen = document.getElementById("gameScreen");
const playBtn = document.getElementById("playBtn");
const backBtn = document.getElementById("backBtn");
const chooseLevelBtn = document.getElementById("chooseLevelBtn");
const levelScreen = document.getElementById("levelScreen");
const levelList = document.getElementById("levelList");
const levelTabs = document.getElementById("levelTabs");
const levelsBackBtn = document.getElementById("levelsBackBtn");
const bossScreen = document.getElementById("bossScreen");
const bossList = document.getElementById("bossList");
const bossBtn = document.getElementById("bossBtn");
const bossBackBtn = document.getElementById("bossBackBtn");
const levelLabel = document.getElementById("levelLabel");
const movesCount = document.getElementById("movesCount");
const hudStars = document.getElementById("hudStars");
const viewerModal = document.getElementById("viewerModal");
const viewerImg = document.getElementById("viewerImg");
const viewerCaption = document.getElementById("viewerCaption");
const viewerLevels = document.getElementById("viewerLevels");
const winModal = document.getElementById("winModal");
const winTitle = document.getElementById("winTitle");
const winStars = document.getElementById("winStars");
const winStats = document.getElementById("winStats");
const winNextBtn = document.getElementById("winNextBtn");
const winReplayBtn = document.getElementById("winReplayBtn");
const winLevelsBtn = document.getElementById("winLevelsBtn");
const winHarderBtn = document.getElementById("winHarderBtn");

// =====================
// Levels
// =====================
// IMPORTANT: GitHub Pages case-sensitive
// רמות קושי לכל שלב: מספר החלקים בבינוני הוא פי 2 מהקל, ובקשה פי 2 מהבינוני.
// הכוכבים של השלב = הרמה הגבוהה ביותר שנפתרה (1 קל, 2 בינוני, 3 קשה).
const DIFFICULTIES = [
  { name: "Easy",   factor: 1 },
  { name: "Medium", factor: 2 },
  { name: "Hard",   factor: 4 }
];
// כל 10 שלבים = קבוצה חדשה עם יותר חלקים: הרשת בקל גדלה ב-1 (3x3, אחר כך 4x4, 5x5...)
const LEVELS_PER_GROUP = 10;
const FIRST_GRID = 3;
const GROUP_NAMES = ["Rookie", "Hero", "Avenger", "Legend", "Cosmic", "Divine", "Celestial"];

// שלב N = הקובץ assets/levels/N.webp (סדר השלבים הוא סדר המספרים בשם הקובץ).
// כדי להוסיף שלבים: tools/add_level.py ואז מעלים את LEVEL_COUNT.
// thumb = גרסה קטנה לכרטיסים במסך בחירת השלב (נטענת מהר)
const LEVEL_COUNT = 58;
const levels = Array.from({ length: LEVEL_COUNT }, (_, index) => {
  const id = String(index + 1);
  const group = Math.floor(index / LEVELS_PER_GROUP);
  return {
    id,
    grid: FIRST_GRID + group,
    category: group,
    image: `assets/levels/${id}.webp`,
    thumb: `assets/levels/thumbs/${id}.webp`
  };
});

// קבוצה לכל 10 שלבים. מראים את כל הקבוצות, גם כאלה שעוד אין בהן שלבים (נעולות)
const categories = Array.from(
  { length: Math.max(GROUP_NAMES.length, Math.ceil(levels.length / LEVELS_PER_GROUP)) },
  (_, group) => ({
    id: group,
    name: GROUP_NAMES[group] || `Group ${group + 1}`,
    grid: FIRST_GRID + group
  })
);

let currentLevelIndex = 0;
let currentImageSrc = levels[0].image;
let currentDifficulty = 1;   // 1 קל, 2 בינוני, 3 קשה
let cols = levels[0].grid;
let rows = levels[0].grid;
let imageAspect = 1;

// Puzzle sizing
// הלוח ממלא את המקום הפנוי במסך (גם לרוחב), עד הגבול הזה בצלע הארוכה
const maxPuzzleSize = 900;
const boardBorder = 3;    // גבול אדום סביב הלוח
const boardBottomGap = 16;

// Zoom
const MAX_ZOOM = 3;
let zoom = 1;

// Tiles
const tiles = [];
let gameOver = false;

// Drag
let dragSourceTile = null;
let dragGroup = [];        // מיקומים (אינדקסים) של כל החלקים שנגררים ביחד
let dragGhost = null;
let dragPointerId = null;
let dragGrab = null;       // איפה בתוך החלק תפסנו + גודל חלק
let hoverCellKey = null;   // התא שמעליו הגרירה נמצאת (לרטט "טיק" במעבר בין תאים)
let lastClientX = 0;
let lastClientY = 0;

const EDGE_COLOR = "#ED1D24";
const DIRS = [[-1, 0], [1, 0], [0, -1], [0, 1]];

// Board size
let puzzleWidth = 0;   // גודל הלוח בפועל (כולל זום)
let puzzleHeight = 0;
let baseWidth = 0;     // גודל הלוח בלי זום (מה שנכנס במסך)
let baseHeight = 0;
let boardScrollMaxW = 0;   // הגודל המקסימלי של חלון הלוח (המקום הפנוי במסך)
let boardScrollMaxH = 0;

// Navigation
let started = false;

// מונע מטעינת תמונה ישנה לדרוס שלב חדש (למשל לחיצה מהירה על NEXT LEVEL)
let loadToken = 0;
let loadFailed = false;   // התמונה לא נטענה (למשל אין רשת): Play מנסה שוב

// השהיה קצרה אחרי הניצחון כדי ליהנות מהתמונה המושלמת לפני מסך הניצחון
const WIN_SCREEN_DELAY = 3500;
let winTimer = null;
let winStarTimers = [];

// =====================
// Progress (נשמר במכשיר)
// =====================
const PROGRESS_KEY = "marvelPuzzle.progress";

// שלב N = assets/levels/N.webp = התמונה level<N> מהקבצים המקוריים (סדר השלבים = סדר השמות).
// שמירות ישנות: version 1 לפי אינדקס, 2 לפי id עם כוכבי מהלכים, 3 ו-5 לפי מספר שלב בסדר הקודם,
// 4 לפי שם הקובץ (כבר הסדר הנוכחי), 6 כוכבים לכל רמה בסדר הקודם, 7 (הנוכחי) בסדר השמות.
const LEGACY_IDS = ["9", "10"];                    // השלבים הראשונים בשמירה לפי אינדקס
const RENAMED_IDS = { level3: "9", level4: "10" }; // שלבים ששינינו להם שם (לפני version 3)
const renameId = (id) => RENAMED_IDS[id] || id;

// הסדר הקודם (שלב N = תמונה PREVIOUS_ORDER[N-1]) - כדי להעביר שמירות לסדר השמות
const PREVIOUS_ORDER = [1, 5, 2, 14, 11, 10, 26, 19, 3, 4, 6, 7, 8, 9, 12, 13, 15, 16, 17, 18, 20, 21, 22, 23, 24, 25, 27, 28, 29, 30];
const fromPreviousId = (id) => String(PREVIOUS_ORDER[Number(id) - 1] || id);

// stars = { "9": [3, 2, 0] } - כוכבים (1-3, לפי מספר המהלכים) בכל רמה: קל, בינוני, קשה (0 = עוד לא נפתרה)
const progress = { stars: {}, boss: {}, ...loadProgress() };

function loadProgress() {
  try {
    const saved = JSON.parse(localStorage.getItem(PROGRESS_KEY));
    if (!saved) return {};

    const stars = {};
    const add = (id, perDifficulty) => {
      if (id === "0") return;
      const current = stars[id] || [0, 0, 0];
      stars[id] = current.map((v, i) => Math.max(v, perDifficulty[i] || 0));
    };
    // רמות עד הרמה הגבוהה ביותר שנפתרה נחשבות כנפתרו עם כוכב אחד
    const fromLevel = (id, topDifficulty) =>
      add(id, [0, 1, 2].map(i => (i < topDifficulty ? 1 : 0)));

    // version 7 (הנוכחי): כוכבים לכל רמה, לפי סדר השמות
    if (saved.version === 7 && saved.stars && typeof saved.stars === "object") {
      Object.entries(saved.stars).forEach(([id, list]) => add(id, list));
      return { stars, boss: saved.boss && typeof saved.boss === "object" ? saved.boss : {} };
    }

    // version 6: כוכבים לכל רמה, בסדר הקודם
    if (saved.version === 6 && saved.stars && typeof saved.stars === "object") {
      Object.entries(saved.stars).forEach(([id, list]) => add(fromPreviousId(id), list));
      return { stars };
    }

    if (saved.level && typeof saved.level === "object" && [3, 4, 5].includes(saved.version)) {
      Object.entries(saved.level).forEach(([id, top]) => {
        // 4 כבר לפי שם הקובץ; 3 ו-5 בסדר הקודם
        fromLevel(saved.version === 4 ? id : fromPreviousId(renameId(id)), top);
      });
      return { stars };
    }

    // המרה מהפורמט הישן: כל שלב שנפתר נחשב כקל שנפתר
    if (Array.isArray(saved.completed)) {
      const legacy = !saved.version;
      saved.completed.forEach(key => {
        fromLevel(fromPreviousId(renameId((legacy && LEGACY_IDS[key]) || String(key))), 1);
      });
      return { stars };
    }
    return {};
  } catch {
    return {};
  }
}

function saveProgress() {
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify({ version: 7, ...progress }));
  } catch {
    // אחסון חסום - ההתקדמות תחזיק עד רענון
  }
}

// זמני, לבדיקות: כל השלבים והרמות פתוחים, והתמונות מוצגות, כאילו סיימת את המשחק.
// הכוכבים בכל זאת אמיתיים (לפי איך ששיחקת). כדי לחזור להתקדמות רגילה - משנים ל-false.
const UNLOCK_ALL_LEVELS = true;

// כוכבים אמיתיים (0-3) של רמה בשלב
function diffStars(index, difficulty) {
  return (progress.stars[levels[index].id] || [])[difficulty - 1] || 0;
}

// סך הכוכבים בשלב (מתוך 9)
function totalStars(index) {
  return [1, 2, 3].reduce((sum, d) => sum + diffStars(index, d), 0);
}

// השלב נפתר אם נפתרה בו לפחות רמה אחת
function isCompleted(index) {
  return totalStars(index) > 0;
}

// מראים את התמונה של שלב שנפתר (או כשהכל פתוח)
function showsPicture(index) {
  return UNLOCK_ALL_LEVELS || isCompleted(index);
}

// רמה נפתחת אחרי שהרמה שלפניה נפתרה
function isDifficultyUnlocked(index, difficulty) {
  return UNLOCK_ALL_LEVELS || difficulty === 1 || diffStars(index, difficulty - 1) >= 1;
}

function recordResult(index, difficulty, stars) {
  const id = levels[index].id;
  const list = progress.stars[id] || [0, 0, 0];
  if (stars > list[difficulty - 1]) {
    list[difficulty - 1] = stars;
    progress.stars[id] = list;
    saveProgress();
  }
}

// מספר החלקים ברמה (הקל = רשת בגודל grid x grid)
function pieceCount(index, difficulty) {
  const base = levels[index].grid * levels[index].grid;
  return base * DIFFICULTIES[difficulty - 1].factor;
}

// חלק לא קטן מזה (בפיקסלים, בלי זום) - כדי שאפשר יהיה לתפוס אותו באצבע
const MIN_TILE_PX = 32;

// הגודל המשוער של הלוח במסך הנוכחי (לחישוב כמה חלקים נכנסים). הערכה קבועה, כדי
// שמספר החלקים בחלון בחירת הרמה יהיה זהה למה שיש בפועל במשחק
function estimatedBoardSize(aspect) {
  const availW = Math.min(window.innerWidth - 38, maxPuzzleSize);
  const availH = Math.min(window.innerHeight - 150, maxPuzzleSize);
  return availW / availH > aspect
    ? { w: availH * aspect, h: availH }
    : { w: availW, h: availW / aspect };
}

// cols x rows לשלב ולרמה, כך שהחלקים קרובים לריבוע ולא קטנים מ-MIN_TILE_PX
function gridFor(index, difficulty, aspect) {
  const grid = cappedGrid(index, difficulty, aspect);
  return difficulty === 2 ? distinctMedium(index, aspect, grid) : grid;
}

// הרשת הרצויה, אחרי ההגבלה לגודל אצבע במסך הזה
function cappedGrid(index, difficulty, aspect) {
  const grid = idealGrid(index, difficulty, aspect);
  const board = estimatedBoardSize(aspect);
  return {
    cols: Math.max(2, Math.min(grid.cols, Math.floor(board.w / MIN_TILE_PX))),
    rows: Math.max(2, Math.min(grid.rows, Math.floor(board.h / MIN_TILE_PX)))
  };
}

// בטלפון ההגבלה חתכה לפעמים את הבינוני ואת הקשה לאותה רשת בדיוק. במקרה כזה הבינוני מקבל
// מספר חלקים באמצע הדרך בין הקל לקשה, עם חלקים הכי קרובים לריבוע
function distinctMedium(index, aspect, medium) {
  const easy = cappedGrid(index, 1, aspect), hard = cappedGrid(index, 3, aspect);
  const min = easy.cols * easy.rows, max = hard.cols * hard.rows;
  if (medium.cols * medium.rows < max) return medium;

  const target = Math.sqrt(min * max);
  let best = null;
  for (let c = 2; c <= hard.cols; c++) {
    for (let r = 2; r <= hard.rows; r++) {
      const n = c * r;
      if (n <= min || n >= max) continue;
      const score = Math.abs(Math.log(n / target)) + Math.abs(Math.log(aspect * r / c)) / 2;
      if (!best || score < best.score) best = { cols: c, rows: r, score };
    }
  }
  return best ? { cols: best.cols, rows: best.rows } : medium;   // אין מספר באמצע (מסך קטן מאוד)
}

// מספר החלקים בפועל (אחרי ההגבלה לגודל אצבע)
function actualPieceCount(index, difficulty, aspect) {
  const { cols, rows } = gridFor(index, difficulty, aspect);
  return cols * rows;
}

// בוחר cols x rows שמכפלתם בדיוק מספר החלקים, כך שהחלקים יהיו הכי קרובים לריבוע
function idealGrid(index, difficulty, aspect) {
  const n = pieceCount(index, difficulty);
  if (difficulty === 1) return { cols: levels[index].grid, rows: levels[index].grid };

  let best = null;
  for (let c = 2; c <= n / 2; c++) {
    if (n % c) continue;
    const r = n / c;
    const tileAspect = aspect * r / c; // רוחב/גובה של חלק
    const score = Math.abs(Math.log(tileAspect));
    if (!best || score < best.score) best = { cols: c, rows: r, score };
  }
  return best || { cols: levels[index].grid, rows: levels[index].grid };
}

// =====================
// Moves + Stars
// =====================
let moves = 0;
let par = 0;   // מספר המהלכים המינימלי להחלפות בלבד, לפי הערבוב הנוכחי

// מספר החלפות מינימלי לפתרון הערבוב = חלקים פחות מספר המעגלים בתמורה
function computePar() {
  const n = tiles.length;
  const seen = new Array(n).fill(false);
  let cycles = 0;
  for (let i = 0; i < n; i++) {
    if (seen[i]) continue;
    cycles++;
    for (let j = i; !seen[j]; j = parseInt(tiles[j].dataset.correctIndex, 10)) seen[j] = true;
  }
  return n - cycles;
}

// כוכבים לפי מהלכים, ביחס לערבוב עצמו - כך שכל ערבוב הוגן באותה מידה.
const STAR3_SLACK = 2, STAR2_SLACK = 4;

// ככל שיש יותר חלקים, שחקן אנושי צריך יותר מהלכים לכל חלק (הוא לא יודע איפה כל חלק שייך,
// הוא מנסה ומתקן), בעוד שהמינימום (par) מניח ידיעה מושלמת. לכן הרף נפתח לפי מספר החלקים:
// 9 חלקים: פי 1.5 ופי 2.5 מהמינימום. מ-99 חלקים ומעלה: פי 3 ופי 5.
function starFactors() {
  const extra = Math.max(0, tiles.length - 9);
  return {
    three: Math.min(3, 1.5 + extra / 60),
    two: Math.min(5, 2.5 + extra / 36)
  };
}

function starLimits() {
  const f = starFactors();
  return {
    three: Math.ceil(par * f.three) + STAR3_SLACK,
    two: Math.ceil(par * f.two) + STAR2_SLACK
  };
}

function starsForMoves(count) {
  const { three, two } = starLimits();
  return count <= three ? 3 : count <= two ? 2 : 1;
}

const STAR_PATH = "M12 2.3l2.9 6.2 6.8.8-5 4.7 1.3 6.7L12 17.4l-6 3.3 1.3-6.7-5-4.7 6.8-.8z";

function starsHtml(count, total = 3) {
  let html = "";
  for (let i = 0; i < total; i++) {
    html += `<svg class="star${i < count ? " is-on" : ""}" viewBox="0 0 24 24" aria-hidden="true">` +
            `<path d="${STAR_PATH}"/></svg>`;
  }
  return html;
}

function updateHud() {
  if (movesCount) movesCount.textContent = moves;
  if (hudStars) hudStars.innerHTML = starsHtml(starsForMoves(moves));
  if (levelLabel) {
    levelLabel.innerHTML =
      `LEVEL ${currentLevelIndex + 1}<small>${DIFFICULTIES[currentDifficulty - 1].name}</small>`;
  }
}

// שלב נפתח אם הוא הראשון, שהקודם לו נפתר, או שכבר נפתר בעצמו
function isUnlocked(index) {
  return UNLOCK_ALL_LEVELS || index === 0 || isCompleted(index) || isCompleted(index - 1);
}

// הקבוצה הבאה נפתחת כשמסיימים את השלב האחרון בקבוצה שלפניה (שלב 10, 20...), באותו רגע שהבוס
// של הקבוצה נפתח. שני הדברים לא תלויים זה בזה: אפשר להמשיך לשלבים הרגילים בלי לשחק בבוס
function groupOpenedByProgress(group) {
  const lastOfPrevious = group * LEVELS_PER_GROUP - 1;
  return group > 0 && levels[lastOfPrevious] && isCompleted(lastOfPrevious) &&
    levels.some(level => level.category === group);
}

// קבוצה שנפתחה ועוד לא הראו עליה את האנימציה (או -1)
function pendingGroupReveal() {
  const group = categories.findIndex(c => groupOpenedByProgress(c.id) && window.tutorialHook?.groupRevealPending(c.id));
  return group;
}

// השלב הראשון שעוד לא נפתר (או האחרון אם סיימו הכל)
function nextPlayableLevel() {
  const i = levels.findIndex((_, idx) => !isCompleted(idx));
  return i === -1 ? levels.length - 1 : i;
}

// =====================
// Screen Navigation
// =====================
// מצב המשחק: שלב רגיל או שלב בוס (במה עם שברים). boss.js מגדיר leaveBoss
let bossMode = false;

function setGameMode(isBoss) {
  bossMode = isBoss;
  gameScreen?.classList.toggle("boss-mode", isBoss);
  syncMusicTrack();
}

// מוזיקה אחרת (מלחמתית) במסך הבוסים ובשלב בוס
function syncMusicTrack() {
  const onBoss = !bossScreen.classList.contains("hidden") ||
    (!gameScreen.classList.contains("hidden") && bossMode);
  setMusicTrack(onBoss ? "boss" : "main");
}

function showScreen(screen) {
  cancelDrag();
  stopConfetti();
  window.tutorialHook?.leave();
  window.leaveBossHook?.();   // boss.js מגדיר אותו אחרי שהוא נטען
  closeWinScreen();
  closeViewer();
  [homeScreen, levelScreen, bossScreen, gameScreen].forEach(el => {
    el?.classList.toggle("hidden", el !== screen);
  });
  // למסך המשחק המוזיקה נקבעת ב-setGameMode (שלב רגיל או בוס)
  if (screen !== gameScreen) syncMusicTrack();
}

function showHome() {
  showScreen(homeScreen);
}

// reveal = מספר הבוס שנפתח עכשיו (אחרי סיום הקבוצה שלו): מנגנים את אנימציית המנעול
function showBoss(reveal = -1) {
  renderBossSelect(reveal);
  showScreen(bossScreen);
}

function showLevels() {
  renderLevelSelect(pendingGroupReveal());   // אם נפתחה קבוצה חדשה: אנימציה ששלבים חדשים נפתחו
  showScreen(levelScreen);
}

function showGame() {
  showScreen(gameScreen);
}

playBtn?.addEventListener("click", () => {
  setGameMode(false);
  showGame();
  if (!started) {
    started = true;
    loadLevel(nextPlayableLevel(), 1);
  } else if (gameOver) {
    continueAfterWin();   // הפאזל כבר פתור (יצאו לפני או אחרי חלון הניצחון): ממשיכים הלאה
  } else if (loadFailed) {
    loadLevel(currentLevelIndex, currentDifficulty);
  } else {
    updateHud();          // הכותרת יכולה להיות עדיין של שלב בוס
    layoutPuzzle();
  }
});

backBtn?.addEventListener("click", () => {
  showHome();
});

chooseLevelBtn?.addEventListener("click", showLevels);
levelsBackBtn?.addEventListener("click", showHome);
bossBtn?.addEventListener("click", () => showBoss());
bossBackBtn?.addEventListener("click", showLevels);

// =====================
// Level Select
// =====================
const LOCK_SVG = `
  <svg class="level-icon" viewBox="0 0 24 24" aria-hidden="true">
    <path fill="#fff" stroke="#000" stroke-width="1.2" stroke-linejoin="round"
      d="M12 2a5 5 0 0 0-5 5v3H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2h-1V7a5 5 0 0 0-5-5zm-3 8V7a3 3 0 0 1 6 0v3H9z"/>
  </svg>`;

const PLAY_SVG = `
  <svg class="level-icon" viewBox="0 0 24 24" aria-hidden="true">
    <path fill="#fff" stroke="#000" stroke-width="1.4" stroke-linejoin="round" d="M7 3.5v17l14-8.5z"/>
  </svg>`;

function startLevel(index, difficulty = 1) {
  started = true;
  showGame();
  loadLevel(index, difficulty);
}

// הקבוצה שמוצגת בבחירת השלב (לשונית). ברירת מחדל: הקבוצה של השלב הבא לשחק
let levelTab = null;

function renderLevelTabs() {
  levelTabs.innerHTML = "";
  categories.forEach(category => {
    const tab = document.createElement("button");
    tab.type = "button";
    tab.className = "level-tab" + (category.id === levelTab ? " is-active" : "");
    tab.setAttribute("role", "tab");
    tab.setAttribute("aria-selected", category.id === levelTab);
    tab.textContent = category.name;
    tab.addEventListener("click", () => {
      levelTab = category.id;
      renderLevelSelect();
      window.scrollTo(0, 0);
    });
    levelTabs.appendChild(tab);
  });
}

function renderLevelSelect(reveal = -1) {
  levelList.innerHTML = "";
  if (reveal >= 0) levelTab = reveal;
  if (levelTab === null) levelTab = levels[nextPlayableLevel()].category;
  renderLevelTabs();

  categories.forEach(category => {
    if (category.id !== levelTab) return;
    const section = document.createElement("section");
    section.dataset.group = category.id;

    const title = document.createElement("h2");
    title.className = "category-title";
    title.textContent = category.name;
    section.appendChild(title);

    // כמה חלקים בקבוצה הזו: קל / בינוני / קשה
    const base = category.grid * category.grid;
    const sub = document.createElement("p");
    sub.className = "category-sub";
    sub.textContent = `${base} · ${base * 2} · up to ${base * 4} pieces`;
    section.appendChild(sub);

    const grid = document.createElement("div");
    grid.className = "level-grid";

    // קבוצה שעוד אין בה שלבים
    if (!levels.some(level => level.category === category.id)) {
      const soon = document.createElement("div");
      soon.className = "group-soon";
      soon.innerHTML = LOCK_SVG + `<span>Coming soon</span>`;
      section.appendChild(soon);
      levelList.appendChild(section);
      return;
    }

    levels.forEach((level, index) => {
      if (level.category !== category.id) return;

      const locked = !isUnlocked(index);
      const card = document.createElement("button");
      card.type = "button";
      const solved = !locked && showsPicture(index);
      const stars = totalStars(index);
      card.className = "level-card" + (locked ? " is-locked" : solved ? " has-picture" : " is-open");
      card.dataset.index = index;
      card.setAttribute("aria-label",
        `Level ${index + 1}` + (locked ? ", locked" : isCompleted(index) ? `, ${stars} of 9 stars` : ""));

      if (solved) {
        // שלב שנפתר: התמונה עצמה, עם מספר השלב והכוכבים
        card.style.backgroundImage = `url('${level.thumb}')`;
        card.innerHTML =
          `<span class="level-tag">LEVEL ${index + 1}` +
          `<span class="card-stars">${starsHtml(1, 1)}<b>${stars}/9</b></span>` +
          `</span>`;
      } else if (locked) {
        card.innerHTML = LOCK_SVG + `<span class="level-tag">LEVEL ${index + 1}</span>`;
      } else {
        // שלב פתוח שעוד לא נפתר: בלי תמונה - לא רואים איך הפאזל נראה עד שפותרים
        card.innerHTML = PLAY_SVG + `<span class="level-tag">LEVEL ${index + 1}</span>`;
      }

      card.addEventListener("click", () => {
        if (locked) {
          playSound("invalid");
          vibrate([15, 40, 15]);
          card.classList.remove("shake");
          void card.offsetWidth; // מאתחל את האנימציה
          card.classList.add("shake");
          return;
        }
        // שלב שנפתר: מציגים את התמונה בגדול עם אפשרות לשחק שוב
        if (solved) {
          openViewer(index);
          return;
        }
        startLevel(index);
      });

      grid.appendChild(card);
    });

    section.appendChild(grid);
    levelList.appendChild(section);
    if (category.id === reveal) window.tutorialHook?.groupReveal(section, category.name, category.id);
  });
}

// =====================
// Boss select (שלב בוס אחרי כל 10 שלבים, לפני שעולים רמה - בקרוב)
// =====================
// נפתח כשמסיימים את השלב האחרון בקבוצה, באותו רגע שהקבוצה הבאה נפתחת (ראו groupOpenedByProgress)
function isBossUnlocked(index) {
  if (UNLOCK_ALL_LEVELS) return true;
  const last = (index + 1) * LEVELS_PER_GROUP - 1;
  return !!levels[last] && isCompleted(last);
}

function renderBossSelect(reveal = -1) {
  bossList.innerHTML = "";

  const section = document.createElement("section");
  section.innerHTML =
    `<p class="category-sub">Shattered pieces · rotate and join</p>` +
    `<div class="group-soon">${LOCK_SVG}<span>More bosses coming soon</span></div>`;

  // בוס אחד לסוף כל קבוצה של 10 שלבים
  const grid = document.createElement("div");
  grid.className = "level-grid boss-grid";
  categories.forEach((category, index) => {
    const def = typeof bosses !== "undefined" ? bosses[index] : null;
    const unlocked = !!def && isBossUnlocked(index);
    const stars = def ? progress.boss[def.id] || 0 : 0;
    const card = document.createElement("button");
    card.type = "button";

    if (def && unlocked) {
      card.className = "level-card has-picture";
      card.style.backgroundImage = `url('${def.thumb}')`;
      card.innerHTML =
        `<span class="level-tag">BOSS ${index + 1}<small>after ${category.name}</small>` +
        `<span class="stars">${starsHtml(stars)}</span></span>`;
      card.setAttribute("aria-label", `Boss ${index + 1}, ${stars} of 3 stars`);
      card.addEventListener("click", () => startBoss(index));
      if (index === reveal) window.tutorialHook?.bossReveal(card, index);
    } else {
      card.className = "level-card is-locked";
      card.setAttribute("aria-label", `Boss ${index + 1}, ${category.name}, ${def ? "locked" : "coming soon"}`);
      card.innerHTML =
        LOCK_SVG +
        `<span class="level-tag">BOSS ${index + 1}<small>after ${category.name}</small></span>`;
      card.addEventListener("click", () => {
        playSound("invalid");
        vibrate([15, 40, 15]);
        card.classList.remove("shake");
        void card.offsetWidth;
        card.classList.add("shake");
      });
    }
    grid.appendChild(card);
  });
  section.appendChild(grid);
  bossList.appendChild(section);
}

// =====================
// Picture viewer (תמונת שלב שנפתר)
// =====================
let viewerIndex = -1;

function openViewer(index) {
  viewerIndex = index;
  // קודם מנקים (שלא תישאר התמונה של השלב הקודם), מראים את הקטנה מיד, ומחליפים לגדולה כשהיא מוכנה
  viewerImg.removeAttribute("src");
  viewerImg.src = levels[index].thumb;
  const full = new Image();
  full.onload = () => { if (viewerIndex === index) viewerImg.src = full.src; };
  full.src = levels[index].image;
  viewerImg.alt = `Level ${index + 1}`;
  viewerCaption.innerHTML =
    `<span>LEVEL ${index + 1}</span><span class="card-stars">${starsHtml(1, 1)}<b>${totalStars(index)}/9</b></span>`;

  // כפתורי רמות: קל / בינוני / קשה (נפתחות לפי הסדר)
  viewerLevels.innerHTML = "";
  DIFFICULTIES.forEach((d, i) => {
    const difficulty = i + 1;
    const unlocked = isDifficultyUnlocked(index, difficulty);
    const btn = document.createElement("button");
    btn.type = "button";
    const earned = diffStars(index, difficulty);
    btn.className = "diff-btn" + (unlocked ? "" : " is-locked") + (earned >= 1 ? " is-done" : "");
    btn.innerHTML =
      `<span class="diff-name">${d.name}</span>` +
      `<small data-difficulty="${difficulty}">${pieceCount(index, difficulty)} pieces</small>` +
      (unlocked ? `<span class="stars diff-stars">${starsHtml(earned)}</span>` : LOCK_SVG);
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (!unlocked) {
        playSound("invalid");
        vibrate([15, 40, 15]);
        btn.classList.remove("shake");
        void btn.offsetWidth;
        btn.classList.add("shake");
        return;
      }
      closeViewer();
      startLevel(index, difficulty);
    });
    viewerLevels.appendChild(btn);
  });

  // מספר החלקים בפועל תלוי בצורת התמונה ובגודל המסך: מעדכנים כשהתמונה נטענה
  const showCounts = () => {
    if (viewerIndex !== index || !viewerImg.naturalWidth) return;
    const aspect = viewerImg.naturalWidth / viewerImg.naturalHeight;
    viewerLevels.querySelectorAll("small[data-difficulty]").forEach(small => {
      small.textContent = `${actualPieceCount(index, +small.dataset.difficulty, aspect)} pieces`;
    });
  };
  if (viewerImg.complete) showCounts();
  else viewerImg.addEventListener("load", showCounts, { once: true });

  viewerModal.classList.remove("hidden");
}

function closeViewer() {
  viewerModal?.classList.add("hidden");
}

viewerModal?.addEventListener("click", closeViewer);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeViewer();
});

// =====================
// Level Loader
// =====================
function loadLevel(index, difficulty = 1) {
  setGameMode(false);
  currentLevelIndex = index;
  currentDifficulty = difficulty;
  currentImageSrc = levels[index].image;

  gameOver = false;
  loadFailed = false;
  zoom = 1;
  moves = 0;
  stopConfetti();
  updateHud();
  closeWinScreen();
  cancelDrag();
  tiles.length = 0;
  puzzle.innerHTML = "";

  if (winMessage) winMessage.style.display = "none";
  if (nextLevelBtn) nextLevelBtn.style.display = "none";

  const token = ++loadToken;
  if (levels[index + 1]) new Image().src = levels[index + 1].image; // מטעינים מראש את השלב הבא
  const img = new Image();

  img.onload = () => {
    if (token !== loadToken) return;

    imageAspect = img.naturalWidth / img.naturalHeight;
    ({ cols, rows } = gridFor(index, difficulty, imageAspect));

    createTiles();
    shuffleTiles();
    renderTiles();
    layoutPuzzle();
    if (!bossMode) window.tutorialHook?.levelStarted(imageAspect);   // אולי כבר עברו לבוס
  };

  img.onerror = () => {
    if (token !== loadToken) return;
    loadFailed = true;
    console.error("Image not found:", currentImageSrc);
    if (!bossMode && !gameScreen.classList.contains("hidden")) window.tutorialHook?.pictureError();
  };

  img.src = currentImageSrc;
}

// =====================
// Layout (responsive)
// =====================
function layoutPuzzle() {
  if (!tiles.length || bossMode || gameScreen.classList.contains("hidden")) return;

  // המקום הפנוי: רוחב האזור ועד תחתית המסך (עובד גם כשהטלפון לרוחב)
  const wrapStyle = getComputedStyle(puzzleWrap);
  const availW = puzzleWrap.clientWidth
    - parseFloat(wrapStyle.paddingLeft) - parseFloat(wrapStyle.paddingRight) - 2 * boardBorder;
  const top = boardScroller.getBoundingClientRect().top + window.scrollY;
  const availH = window.innerHeight - top - boardBottomGap - 2 * boardBorder;

  const maxW = Math.max(120, Math.min(availW, maxPuzzleSize));
  const maxH = Math.max(160, Math.min(availH, maxPuzzleSize));

  if (maxW / maxH > imageAspect) {
    baseHeight = maxH;
    baseWidth = maxH * imageAspect;
  } else {
    baseWidth = maxW;
    baseHeight = maxW / imageAspect;
  }

  // המקסימום שהחלון יכול לתפוס: כל המקום הפנוי במסך (גם מעבר לגודל הרגיל של הלוח)
  boardScrollMaxW = availW + 2 * boardBorder;
  boardScrollMaxH = Math.max(160, availH) + 2 * boardBorder;
  boardViewport.style.border = `${boardBorder}px solid #ED1D24`;
  if (hud) hud.style.width = Math.max(baseWidth + 2 * boardBorder, 280) + "px";

  sizeBoard();
}

// מגדיר את גודל הלוח והחלקים לפי הזום הנוכחי
function sizeBoard() {
  puzzleWidth = baseWidth * zoom;
  puzzleHeight = baseHeight * zoom;

  const tileWidth = puzzleWidth / cols;
  const tileHeight = puzzleHeight / rows;

  // גודל החלקים השתנה באמצע גרירה (זום, סיבוב הטלפון): החלק שביד כבר לא מתאים ללוח, מחזירים אותו
  if (dragGrab && Math.abs(dragGrab.tileW - tileWidth) > 0.5) cancelDrag();

  // המסגרת גדלה ומתכווצת יחד עם החלקים. החלון שמסביבה לא יוצא מהמסך וגולל במקום
  boardViewport.style.width = puzzleWidth + "px";
  boardViewport.style.height = puzzleHeight + "px";
  boardScroller.style.width = Math.min(puzzleWidth + 2 * boardBorder, boardScrollMaxW) + "px";
  boardScroller.style.height = Math.min(puzzleHeight + 2 * boardBorder, boardScrollMaxH) + "px";

  puzzle.style.width = puzzleWidth + "px";
  puzzle.style.height = puzzleHeight + "px";
  puzzle.style.display = "grid";
  puzzle.style.gridTemplateColumns = `repeat(${cols}, ${tileWidth}px)`;
  puzzle.style.gridAutoRows = `${tileHeight}px`;

  tiles.forEach(tile => {
    const i = parseInt(tile.dataset.correctIndex, 10);
    const x = i % cols;
    const y = Math.floor(i / cols);
    tile.style.width = tileWidth + "px";
    tile.style.height = tileHeight + "px";
    tile.style.backgroundSize = `${puzzleWidth}px ${puzzleHeight}px`;
    tile.style.backgroundPosition = `-${x * tileWidth}px -${y * tileHeight}px`;
  });

  if (zoomResetBtn) zoomResetBtn.textContent = `${Math.round(zoom * 10) / 10}×`;
  if (zoomOutBtn) zoomOutBtn.disabled = zoom <= 1;
  if (zoomInBtn) zoomInBtn.disabled = zoom >= MAX_ZOOM;
}

// =====================
// Zoom (צביטה בשתי אצבעות, כפתורים, או Ctrl+גלגלת)
// =====================
// מחשב נקודה במסך לקואורדינטות בתוך הלוח (בלי זום)
function boardPointAt(clientX, clientY) {
  const rect = boardScroller.getBoundingClientRect();
  const x = clientX - rect.left;
  const y = clientY - rect.top;
  return {
    x, y,
    contentX: (boardScroller.scrollLeft + x - boardBorder) / zoom,
    contentY: (boardScroller.scrollTop + y - boardBorder) / zoom
  };
}

// משנה זום כך שהנקודה contentX/Y תישאר מתחת ל-screenX/Y (קואורדינטות בתוך החלון)
function setZoom(newZoom, contentX, contentY, screenX, screenY) {
  newZoom = Math.min(MAX_ZOOM, Math.max(1, newZoom));
  if (!tiles.length) { zoom = newZoom; return; }

  zoom = newZoom;
  sizeBoard();
  boardScroller.scrollLeft = contentX * zoom + boardBorder - screenX;
  boardScroller.scrollTop = contentY * zoom + boardBorder - screenY;
}

function zoomAroundCenter(factor) {
  const rect = boardScroller.getBoundingClientRect();
  const p = boardPointAt(rect.left + rect.width / 2, rect.top + rect.height / 2);
  setZoom(zoom * factor, p.contentX, p.contentY, p.x, p.y);
}

zoomInBtn?.addEventListener("click", () => zoomAroundCenter(1.5));
zoomOutBtn?.addEventListener("click", () => zoomAroundCenter(1 / 1.5));
zoomResetBtn?.addEventListener("click", () => setZoom(1, 0, 0, 0, 0));

// Ctrl + גלגלת (וצביטה במשטח מגע של מחשב נייד)
boardScroller?.addEventListener("wheel", (e) => {
  if (!e.ctrlKey) return;
  e.preventDefault();
  const p = boardPointAt(e.clientX, e.clientY);
  setZoom(zoom * Math.exp(-e.deltaY * 0.005), p.contentX, p.contentY, p.x, p.y);
}, { passive: false });

// צביטה: שתי אצבעות על הלוח מגדילות/מקטינות ומזיזות, אצבע אחת גוררת חלק
const activeTouches = new Map();
let pinch = null;

function touchPair() {
  const [a, b] = [...activeTouches.values()];
  return {
    dist: Math.hypot(a.x - b.x, a.y - b.y),
    midX: (a.x + b.x) / 2,
    midY: (a.y + b.y) / 2
  };
}

boardScroller?.addEventListener("pointerdown", (e) => {
  if (e.pointerType !== "touch") return;
  activeTouches.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (activeTouches.size === 2) {
    cancelDrag(); // האצבע הראשונה התחילה לגרור - מבטלים, זו צביטה
    startPinch();
  }
}, { capture: true });

function startPinch() {
  const t = touchPair();
  const p = boardPointAt(t.midX, t.midY);
  pinch = { dist: t.dist || 1, zoom, contentX: p.contentX, contentY: p.contentY };
}

document.addEventListener("pointermove", (e) => {
  if (!activeTouches.has(e.pointerId)) return;
  activeTouches.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (!pinch || activeTouches.size < 2) return;

  const t = touchPair();
  const p = boardPointAt(t.midX, t.midY);
  setZoom(pinch.zoom * (t.dist / pinch.dist), pinch.contentX, pinch.contentY, p.x, p.y);
});

function endTouch(e) {
  if (!activeTouches.delete(e.pointerId)) return;
  if (activeTouches.size < 2) pinch = null;
  else startPinch();   // הורידו אצבע אחת משלוש: מודדים מחדש, אחרת הזום קופץ
}
document.addEventListener("pointerup", endTouch);
document.addEventListener("pointercancel", endTouch);

// סיבוב הטלפון: מסדרים מיד ושוב רגע אחרי (בחלק מהטלפונים הגודל מתעדכן באיחור)
let resizeTimer = null;
window.addEventListener("resize", () => {
  layoutPuzzle();
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(layoutPuzzle, 250);
});

// =====================
// Create Tiles
// =====================
function createTiles() {
  puzzle.innerHTML = "";
  tiles.length = 0;
  cancelDrag();
  gameOver = false;

  for (let i = 0; i < cols * rows; i++) {
    const tile = document.createElement("div");
    tile.className = "tile";

    tile.style.backgroundImage = `url('${currentImageSrc}')`;
    tile.style.backgroundRepeat = "no-repeat";
    tile.style.cursor = "grab";
    tile.style.userSelect = "none";

    tile.dataset.correctIndex = i;

    // Pointer Events: עכבר + מגע + עט במקום אחד
    tile.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      e.preventDefault();
      startDrag(tile, e.pointerId, e.clientX, e.clientY);
    });

    tiles.push(tile);
  }
}

// =====================
// Shuffle / Render
// =====================
function isSolved() {
  return tiles.every((tile, i) => parseInt(tile.dataset.correctIndex, 10) === i);
}

function shuffleTiles() {
  // ערבוב חוזר עד שהלוח לא פתור כבר מההתחלה
  do {
    for (let i = tiles.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [tiles[i], tiles[j]] = [tiles[j], tiles[i]];
    }
  } while (tiles.length > 1 && isSolved());
  par = computePar();
  updateHud();
}

// =====================
// אנימציית החלפה: החלקים גולשים למקום החדש במקום לקפוץ (FLIP)
// =====================
const SWAP_MS = 260;
let glideId = 0;

function captureTilePositions() {
  const map = new Map();
  tiles.forEach(tile => {
    const r = tile.getBoundingClientRect();
    map.set(tile, { left: r.left, top: r.top });
  });
  // החלקים שנגררו: נקודת ההתחלה היא הדמות שעל האצבע, לא המקום הישן שלהם בלוח
  if (dragGhost) {
    const gx = parseFloat(dragGhost.style.left), gy = parseFloat(dragGhost.style.top);
    dragGroup.forEach((index, k) => {
      const clone = dragGhost.children[k];
      if (clone) map.set(tiles[index], { left: gx + parseFloat(clone.style.left), top: gy + parseFloat(clone.style.top) });
    });
  }
  return map;
}

function animateTilesFrom(first) {
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;

  const moving = [];
  tiles.forEach(tile => {
    const from = first.get(tile);
    if (!from) return;
    const to = tile.getBoundingClientRect();
    const dx = from.left - to.left, dy = from.top - to.top;
    if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) return;
    tile.style.transition = "none";
    tile.style.transform = `translate(${dx}px, ${dy}px)`;
    tile.style.position = "relative";
    tile.style.zIndex = 2;                 // החלקים שזזים מעל השאר
    tile.style.filter = "drop-shadow(0 4px 5px rgba(0,0,0,0.55))";   // צל בזמן התנועה
    moving.push(tile);
  });
  if (!moving.length) return;
  const id = ++glideId;
  moving.forEach(tile => { tile.glideId = id; });

  void puzzle.offsetWidth;                 // מחייב חישוב מקום לפני שמתחילים לגלוש
  moving.forEach(tile => {
    tile.style.transition = `transform ${SWAP_MS}ms cubic-bezier(.2,.9,.3,1)`;
    tile.style.transform = "";
  });
  setTimeout(() => {
    moving.forEach(tile => {
      if (tile.glideId !== id) return;     // החלק כבר בתנועה חדשה, לא קוטעים אותה
      tile.style.transition = "";
      tile.style.position = "";
      tile.style.zIndex = "";
      tile.style.filter = "";
    });
  }, SWAP_MS + 40);
}

function renderTiles() {
  puzzle.innerHTML = "";
  tiles.forEach(tile => puzzle.appendChild(tile));
  updateTileEdges();
}

// =====================
// Connected pieces
// =====================
function cellOf(index) {
  return { r: Math.floor(index / cols), c: index % cols };
}

function correctCellOf(tile) {
  return cellOf(parseInt(tile.dataset.correctIndex, 10));
}

function inBounds(r, c) {
  return r >= 0 && r < rows && c >= 0 && c < cols;
}

// האם החלק במיקום index מחובר נכון לשכן שלו בכיוון (dr, dc)
function isJoined(index, dr, dc) {
  const { r, c } = cellOf(index);
  if (!inBounds(r + dr, c + dc)) return false;

  const a = correctCellOf(tiles[index]);
  const b = correctCellOf(tiles[(r + dr) * cols + (c + dc)]);
  return b.r === a.r + dr && b.c === a.c + dc;
}

// כל החלקים שמחוברים (ישירות או דרך שכנים) לחלק במיקום index
function getGroup(index) {
  const group = [index];
  const seen = new Set(group);

  for (let k = 0; k < group.length; k++) {
    const { r, c } = cellOf(group[k]);
    DIRS.forEach(([dr, dc]) => {
      const next = (r + dr) * cols + (c + dc);
      if (!seen.has(next) && isJoined(group[k], dr, dc)) {
        seen.add(next);
        group.push(next);
      }
    });
  }
  return group;
}

function countJoins() {
  let joins = 0;
  for (let i = 0; i < tiles.length; i++) {
    if (isJoined(i, 0, 1)) joins++;
    if (isJoined(i, 1, 0)) joins++;
  }
  return joins;
}

// קו אדום רק בצדדים שלא מחוברים - ככה רואים אילו חלקים "נדבקו"
function updateTileEdges() {
  tiles.forEach((tile, i) => {
    const lines = [];
    if (!isJoined(i, -1, 0)) lines.push(`inset 0 1px 0 0 ${EDGE_COLOR}`);
    if (!isJoined(i, 1, 0))  lines.push(`inset 0 -1px 0 0 ${EDGE_COLOR}`);
    if (!isJoined(i, 0, -1)) lines.push(`inset 1px 0 0 0 ${EDGE_COLOR}`);
    if (!isJoined(i, 0, 1))  lines.push(`inset -1px 0 0 0 ${EDGE_COLOR}`);
    tile.style.boxShadow = lines.join(", ") || "none";
  });
}

// =====================
// Drag Logic
// =====================
function startDrag(tile, pointerId, clientX, clientY) {
  if (gameOver) return;
  if (dragGhost || pinch) return; // כבר גוררים או צובטים (אצבע שנייה)

  const sourceIndex = tiles.indexOf(tile);
  if (sourceIndex === -1) return;

  dragSourceTile = tile;
  dragGroup = getGroup(sourceIndex);
  dragPointerId = pointerId;
  lastClientX = clientX;
  lastClientY = clientY;

  const rect = tile.getBoundingClientRect();
  const tileW = rect.width;
  const tileH = rect.height;

  // גבולות הקבוצה ברשת
  const cells = dragGroup.map(cellOf);
  const minR = Math.min(...cells.map(p => p.r));
  const maxR = Math.max(...cells.map(p => p.r));
  const minC = Math.min(...cells.map(p => p.c));
  const maxC = Math.max(...cells.map(p => p.c));
  const src = cellOf(sourceIndex);

  dragGrab = {
    x: clientX - rect.left,
    y: clientY - rect.top,
    tileW,
    tileH,
    // המרחק מפינת ה"רוח" לנקודה שתפסנו
    ghostX: (src.c - minC) * tileW + (clientX - rect.left),
    ghostY: (src.r - minR) * tileH + (clientY - rect.top)
  };

  dragGhost = document.createElement("div");
  dragGhost.style.position = "fixed";
  dragGhost.style.left = "0px";
  dragGhost.style.top = "0px";
  dragGhost.style.width = (maxC - minC + 1) * tileW + "px";
  dragGhost.style.height = (maxR - minR + 1) * tileH + "px";
  dragGhost.style.pointerEvents = "none";
  dragGhost.style.zIndex = 9999;
  dragGhost.style.opacity = "0.92";
  dragGhost.style.filter = "drop-shadow(0 0 8px rgba(255,255,255,0.85))";

  dragGroup.forEach(index => {
    const { r, c } = cellOf(index);
    const clone = tiles[index].cloneNode(true);
    clone.style.position = "absolute";
    clone.style.left = (c - minC) * tileW + "px";
    clone.style.top = (r - minR) * tileH + "px";
    dragGhost.appendChild(clone);
    tiles[index].style.opacity = "0.35";
  });

  document.body.appendChild(dragGhost);
  moveGhost(clientX, clientY);

  // "הרמה": הדמות גדלה מעט ברכות כשתופסים אותה
  dragGhost.style.transform = "scale(1)";
  const lifted = dragGhost;
  requestAnimationFrame(() => {
    if (dragGhost !== lifted) return;
    lifted.style.transition = "transform 90ms ease-out";
    lifted.style.transform = "scale(1.06)";
  });

  hoverCellKey = (src.r) + "," + (src.c);
  playSound("pick");
  vibrate(20);
}

function onPointerMove(e) {
  if (!dragGhost || e.pointerId !== dragPointerId) return;
  lastClientX = e.clientX;
  lastClientY = e.clientY;
  moveGhost(lastClientX, lastClientY);
  updateAutoScroll();

  // טיק קצר בכל מעבר לתא חדש
  const cell = cellUnderGrabbedTile();
  const key = cell ? cell.r + "," + cell.c : null;
  if (key !== hoverCellKey) {
    hoverCellKey = key;
    if (key) vibrate(6);
  }
}

function onPointerUp(e) {
  if (!dragGhost || e.pointerId !== dragPointerId) return;

  lastClientX = e.clientX;
  lastClientY = e.clientY;

  const group = dragGroup;
  const sourceIndex = tiles.indexOf(dragSourceTile);
  const target = cellUnderGrabbedTile();
  const first = captureTilePositions();   // איפה כל חלק עכשיו (החלקים שנגררו - איפה שהאצבע שחררה אותם)

  cancelDrag();

  // שוחרר מחוץ ללוח או באותו מקום
  if (!target || sourceIndex === -1) return;
  const src = cellOf(sourceIndex);
  const dr = target.r - src.r;
  const dc = target.c - src.c;
  if (dr === 0 && dc === 0) return;

  const joinsBefore = countJoins();

  if (!moveGroup(group, dr, dc)) {
    // הקבוצה לא נכנסת שם (יוצאת מהלוח)
    playSound("invalid");
    vibrate([15, 40, 15]);
    return;
  }

  renderTiles();
  animateTilesFrom(first);
  moves++;
  updateHud();

  if (countJoins() > joinsBefore) {
    playSound("snap");
    vibrate(30);
  } else {
    playSound("drop");
    vibrate(8);
  }

  checkWin();
}

// התא בלוח שמתחת למרכז החלק שתפסנו (לא מתחת לאצבע - כך זה מרגיש טבעי יותר)
function cellUnderGrabbedTile() {
  const rect = puzzle.getBoundingClientRect();
  const left = rect.left;
  const top = rect.top;

  const centerX = lastClientX - dragGrab.x + dragGrab.tileW / 2;
  const centerY = lastClientY - dragGrab.y + dragGrab.tileH / 2;

  const c = Math.floor((centerX - left) / dragGrab.tileW);
  const r = Math.floor((centerY - top) / dragGrab.tileH);
  return inBounds(r, c) ? { r, c } : null;
}

// מזיז קבוצה ב-(dr, dc). החלקים שהיו ביעד עוברים למקומות שהקבוצה פינתה.
function moveGroup(group, dr, dc) {
  const groupSet = new Set(group);
  const destOf = (index) => {
    const { r, c } = cellOf(index);
    return inBounds(r + dr, c + dc) ? (r + dr) * cols + (c + dc) : -1;
  };

  const dests = group.map(destOf);
  if (dests.includes(-1)) return false;
  const destSet = new Set(dests);

  const next = tiles.slice();
  group.forEach((index, k) => { next[dests[k]] = tiles[index]; });

  // חלק שהיה ביעד "נדחף" אחורה עד שהוא מגיע לתא שהתפנה
  destSet.forEach(dest => {
    if (groupSet.has(dest)) return;
    let cell = dest;
    do {
      const { r, c } = cellOf(cell);
      cell = (r - dr) * cols + (c - dc);
    } while (destSet.has(cell));
    next[cell] = tiles[dest];
  });

  tiles.splice(0, tiles.length, ...next);
  return true;
}

// כשיש זום וגוררים חלק לקצה החלון - הלוח גולל לבד לכיוון הזה
const AUTO_SCROLL_EDGE = 40;
const AUTO_SCROLL_SPEED = 10;
let autoScrollFrame = null;
let autoScrollX = 0;
let autoScrollY = 0;

function updateAutoScroll() {
  autoScrollX = autoScrollY = 0;
  if (zoom > 1 && dragGhost) {
    const r = boardScroller.getBoundingClientRect();
    if (lastClientX < r.left + AUTO_SCROLL_EDGE) autoScrollX = -AUTO_SCROLL_SPEED;
    else if (lastClientX > r.right - AUTO_SCROLL_EDGE) autoScrollX = AUTO_SCROLL_SPEED;
    if (lastClientY < r.top + AUTO_SCROLL_EDGE) autoScrollY = -AUTO_SCROLL_SPEED;
    else if (lastClientY > r.bottom - AUTO_SCROLL_EDGE) autoScrollY = AUTO_SCROLL_SPEED;
  }
  if ((autoScrollX || autoScrollY) && !autoScrollFrame) {
    autoScrollFrame = requestAnimationFrame(autoScrollStep);
  }
}

function autoScrollStep() {
  autoScrollFrame = null;
  if (!dragGhost || (!autoScrollX && !autoScrollY)) return;
  boardScroller.scrollLeft += autoScrollX;
  boardScroller.scrollTop += autoScrollY;
  autoScrollFrame = requestAnimationFrame(autoScrollStep);
}

function moveGhost(x, y) {
  if (!dragGhost) return;
  dragGhost.style.left = (x - dragGrab.ghostX) + "px";
  dragGhost.style.top = (y - dragGrab.ghostY) + "px";
}

function removeGhost() {
  if (dragGhost && dragGhost.parentNode) {
    dragGhost.parentNode.removeChild(dragGhost);
  }
  dragGhost = null;
}

// מבטל גרירה פעילה בלי להחליף אריחים
function cancelDrag() {
  autoScrollX = autoScrollY = 0;
  tiles.forEach(tile => { tile.style.opacity = ""; });
  removeGhost();
  dragSourceTile = null;
  dragGroup = [];
  dragGrab = null;
  hoverCellKey = null;
  dragPointerId = null;
}

// באייפון גרירה על המסך גוללת/מושכת את כל הדף גם כש-touch-action כבוי.
// חוסמים את זה בזמן גרירת חלק, וכשנוגעים בלוח או בבמת הבוס.
document.addEventListener("touchmove", (e) => {
  const onBoard = e.target.closest?.("#bossStage, #boardScroller");
  const dragging = dragGhost || pinch || window.isBossDragging?.();
  if ((onBoard || dragging) && e.cancelable) e.preventDefault();
}, { passive: false });

// Global listeners
document.addEventListener("pointermove", onPointerMove);
document.addEventListener("pointerup", onPointerUp);
document.addEventListener("pointercancel", cancelDrag);
window.addEventListener("blur", () => {
  cancelDrag();
  activeTouches.clear();
  pinch = null;
});

// =====================
// Win
// =====================

function checkWin() {
  if (!isSolved()) return;

  gameOver = true;

  const earned = starsForMoves(moves);
  recordResult(currentLevelIndex, currentDifficulty, earned);
  setZoom(1, 0, 0, 0, 0); // מראים את כל התמונה המושלמת

  tiles.forEach(tile => {
    tile.style.boxShadow = "none";
    tile.style.cursor = "default";
  });

  playSound("win");
  vibrate([40, 60, 40, 60, 120]);
  startConfetti();

  clearTimeout(winTimer);
  // פעם ראשונה שמסיימים שלב אחרון בקבוצה (שלב 10): אחרי ההתרגשות עוברים ישר לבוס,
  // והמנעול שלו נשבר בברק. בלי חלון כוכבים ובלי כפתור
  winTimer = setTimeout(() => {
    const group = pendingBossReveal();
    if (group >= 0) showBoss(group);
    else openWinScreen(earned);
  }, WIN_SCREEN_DELAY);
}

// הבוס שנפתח בשלב שהרגע סיימו ועוד לא הראו את האנימציה שלו (או -1)
function pendingBossReveal() {
  const group = bossAfterLevel(currentLevelIndex);
  return group >= 0 && window.tutorialHook?.bossRevealPending(group) ? group : -1;
}

// Play מדף הבית כשהשלב הנוכחי כבר פתור
function continueAfterWin() {
  const group = pendingBossReveal();
  if (group >= 0) showBoss(group);
  else goNext();
}

// =====================
// Confetti (מעופף באוויר בזמן שנהנים מהפאזל המושלם)
// =====================
const CONFETTI_COLORS = ["#ED1D24", "#ffc933", "#ffffff", "#2a7fff", "#ff6a00", "#33d17a"];
const CONFETTI_BURSTS = [0, 650, 1300]; // תואם לשלושת הפיצוצים בצליל
const CONFETTI_MS = 3500;

let confettiCanvas = null;
let confettiFrame = null;
let confettiTimers = [];
let confettiPieces = [];
let confettiLast = 0;

function startConfetti() {
  stopConfetti();
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;

  confettiCanvas = document.createElement("canvas");
  confettiCanvas.className = "confetti-canvas";
  const dpr = window.devicePixelRatio || 1;
  confettiCanvas.width = Math.round(window.innerWidth * dpr);
  confettiCanvas.height = Math.round(window.innerHeight * dpr);
  document.body.appendChild(confettiCanvas);

  // כל פיצוץ יורה משני צדי המסך כלפי מעלה ופנימה, ועוד גשם קל מלמעלה
  CONFETTI_BURSTS.forEach(delay => {
    confettiTimers.push(setTimeout(() => confettiBurst(), delay));
  });
  confettiTimers.push(setTimeout(stopConfetti, CONFETTI_MS + 2500));

  confettiLast = performance.now();
  confettiFrame = requestAnimationFrame(confettiStep);
}

function confettiBurst() {
  const w = window.innerWidth, h = window.innerHeight;
  const count = Math.min(70, Math.round(w / 8));
  for (let i = 0; i < count; i++) {
    const fromLeft = i % 2 === 0;
    const angle = (fromLeft ? -60 : -120) + (Math.random() - 0.5) * 40; // מעלות
    const speed = h * (0.9 + Math.random() * 0.8);                     // פיקסלים בשנייה
    confettiPieces.push({
      x: fromLeft ? 0 : w,
      y: h * 0.85,
      vx: Math.cos(angle * Math.PI / 180) * speed,
      vy: Math.sin(angle * Math.PI / 180) * speed,
      size: 6 + Math.random() * 7,
      color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
      rot: Math.random() * Math.PI * 2,
      vr: (Math.random() - 0.5) * 12,
      flip: Math.random() * Math.PI * 2,   // סיבוב כמו פיסת נייר מתהפכת
      life: 0
    });
  }
  // גשם קל מלמעלה
  for (let i = 0; i < count / 2; i++) {
    confettiPieces.push({
      x: Math.random() * w, y: -20, vx: (Math.random() - 0.5) * 80, vy: 40 + Math.random() * 120,
      size: 6 + Math.random() * 6,
      color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
      rot: Math.random() * Math.PI * 2, vr: (Math.random() - 0.5) * 8,
      flip: Math.random() * Math.PI * 2, life: 0
    });
  }
}

function confettiStep(now) {
  if (!confettiCanvas) return;
  const dt = Math.min(0.05, (now - confettiLast) / 1000);
  confettiLast = now;

  const ctx = confettiCanvas.getContext("2d");
  const dpr = confettiCanvas.width / window.innerWidth;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

  confettiPieces = confettiPieces.filter(p => p.y < window.innerHeight + 30 && p.life < 6);
  confettiPieces.forEach(p => {
    p.life += dt;
    p.vy += 900 * dt;                      // כוח המשיכה
    p.vx *= 1 - 0.8 * dt;                  // התנגדות האוויר
    p.vy *= 1 - 0.5 * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.rot += p.vr * dt;
    p.flip += 6 * dt;

    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.scale(1, Math.cos(p.flip));        // הופך את החתיכה כמו נייר באוויר
    ctx.fillStyle = p.color;
    ctx.globalAlpha = Math.min(1, (6 - p.life) / 1.5);
    ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
    ctx.restore();
  });

  if (confettiPieces.length || confettiTimers.length) {
    confettiFrame = requestAnimationFrame(confettiStep);
  } else {
    stopConfetti();
  }
}

function stopConfetti() {
  confettiTimers.forEach(clearTimeout);
  confettiTimers = [];
  cancelAnimationFrame(confettiFrame);
  confettiFrame = null;
  confettiPieces = [];
  confettiCanvas?.remove();
  confettiCanvas = null;
}

// =====================
// Win Screen
// =====================
function isLastLevel() {
  return currentLevelIndex >= levels.length - 1;
}

// בסוף כל קבוצה של 10 שלבים יש בוס (אם כבר קיים). מחזיר את מספר הבוס, או -1
function bossAfterLevel(index) {
  const group = (index + 1) / LEVELS_PER_GROUP - 1;
  return Number.isInteger(group) && typeof bosses !== "undefined" && bosses[group] ? group : -1;
}

function nextButtonLabel() {
  return isLastLevel() ? "LEVELS" : "NEXT LEVEL";
}

// הרמה הבאה באותו שלב (אם יש), אחרי שהנוכחית נפתרה
function nextDifficulty() {
  return currentDifficulty < DIFFICULTIES.length ? currentDifficulty + 1 : 0;
}

function openWinScreen(stars) {
  const harder = nextDifficulty();
  const { three, two } = starLimits();

  winTitle.textContent = `LEVEL ${currentLevelIndex + 1} COMPLETE`;
  winStars.innerHTML = starsHtml(stars);
  winStats.innerHTML =
    `<span>${DIFFICULTIES[currentDifficulty - 1].name.toUpperCase()}</span>` +
    `<span>MOVES <b>${moves}</b></span>` +
    (stars < 3 ? `<span class="win-hint">${stars === 2 ? "3" : "2"} STARS: ${stars === 2 ? three : two} OR FEWER</span>` : "");
  winNextBtn.textContent = nextButtonLabel();

  // כפתור לרמה הקשה יותר (מופיע רק אם יש רמה הבאה)
  winHarderBtn.classList.toggle("hidden", !harder);
  if (harder) winHarderBtn.textContent = `▲ ${DIFFICULTIES[harder - 1].name}`;

  winModal.classList.remove("hidden");

  // הכוכבים "קופצים" אחד אחרי השני, עם צליל ורטט
  winStarTimers.forEach(clearTimeout);
  winStarTimers = [];
  for (let i = 0; i < stars; i++) {
    winStarTimers.push(setTimeout(() => {
      playSound("star", i);
      vibrate(12);
    }, 350 + i * 300));
  }
}

function closeWinScreen() {
  clearTimeout(winTimer);
  winStarTimers.forEach(clearTimeout);
  winStarTimers = [];
  winModal?.classList.add("hidden");
}

function goNext() {
  if (bossMode) {
    showBoss();
  } else if (isLastLevel()) {
    showLevels();
  } else {
    loadLevel(currentLevelIndex + 1, 1);
  }
}

winNextBtn?.addEventListener("click", goNext);
winReplayBtn?.addEventListener("click", () => (bossMode ? replayBoss() : loadLevel(currentLevelIndex, currentDifficulty)));
winHarderBtn?.addEventListener("click", () => loadLevel(currentLevelIndex, nextDifficulty()));
winLevelsBtn?.addEventListener("click", () => (bossMode ? showBoss() : showLevels()));

// לחיצה על הרקע סוגרת את המסך כדי לראות את התמונה - נשאר כפתור להמשך מתחת ללוח
winModal?.addEventListener("click", (e) => {
  if (e.target !== winModal) return;
  if (bossMode) {
    dismissBossWin();
    return;
  }
  closeWinScreen();
  if (winMessage) {
    winMessage.textContent = `LEVEL ${currentLevelIndex + 1} COMPLETE`;
    winMessage.style.display = "block";
  }
  if (nextLevelBtn) {
    nextLevelBtn.textContent = nextButtonLabel();
    nextLevelBtn.style.display = "inline-block";
  }
});

nextLevelBtn?.addEventListener("click", goNext);

// =====================
// Start state
// =====================
showHome(); // חשוב: מתחילים בדף בית, לא במשחק
