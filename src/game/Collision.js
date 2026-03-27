// 纯函数，直接用世界坐标检测

export function checkPlatformCollision(ball, platforms, cameraY) {
  if (ball.vy <= 0) return null;

  const ballScreenY = ball.y - cameraY;
  const footScreen = ballScreenY + ball.radius;
  const prevFootScreen = footScreen - ball.vy;

  for (const plat of platforms) {
    if (!plat.isVisible || !plat.touch) continue;

    const platTopScreen = plat.y - cameraY;
    const platBottomScreen = platTopScreen + plat.height;

    if (ball.x < plat.x - 5 || ball.x > plat.x + plat.width + 5) continue;

    const crossedTop = prevFootScreen <= platTopScreen + 2 && footScreen >= platTopScreen;
    const insidePlatform = footScreen >= platTopScreen && footScreen <= platBottomScreen + ball.vy;

    if (crossedTop || insidePlatform) {
      plat.touch();
      return platTopScreen;
    }
  }
  return null;
}

// nearestPoint 函数 - 返回最近点和距离
function nearestPoint(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1, dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  let t = lenSq > 0 ? ((px - x1) * dx + (py - y1) * dy) / lenSq : 0;
  if (t < 0) t = 0;
  else if (t > 1) t = 1;
  const nx = x1 + t * dx;
  const ny = y1 + t * dy;
  return {
    nx, ny,
    dist: Math.sqrt((px - nx) * (px - nx) + (py - ny) * (py - ny))
  };
}

export function checkLineCollision(ball, lines, cameraY, lastBounce) {
  if (ball.vy <= 0) return null;
  if (Date.now() - lastBounce < 200) return null;

  // ball.y + ball.radius 是世界坐标中球底的 Y
  const footWorld = ball.y + ball.radius;

  for (const line of lines) {
    if (line.bounced) continue;

    for (let i = 0; i < line.points.length - 1; i++) {
      const p1 = line.points[i];
      const p2 = line.points[i + 1];
      const near = nearestPoint(ball.x, footWorld, p1.x, p1.y, p2.x, p2.y);

      if (near.dist < 12) {
        // 线的世界 Y 坐标最小的点
        const lineTopWorld = Math.min(p1.y, p2.y);
        return lineTopWorld;
      }
    }
  }
  return null;
}
