<template>
  <div class="game-wrapper">
    <!-- 开始界面 -->
    <div v-if="gameState === 'idle'" class="overlay">
      <div class="start-screen">
        <h1 class="title">涂鸦跳跃</h1>
        <p class="instructions">
          <span class="desktop-hint">← → 移动，画线搭桥，别掉下去</span>
          <span class="mobile-hint">单指左右移动，双指画线</span>
        </p>
        <button class="btn" @click="startGame">开始游戏</button>
      </div>
    </div>

    <!-- 游戏结束界面 -->
    <div v-if="gameState === 'gameOver'" class="overlay">
      <div class="game-over-screen">
        <!-- 排名提示 -->
        <div v-if="rank === 1" class="trophy-popup">
          <div class="trophy">🏆</div>
          <div class="trophy-text">新纪录！</div>
        </div>
        <div v-else-if="rank === 2" class="rank-toast">🥈 第二名！</div>
        <div v-else-if="rank === 3" class="rank-toast rank-3">🥉 第三名</div>

        <h1 class="title">游戏结束</h1>
        <p class="score-label">本局分数</p>
        <p class="current-score">{{ score }}</p>
        <p class="best-score">最高分: {{ bestScore }}</p>
        <button class="btn" @click="restartGame">再来一局</button>
      </div>
    </div>

    <!-- HUD -->
    <div v-if="gameState === 'playing'" class="hud">
      <span class="hud-item">🏆 {{ score }}</span>
      <span class="hud-item">📈 {{ maxHeight }}m</span>
    </div>

    <!-- 画线模式按钮 -->
    <div v-if="gameState === 'playing'" class="draw-mode-container">
      <button
        class="draw-mode-btn"
        :class="{ active: isDrawMode }"
        @click="toggleDrawMode"
      >
        {{ isDrawMode ? '✏️ 画线中' : '🖌️ 画线' }}
      </button>
      <span class="draw-hint">双指也可画线</span>
    </div>

    <!-- 左右触控区域指示 -->
    <div v-if="gameState === 'playing'" class="touch-zones">
      <div class="touch-zone left">
        <span class="arrow">◀</span>
      </div>
      <div class="touch-zone right">
        <span class="arrow">▶</span>
      </div>
    </div>

    <!-- Canvas -->
    <canvas
      ref="canvasRef"
      width="360"
      height="540"
    ></canvas>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import Game from '../game/Game.js'
import TouchController, { TouchMode } from '../game/TouchController.js'

const canvasRef = ref(null)
const gameState = ref('idle')
const score = ref(0)
const maxHeight = ref(0)
const bestScore = ref(0)
const isDrawMode = ref(false)
const rank = ref(0)

let game = null
let touchController = null
let scoreInterval = null

onMounted(() => {
  game = new Game(canvasRef.value)

  // 从 localStorage 读取最高分
  loadHighScores()

  // 初始化触控控制器
  touchController = new TouchController({
    canvas: canvasRef.value,
    width: 360,
    height: 540,
    onMove: handleMove,
    onDrawStart: handleDrawStart,
    onDrawMove: handleDrawMove,
    onDrawEnd: handleDrawEnd
  })
})

onUnmounted(() => {
  if (touchController) {
    touchController.destroy()
    touchController = null
  }
  if (game) {
    game.state = 'STOPPED' // 停止游戏循环
  }
  if (scoreInterval) {
    clearInterval(scoreInterval)
  }
})

// 移动控制回调（屏幕坐标 → 传给 Game）
function handleMove(keys) {
  if (game && game.ball) {
    // 合并到 game.keys（不替换整个对象，保持键盘事件监听兼容）
    game.keys.left = keys.left
    game.keys.right = keys.right
  }
}

// 加载历史最高分
function loadHighScores() {
  try {
    const saved = localStorage.getItem('doodleJumpHighScores')
    if (saved) {
      const scores = JSON.parse(saved)
      if (scores.length > 0) {
        bestScore.value = scores[0].score
      }
    }
  } catch (e) {
    bestScore.value = 0
  }
}

// 画线开始（屏幕坐标）
function handleDrawStart(screenPoints) {
  if (!game || gameState.value !== 'playing') return

  // 转换为世界坐标
  const worldPoints = screenToWorld(screenPoints)
  game.setCurrentLine(worldPoints)
}

// 画线移动（屏幕坐标）
function handleDrawMove(screenPoints) {
  if (!game || gameState.value !== 'playing') return

  const worldPoints = screenToWorld(screenPoints)
  game.setCurrentLine(worldPoints)
}

// 画线结束（屏幕坐标）
function handleDrawEnd(screenPoints) {
  if (!game || gameState.value !== 'playing') return
  isDrawMode.value = false

  const worldPoints = screenToWorld(screenPoints)
  if (worldPoints.length > 1) {
    game.addLine(worldPoints)
  }
  game.setCurrentLine([])
}

// 屏幕坐标转世界坐标
function screenToWorld(screenPoints) {
  const cameraY = game?.camera?.y || 0
  return screenPoints.map(p => ({
    x: p.x,
    y: p.y + cameraY
  }))
}

// 切换画线模式
function toggleDrawMode() {
  if (!touchController) return

  if (isDrawMode.value) {
    touchController.enterMovingMode()
    isDrawMode.value = false
  } else {
    touchController.enterDrawingMode()
    isDrawMode.value = true
  }
}

function startGame() {
  game.start()
  gameState.value = 'playing'
  isDrawMode.value = false
  startScorePolling()
}

function restartGame() {
  game.restart()
  gameState.value = 'playing'
  isDrawMode.value = false
  score.value = 0
  maxHeight.value = 0
  rank.value = 0
  startScorePolling()
}

function startScorePolling() {
  if (scoreInterval) {
    clearInterval(scoreInterval)
  }
  scoreInterval = setInterval(() => {
    if (!game) return
    score.value = game.getScore()
    maxHeight.value = Math.floor(score.value / 10)

    if (game.state === 'GAME_OVER') {
      // 获取排名
      const rankInfo = game.getRankInfo()
      if (rankInfo && rankInfo.rank) {
        rank.value = rankInfo.rank
        loadHighScores() // 刷新最高分
      }
      gameState.value = 'gameOver'
      clearInterval(scoreInterval)
      scoreInterval = null
    }
  }, 100)
}
</script>

<style scoped>
.game-wrapper {
  width: 360px;
  height: 540px;
  background: #0f0f23;
  position: relative;
  overflow: hidden;
  border-radius: 12px;
}

/* 手机小屏幕：撑满屏幕但保持比例 */
@media (max-height: 580px) {
  .game-wrapper {
    width: 100vw;
    height: calc(100vw * 1.5);
    max-height: 100vh;
    border-radius: 0;
  }
}

@media (min-height: 700px) {
  .game-wrapper {
    box-shadow: 0 0 30px rgba(0, 255, 204, 0.3);
  }
}

.overlay {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0, 0, 0, 0.9);
  color: white;
  z-index: 10;
  text-align: center;
}

.start-screen,
.game-over-screen {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
}

/* 排名提示 */
.trophy-popup {
  animation: trophy-bounce 0.6s ease-out;
}

.trophy {
  font-size: 64px;
  animation: trophy-shake 0.5s ease-in-out 0.3s;
}

.trophy-text {
  font-size: 24px;
  color: #ffd700;
  font-weight: bold;
  text-shadow: 0 0 10px rgba(255, 215, 0, 0.5);
  animation: glow-pulse 1s ease-in-out infinite;
}

@keyframes trophy-bounce {
  0% { transform: scale(0); opacity: 0; }
  50% { transform: scale(1.2); }
  100% { transform: scale(1); opacity: 1; }
}

@keyframes trophy-shake {
  0%, 100% { transform: rotate(0deg); }
  25% { transform: rotate(-10deg); }
  75% { transform: rotate(10deg); }
}

@keyframes glow-pulse {
  0%, 100% { text-shadow: 0 0 10px rgba(255, 215, 0, 0.5); }
  50% { text-shadow: 0 0 20px rgba(255, 215, 0, 0.8), 0 0 30px rgba(255, 215, 0, 0.4); }
}

.rank-toast {
  padding: 8px 20px;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 20px;
  font-size: 18px;
  animation: toast-in 0.4s ease-out;
}

.rank-toast.rank-3 {
  font-size: 14px;
  opacity: 0.7;
}

@keyframes toast-in {
  0% { transform: translateY(-20px); opacity: 0; }
  100% { transform: translateY(0); opacity: 1; }
}

.title {
  font-size: 48px;
  color: #00ffcc;
  margin: 0;
}

.score-label {
  font-size: 18px;
  margin: 0;
}

.current-score {
  font-size: 64px;
  color: #00ffcc;
  margin: 0;
  font-weight: bold;
}

.best-score {
  font-size: 16px;
  margin: 0;
}

.instructions {
  font-size: 14px;
  margin: 0;
  color: rgba(255,255,255,0.7);
}

.mobile-hint {
  display: none;
}

@media (pointer: coarse) {
  .desktop-hint { display: none; }
  .mobile-hint { display: inline; }
}

.btn {
  padding: 12px 32px;
  font-size: 18px;
  background: #00ffcc;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  color: #0f0f23;
  font-weight: bold;
  margin-top: 16px;
}

.btn:hover {
  background: #00ddbb;
}

.hud {
  position: absolute;
  top: 10px;
  left: 12px;
  right: 12px;
  display: flex;
  justify-content: space-between;
  color: white;
  font-size: 16px;
  z-index: 5;
  pointer-events: none;
}

.draw-mode-container {
  position: absolute;
  bottom: 150px;  /* 在触控区域上方 */
  right: 12px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  z-index: 5;
}

.draw-mode-btn {
  padding: 8px 16px;
  font-size: 14px;
  background: rgba(0, 0, 0, 0.6);
  border: 2px solid rgba(255,255,255,0.3);
  border-radius: 20px;
  color: white;
  cursor: pointer;
  transition: all 0.2s;
}

.draw-mode-btn.active {
  background: rgba(255, 107, 107, 0.8);
  border-color: #ff6b6b;
}

.draw-hint {
  font-size: 10px;
  color: rgba(255,255,255,0.5);
}

/* 左右触控区域指示 */
.touch-zones {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  height: 140px;
  display: flex;
  pointer-events: none;
  z-index: 4;
}

.touch-zone {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(255,255,255,0.04);
  border: 2px dashed rgba(255,255,255,0.12);
}

.touch-zone .arrow {
  font-size: 40px;
  color: rgba(255,255,255,0.25);
  font-weight: bold;
  text-shadow: 0 2px 4px rgba(0,0,0,0.3);
}

.touch-zone.left {
  border-right: 1px solid rgba(255,255,255,0.08);
  border-radius: 0 0 0 8px;
}

.touch-zone.right {
  border-left: 1px solid rgba(255,255,255,0.08);
  border-radius: 0 0 8px 0;
}

canvas {
  display: block;
  width: 100%;
  height: 100%;
  cursor: crosshair;
}

.game-wrapper {
  width: 360px;
  height: 540px;
  background: #0f0f23;
  position: relative;
  overflow: hidden;
  border-radius: 12px;
}

/* 手机小屏幕：撑满屏幕 */
@media (max-height: 580px) {
  .game-wrapper {
    width: 100vw;
    height: calc(100vw * 1.5);
    max-height: 100vh;
    border-radius: 0;
  }
}
</style>
