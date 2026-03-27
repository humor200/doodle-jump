export default class Ball {
  static MOVE_SPEED = 4.5;
  static GRAVITY = 0.32;
  static JUMP_VEL = -10;

  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.vy = 0;
    this.radius = 15;
    this.color = '#00ffcc';
  }

  update(keys) {
    if (keys.left) {
      this.x -= Ball.MOVE_SPEED;
    }
    if (keys.right) {
      this.x += Ball.MOVE_SPEED;
    }

    if (this.x < -this.radius) {
      this.x = 360 + this.radius;
    }
    if (this.x > 360 + this.radius) {
      this.x = -this.radius;
    }

    this.vy += Ball.GRAVITY;
    this.y += this.vy;
  }

  jump() {
    this.vy = Ball.JUMP_VEL;
  }

  render(ctx, cameraY) {
    const screenY = this.y - cameraY;

    ctx.save();
    ctx.translate(this.x, screenY);

    // Stretch effect based on velocity
    const stretch = 1 + Math.abs(this.vy) * 0.02;
    ctx.scale(1 / stretch, stretch);

    // Draw body
    ctx.beginPath();
    ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
    ctx.fillStyle = this.color;
    ctx.fill();

    // Draw eyes
    const eyeRadius = 3;
    const eyeOffsetX = 5;
    const eyeOffsetY = -2;

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-eyeOffsetX, eyeOffsetY, eyeRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(eyeOffsetX, eyeOffsetY, eyeRadius, 0, Math.PI * 2);
    ctx.fill();

    // Draw pupils
    ctx.fillStyle = '#000000';
    ctx.beginPath();
    ctx.arc(-eyeOffsetX, eyeOffsetY + 1, 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(eyeOffsetX, eyeOffsetY + 1, 1.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  get footY() {
    return this.y + this.radius;
  }
}
