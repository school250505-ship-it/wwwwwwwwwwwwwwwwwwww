const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

// 고정된 게임 해상도 (9:16 비율)
const GAME_WIDTH = 900;
const GAME_HEIGHT = 1600;

canvas.width = GAME_WIDTH;
canvas.height = GAME_HEIGHT;

const GRAVITY = 0.3;
const FRICTION = 0.98;
const TOP_LINE = 200; // 게임 오버 라인
const FRUITS = [
  { r: 30 },   // 1단계
  { r: 45 },   // 2단계
  { r: 65 },   // 3단계
  { r: 90 },   // 4단계
  { r: 115 },  // 5단계
  { r: 145 },  // 6단계
  { r: 180 },  // 7단계
  { r: 220 },  // 8단계
  { r: 260 },  // 9단계
  { r: 310 }   // 10단계
];

// 이미지 소스 (각자 fruit_*.png 준비해야 함)
const FRUIT_IMAGES_SRC = [
  "fruit_0_0.png", "fruit_0_1.png", "fruit_0_2.png",
  "fruit_1_0.png", "fruit_1_1.png", "fruit_1_2.png",
  "fruit_2_0.png", "fruit_2_1.png", "fruit_2_2.png"
];

const FRUIT_IMAGES = FRUIT_IMAGES_SRC.map(src => {
  const img = new Image();
  img.src = src;
  return img;
});

let fruits = [];
let current, next;
let gameOver = false;
let score = 0;
let highScore = parseInt(localStorage.getItem("highScore")) || 0;
let outOfBoundsTimer = 0;
let lastTime = performance.now();

const sounds = {
  drop: new Audio("https://actions.google.com/sounds/v1/cartoon/wood_plank_flicks.ogg"),
  merge: new Audio("https://actions.google.com/sounds/v1/cartoon/pop.ogg"),
  gameover: new Audio("https://actions.google.com/sounds/v1/cartoon/clang_and_wobble.ogg")
};

function getRandomLevel() {
  let rand = Math.random();
  if (rand < 0.5) return 0;
  if (rand < 0.75) return 1;
  if (rand < 0.9) return 2;
  if (rand < 0.98) return 3;
  return 4;
}

function spawnFruit() {
  let level = getRandomLevel();
  return {
    x: GAME_WIDTH / 2,
    y: 30,
    vx: 0,
    vy: 0,
    level: level,
    r: FRUITS[level].r,
    image: FRUIT_IMAGES[level],
    isDropping: false,
    angle: 0,
    angularVelocity: (Math.random() - 0.5) * 0.05
  };
}

function init() {
  score = 0;
  fruits = [];
  gameOver = false;
  outOfBoundsTimer = 0;
  current = spawnFruit();
  next = spawnFruit();
  lastTime = performance.now();
  update();
}

function dropFruit() {
  if (!current.isDropping) {
    current.isDropping = true;
    fruits.push(current);
    sounds.drop.currentTime = 0;
    sounds.drop.play();
    current = next;
    current.x = GAME_WIDTH / 2;
    current.y = 30;
    current.isDropping = false;
    next = spawnFruit();
  }
}

function drawFruit(f) {
  ctx.save();
  ctx.translate(f.x, f.y);
  let offsetY = f.r * 0.15;
  ctx.rotate(f.angle);
  ctx.drawImage(f.image, -f.r, -f.r + offsetY, f.r * 2, f.r * 2);
  ctx.restore();
}

function update() {
  let now = performance.now();
  let delta = now - lastTime;
  lastTime = now;

  ctx.clearRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

  // 게임 오버 라인
  ctx.strokeStyle = "red";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, TOP_LINE);
  ctx.lineTo(GAME_WIDTH, TOP_LINE);
  ctx.stroke();

  if (gameOver) {
    ctx.fillStyle = "rgba(0,0,0,0.5)";
    ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
    ctx.fillStyle = "#fff";
    ctx.font = "80px Arial";
    ctx.fillText("GAME OVER", GAME_WIDTH / 2 - 200, GAME_HEIGHT / 2 - 100);
    ctx.font = "48px Arial";
    ctx.fillText("점수: " + score, GAME_WIDTH / 2 - 80, GAME_HEIGHT / 2 - 20);
    ctx.fillText("클릭/탭 → 다시 시작", GAME_WIDTH / 2 - 200, GAME_HEIGHT / 2 + 60);    
    return;
  }

  if (!current.isDropping) {
    drawFruit(current);
  }

  let anyOutOfBounds = false;

  for (let f of fruits) {
    f.vy += GRAVITY;
    f.x += f.vx;
    f.y += f.vy;

    f.angle += f.angularVelocity;
    f.angularVelocity *= 0.99;

    if (f.x - f.r < 0) { f.x = f.r; f.vx *= -0; f.angularVelocity *= -1; }
    if (f.x + f.r > GAME_WIDTH) { f.x = GAME_WIDTH - f.r; f.vx *= -0; f.angularVelocity *= -1; }

    if (f.y + f.r > GAME_HEIGHT) {
      f.y = GAME_HEIGHT - f.r;
      f.vy *= -0.4;
      f.vx *= FRICTION;
      f.angularVelocity *= 0.95;
    }

    if (f.y - f.r <= TOP_LINE) {
      anyOutOfBounds = true;
    }
  }

  if (anyOutOfBounds) {
    outOfBoundsTimer += delta;
    if (outOfBoundsTimer >= 2250) {
      gameOver = true;
      sounds.gameover.play();
    }
  } else {
    outOfBoundsTimer = 0;
  }

  for (let i = 0; i < fruits.length; i++) {
    for (let j = i + 1; j < fruits.length; j++) {
      let a = fruits[i], b = fruits[j];
      let dx = b.x - a.x;
      let dy = b.y - a.y;
      let dist = Math.sqrt(dx * dx + dy * dy);
      let minDist = a.r + b.r;

      if (dist < minDist) {
        let overlap = (minDist - dist) / 2;
        let nx = dx / dist;
        let ny = dy / dist;

        a.x -= nx * overlap;
        a.y -= ny * overlap;
        b.x += nx * overlap;
        b.y += ny * overlap;

        a.angularVelocity += (a.vx - b.vx) * 0.002;
        b.angularVelocity += (b.vx - a.vx) * 0.002;

        if (a.level === b.level) {
          let newLevel = a.level + 1;
        
          // ✅ 마지막 과일(수박)은 합쳐지지 않도록 예외 처리
          if (newLevel < FRUITS.length) {
            let newFruit = {
              x: (a.x + b.x) / 2,
              y: (a.y + b.y) / 2,
              vx: (a.vx + b.vx) / 2,
              vy: (a.vy + b.vy) / 2,
              level: newLevel,
              r: FRUITS[newLevel].r,
              image: FRUIT_IMAGES[newLevel],
              isDropping: true,
              angle: 0,
              angularVelocity: (Math.random() - 0.5) * 0.05
            };
            fruits.splice(j, 1);
            fruits.splice(i, 1);
            fruits.push(newFruit);
        
            score += (newLevel * 10);
            if (score > highScore) {
              highScore = score;
              localStorage.setItem("highScore", highScore);
            }
        
            sounds.merge.currentTime = 0;
            sounds.merge.play();
          }
        }        
      }
    }
  }

  for (let f of fruits) {
    drawFruit(f);
  }

  ctx.fillStyle = "#000";
  ctx.font = "36px Arial";
  ctx.fillText("다음 과일:", GAME_WIDTH - 160, 60);
  drawFruit({ ...next, x: GAME_WIDTH - 80, y: 140 });

  ctx.fillStyle = "#000";
  ctx.font = "40px Arial";
  ctx.fillText("점수: " + score, 30, 60);
  ctx.fillText("최고점수: " + highScore, 30, 110);

  requestAnimationFrame(update);
}

canvas.addEventListener("click", () => gameOver ? init() : dropFruit());
canvas.addEventListener("touchstart", e => {
  e.preventDefault();
  // 터치 이동 중 포인터 제어만, 과일 드롭은 하지 않음
});

canvas.addEventListener("touchend", e => {
  e.preventDefault();
  gameOver ? init() : dropFruit();
});

canvas.addEventListener("mousemove", e => {
  if (!current.isDropping && !gameOver) {
    let rect = canvas.getBoundingClientRect();
    let mouseX = e.clientX - rect.left;
    current.x = Math.max(current.r, Math.min(GAME_WIDTH - current.r, mouseX * (GAME_WIDTH / rect.width)));
  }
});
canvas.addEventListener("touchmove", e => {
  if (!current.isDropping && !gameOver) {
    let rect = canvas.getBoundingClientRect();
    let touchX = e.touches[0].clientX - rect.left;
    current.x = Math.max(current.r, Math.min(GAME_WIDTH - current.r, touchX * (GAME_WIDTH / rect.width)));
  }
});

init();
