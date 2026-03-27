export default class DrawnLine {
  constructor(points) {
    // 深拷贝，防止外部修改影响已存储的线
    this.points = points.map(p => ({ x: p.x, y: p.y }));
    this.bounced = false;
    this.createdAt = Date.now();
    this.lifetime = 1500; // 1.5秒后消失
    this.blinkStart = 1200; // 最后0.3秒开始闪烁
  }

  shouldRemove(now) {
    return now - this.createdAt > this.lifetime;
  }

  getOpacity(now) {
    const age = now - this.createdAt;
    if (age < this.blinkStart) return 1;
    // 闪烁：每100ms切换
    const blinkPhase = Math.floor((age - this.blinkStart) / 100);
    return blinkPhase % 2 === 0 ? 1 : 0.3;
  }

  nearestPoint(px, py) {
    let minDist = Infinity;
    let lineTopY = 0;

    for (let i = 0; i < this.points.length - 1; i++) {
      const p1 = this.points[i];
      const p2 = this.points[i + 1];

      const dx = p2.x - p1.x;
      const dy = p2.y - p1.y;
      const lenSq = dx * dx + dy * dy;

      let t = 0;
      if (lenSq > 0) {
        t = Math.max(0, Math.min(1, ((px - p1.x) * dx + (py - p1.y) * dy) / lenSq));
      }

      const nearestX = p1.x + t * dx;
      const nearestY = p1.y + t * dy;

      const distX = px - nearestX;
      const distY = py - nearestY;
      const dist = Math.sqrt(distX * distX + distY * distY);

      if (dist < minDist) {
        minDist = dist;
        lineTopY = Math.min(p1.y, p2.y);
      }
    }

    return { dist: minDist, lineTopY };
  }

  render(ctx, cameraY, now = Date.now()) {
    if (this.points.length < 2) return;

    const opacity = this.getOpacity(now);
    if (opacity <= 0) return;

    ctx.beginPath();
    ctx.moveTo(this.points[0].x, this.points[0].y - cameraY);

    for (let i = 1; i < this.points.length; i++) {
      ctx.lineTo(this.points[i].x, this.points[i].y - cameraY);
    }

    if (this.bounced) {
      ctx.strokeStyle = `rgba(100,100,100,${opacity * 0.3})`;
    } else {
      // 未使用时红色，闪烁时用更亮的红色
      const age = now - this.createdAt;
      if (age > this.blinkStart) {
        ctx.strokeStyle = `rgba(255,100,100,${opacity})`;
      } else {
        ctx.strokeStyle = `rgba(255,107,107,${opacity})`;
      }
    }
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
}
