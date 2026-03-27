export default class Camera {
  constructor(height) {
    this.y = 0;
    this.height = height;
    this.threshold = height * 0.45;
  }

  update(ballY) {
    if (ballY - this.y < this.threshold) {
      this.y = ballY - this.threshold;
    }
  }

  worldToScreen(worldY) {
    return worldY - this.y;
  }
}
