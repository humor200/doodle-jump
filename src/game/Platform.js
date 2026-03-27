class Platform {
  constructor(x, y, width, type = 'fixed') {
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = 12;
    this.type = type;

    this.color = this.randomColor();
    this.moveSpeed = 1.5;
    this.moveDir = Math.random() > 0.5 ? 1 : -1;
    this.originX = x;

    this.touched = false;
    this.disappearTimer = 0;
  }

  randomColor() {
    return `hsl(${160 + Math.random() * 40}, 70%, 55%)`;
  }

  update(dt) {
    if (this.type === 'moving') {
      this.x += this.moveSpeed * this.moveDir;

      const maxOffset = 50;
      if (this.x > this.originX + maxOffset || this.x < this.originX - maxOffset) {
        this.moveDir *= -1;
      }
    }

    if (this.type === 'disappearing' && this.touched) {
      this.disappearTimer += dt;
    }
  }

  touch() {
    if (this.type === 'disappearing') {
      this.touched = true;
      this.color = `hsl(0, 0%, 50%)`;
    }
  }

  isVisible() {
    if (this.type === 'disappearing' && this.touched && this.disappearTimer > 0.5) {
      return false;
    }
    return true;
  }

  render(ctx, cameraY) {
    if (!this.isVisible()) return;

    const screenY = this.y - cameraY;
    ctx.fillStyle = this.color;
    ctx.fillRect(this.x, screenY, this.width, this.height);
  }

  containsPoint(x, y) {
    return (
      x >= this.x &&
      x <= this.x + this.width &&
      y >= this.y &&
      y <= this.y + this.height
    );
  }
}

export default Platform;
