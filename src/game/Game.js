import Ball from './Ball.js';
import Platform from './Platform.js';
import DrawnLine from './Line.js';
import Camera from './Camera.js';
import { checkLineCollision } from './Collision.js';

const W = 360;
const H = 540;

const GameState = {
  IDLE: 'IDLE',
  PLAYING: 'PLAYING',
  GAME_OVER: 'GAME_OVER'
};

// 难度配置
const DifficultyConfig = {
  // score 阈值, { gapMin, gapMax, widthMin, widthMax, movingChance, movingSpeed }
  levels: [
    { minScore: 0,   gapMin: 70,  gapMax: 90,  widthMin: 60, widthMax: 100, movingChance: 0,    movingSpeed: 0 },  // 简单
    { minScore: 50,  gapMin: 80,  gapMax: 100, widthMin: 55, widthMax: 90,  movingChance: 0.1,  movingSpeed: 1.0 },  // 入门
    { minScore: 150, gapMin: 90,  gapMax: 115, widthMin: 50, widthMax: 80,  movingChance: 0.2,  movingSpeed: 1.5 },  // 困难
    { minScore: 300, gapMin: 100, gapMax: 130, widthMin: 45, widthMax: 70,  movingChance: 0.3,  movingSpeed: 2.0 },  // 专家
    { minScore: 500, gapMin: 110, gapMax: 150, widthMin: 40, widthMax: 60,  movingChance: 0.4,  movingSpeed: 2.5 },  // 大师
  ]
};

export { GameState, DifficultyConfig };

export default class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.width = W;
    this.height = H;
    this.state = GameState.IDLE;

    this.ball = null;
    this.platforms = [];
    this.lines = [];
    this.currentLine = []; // 正在画的线
    this.camera = null;
    this.score = 0;
    this.maxHeight = 0;
    this.lastBounce = 0;
    this.startPlatformY = H - 65;

    this.keys = { left: false, right: false };

    this.setupInput();
  }

  setupInput() {
    window.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        this.keys.left = true;
      }
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        this.keys.right = true;
      }
    });

    window.addEventListener('keyup', (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        this.keys.left = false;
      }
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        this.keys.right = false;
      }
    });
  }

  start() {
    this.state = GameState.PLAYING;
    this.init();
    this.loop();
  }

  init() {
    this.ball = new Ball(W / 2, H - 80);
    this.ball.vy = -10;

    this.camera = new Camera(H);

    this.platforms = [];
    this.lines = [];
    this.currentLine = [];

    const starterPlatform = new Platform(W / 2 - 50, H - 65, 100, 'fixed');
    starterPlatform.isStarter = true;
    starterPlatform.color = '#00d4aa';
    this.platforms.push(starterPlatform);

    for (let i = 1; i <= 10; i++) {
      const y = H - 65 - 75 * i + (Math.random() * 20 - 10);
      const x = Math.random() * (W - 80);
      const width = 60 + Math.random() * 40;
      this.platforms.push(new Platform(x, y, width, 'fixed'));
    }

    this.score = 0;
    this.maxHeight = 0;
    this.lastBounce = 0;
  }

  addPlatform(y, width = 70, type = 'fixed', movingSpeed = 0) {
    const x = Math.random() * (W - width);
    const platform = new Platform(x, y, width, type);
    if (type === 'moving') {
      platform.moveSpeed = movingSpeed;
    }
    this.platforms.push(platform);
  }

  addLine(points) {
    // points 已经是世界坐标（从 GameCanvas.vue 传入）
    this.lines.push(new DrawnLine(points));
    this.currentLine = [];
  }

  getLines() {
    return this.lines;
  }

  // 获取当前难度等级
  getDifficultyLevel() {
    const levels = DifficultyConfig.levels;
    for (let i = levels.length - 1; i >= 0; i--) {
      if (this.score >= levels[i].minScore) {
        return levels[i];
      }
    }
    return levels[0];
  }

  setCurrentLine(points) {
    this.currentLine = points;
  }

  update(dt) {
    if (!this.ball || !this.camera) return;

    this.ball.update(this.keys);

    // 平台碰撞（下落时）- 用屏幕坐标
    if (this.ball.vy > 0) {
      const ballScreenY = this.ball.y - this.camera.y;
      const footScreen = ballScreenY + this.ball.radius;
      const prevFootScreen = footScreen - this.ball.vy;

      for (const plat of this.platforms) {
        if (!plat.isVisible || !plat.touch) continue;
        const platTopScreen = plat.y - this.camera.y;
        const platBottomScreen = platTopScreen + plat.height;

        if (this.ball.x < plat.x - 5 || this.ball.x > plat.x + plat.width + 5) continue;

        const crossedTop = prevFootScreen <= platTopScreen + 2 && footScreen >= platTopScreen;
        const insidePlatform = footScreen >= platTopScreen && footScreen <= platBottomScreen + this.ball.vy;

        if (crossedTop || insidePlatform) {
          plat.touch();
          this.ball.y = platTopScreen - this.ball.radius + this.camera.y;
          this.ball.jump();
        }
      }

      // 画线碰撞 - 弹跳更高
      const lineTopY = checkLineCollision(this.ball, this.lines, this.camera.y, this.lastBounce);
      if (lineTopY !== null) {
        this.ball.y = lineTopY - this.ball.radius;
        this.ball.vy = Ball.JUMP_VEL * 1.2; // 比平台跳得更高
        this.lastBounce = Date.now();
      }
    }

    this.camera.update(this.ball.y);

    for (const plat of this.platforms) {
      plat.update(dt);
    }

    const highestPlatformY = Math.min(...this.platforms.map(p => p.y));
    if (highestPlatformY > this.camera.y - 150) {
      const level = this.getDifficultyLevel();
      const gap = level.gapMin + Math.random() * (level.gapMax - level.gapMin);
      const width = level.widthMin + Math.random() * (level.widthMax - level.widthMin);
      const newY = highestPlatformY - gap;

      // 根据难度决定平台类型
      let type = 'fixed';
      if (level.movingChance > 0 && Math.random() < level.movingChance) {
        type = 'moving';
      }
      this.addPlatform(newY, width, type, level.movingSpeed);
    }

    this.platforms = this.platforms.filter(p => p.y - this.camera.y < H + 60);

    this.lines = this.lines.filter(l => {
      const now = Date.now();
      return !l.shouldRemove(now) && l.points.some(p => p.y > this.camera.y - 100);
    });

    const height = Math.max(0, (this.startPlatformY) - this.ball.y) / 10;
    this.score = Math.floor(height);
    if (this.score > this.maxHeight) {
      this.maxHeight = this.score;
    }

    if (this.ball.y - this.camera.y > H + 50) {
      this.gameOver();
    }
  }

  render() {
    const ctx = this.canvas.getContext('2d');
    ctx.fillStyle = '#0f0f23';
    ctx.fillRect(0, 0, this.width, this.height);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
    for (let i = 0; i < 20; i++) {
      const x = ((i * 73 + this.camera.y * 0.1) % W);
      const y = ((i * 97 + this.camera.y * 0.3) % H);
      const size = 1 + (i % 3);
      ctx.beginPath();
      ctx.arc(x, y, size, 0, Math.PI * 2);
      ctx.fill();
    }

    for (const plat of this.platforms) {
      plat.render(ctx, this.camera.y);
    }

    const now = Date.now();
    for (const line of this.lines) {
      line.render(ctx, this.camera.y, now);
    }

    // 渲染当前正在画的线（世界坐标，需要减去 cameraY）
    if (this.currentLine.length > 1) {
      ctx.strokeStyle = '#ffcc00';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(this.currentLine[0].x, this.currentLine[0].y - this.camera.y);
      for (let i = 1; i < this.currentLine.length; i++) {
        ctx.lineTo(this.currentLine[i].x, this.currentLine[i].y - this.camera.y);
      }
      ctx.stroke();
    }

    if (this.ball) {
      this.ball.render(ctx, this.camera.y);
    }
  }

  loop() {
    if (this.state !== GameState.PLAYING) return;

    const currentTime = performance.now();
    let dt = currentTime - (this.lastTime || currentTime);
    this.lastTime = currentTime;

    // 限制最大 dt，避免 iOS 后台唤醒后跳帧
    if (dt > 100) dt = 16.67;
    if (dt < 1) dt = 16.67;

    this.update(dt);
    this.render();

    requestAnimationFrame(() => this.loop());
  }

  gameOver() {
    this.state = GameState.GAME_OVER;

    // 获取分数排名
    const rankInfo = this._saveHighScore(this.score);
    this._rankInfo = rankInfo;
  }

  // 获取排名信息（游戏结束后调用）
  getRankInfo() {
    return this._rankInfo || null;
  }

  _saveHighScore(score) {
    try {
      // 获取历史排名
      const saved = localStorage.getItem('doodleJumpHighScores') || '[]';
      const scores = JSON.parse(saved);

      // 添加当前分数
      const now = Date.now();
      scores.push({ score, time: now });

      // 按分数降序排列
      scores.sort((a, b) => b.score - a.score);

      // 只保留前3名
      const top3 = scores.slice(0, 3);

      // 保存
      localStorage.setItem('doodleJumpHighScores', JSON.stringify(top3));

      // 检查当前分数是第几名
      const rank = top3.findIndex(s => s.score === score && s.time === now);
      return { rank: rank >= 0 ? rank + 1 : null, score };
    } catch (e) {
      return { rank: null, score };
    }
  }

  restart() {
    this.state = GameState.PLAYING;
    this.lastTime = 0;
    this.init();
    this.loop();
  }

  getScore() {
    return this.score;
  }
}
