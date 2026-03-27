/**
 * 触控控制器
 * 统一处理移动端和桌面的触控输入
 * 坐标系统：统一使用屏幕坐标，外部负责转换
 */

export const TouchMode = {
  MOVING: 'MOVING',   // 移动模式
  DRAWING: 'DRAWING'  // 画线模式
};

export default class TouchController {
  constructor(options = {}) {
    this.canvas = options.canvas;
    this.width = options.width || 360;
    this.height = options.height || 540;

    // 回调接口（外部实现）
    this.callbacks = {
      onMove: options.onMove || (() => {}),
      onDrawStart: options.onDrawStart || (() => {}),
      onDrawMove: options.onDrawMove || (() => {}),
      onDrawEnd: options.onDrawEnd || (() => {})
    };

    this.mode = TouchMode.MOVING;
    this.keys = { left: false, right: false };
    this.isDrawing = false;
    this.drawingPoints = [];
    this.activeTouchId = null; // 用于跟踪单指

    this._bindEvents();
  }

  _bindEvents() {
    const canvas = this.canvas;

    // 触摸事件
    canvas.addEventListener('touchstart', this._onTouchStart.bind(this), { passive: false });
    canvas.addEventListener('touchmove', this._onTouchMove.bind(this), { passive: false });
    canvas.addEventListener('touchend', this._onTouchEnd.bind(this), { passive: false });
    canvas.addEventListener('touchcancel', this._onTouchEnd.bind(this), { passive: false });

    // 鼠标事件（桌面调试）
    canvas.addEventListener('mousedown', this._onMouseDown.bind(this));
    canvas.addEventListener('mousemove', this._onMouseMove.bind(this));
    canvas.addEventListener('mouseup', this._onMouseUp.bind(this));
    canvas.addEventListener('mouseleave', this._onMouseUp.bind(this));

    // 禁止右键菜单
    canvas.addEventListener('contextmenu', e => e.preventDefault());
  }

  _toScreenCoords(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: (clientX - rect.left) * (this.width / rect.width),
      y: (clientY - rect.top) * (this.height / rect.height)
    };
  }

  _onTouchStart(e) {
    e.preventDefault();
    const touches = e.touches;

    if (touches.length >= 2) {
      // 双指/多指 = 画线模式
      this._startDrawing(touches);
    } else if (touches.length === 1) {
      const touch = touches[0];
      const pos = this._toScreenCoords(touch.clientX, touch.clientY);

      if (this.mode === TouchMode.DRAWING) {
        this._startDrawing(touches);
      } else {
        // 移动模式：单指按左右区域
        this._updateMoveDirection(pos.x);
      }
    }
  }

  _onTouchMove(e) {
    e.preventDefault();
    const touches = e.touches;

    if (this.mode === TouchMode.DRAWING && this.isDrawing) {
      this._updateDrawing(touches);
    } else if (touches.length === 1 && this.mode === TouchMode.MOVING) {
      const touch = touches[0];
      const pos = this._toScreenCoords(touch.clientX, touch.clientY);
      this._updateMoveDirection(pos.x);
    }
  }

  _onTouchEnd(e) {
    e.preventDefault();
    const touches = e.touches;

    if (this.mode === TouchMode.DRAWING && this.isDrawing) {
      if (touches.length < 1) {
        this._finishDrawing();
      }
    }

    if (touches.length === 0) {
      this._stopMoving();
    } else if (touches.length === 1 && this.mode === TouchMode.MOVING) {
      const touch = touches[0];
      const pos = this._toScreenCoords(touch.clientX, touch.clientY);
      this._updateMoveDirection(pos.x);
    }
  }

  _onMouseDown(e) {
    const pos = this._toScreenCoords(e.clientX, e.clientY);

    // 右键或双击 = 画线模式
    if (e.button === 2 || e.detail === 2) {
      this._startDrawingMouse(e.clientX, e.clientY);
    } else if (this.mode === TouchMode.DRAWING) {
      this._startDrawingMouse(e.clientX, e.clientY);
    } else {
      this._updateMoveDirection(pos.x);
    }
  }

  _onMouseMove(e) {
    const pos = this._toScreenCoords(e.clientX, e.clientY);

    if (this.isDrawing) {
      this._updateDrawingMouse(e.clientX, e.clientY);
    } else if (e.buttons > 0 && this.mode === TouchMode.MOVING) {
      this._updateMoveDirection(pos.x);
    }
  }

  _onMouseUp(e) {
    if (this.isDrawing) {
      this._finishDrawing();
    }
    this._stopMoving();
  }

  _updateMoveDirection(screenX) {
    const halfWidth = this.width / 2;

    if (screenX < halfWidth) {
      this.keys.left = true;
      this.keys.right = false;
    } else {
      this.keys.left = false;
      this.keys.right = true;
    }
    this.callbacks.onMove(this.keys);
  }

  _stopMoving() {
    this.keys.left = false;
    this.keys.right = false;
    this.callbacks.onMove(this.keys);
  }

  _startDrawing(touches) {
    this.mode = TouchMode.DRAWING;
    this.isDrawing = true;
    this.drawingPoints = [];
    this._stopMoving();

    // 取多指平均位置
    let sumX = 0, sumY = 0;
    for (let i = 0; i < touches.length; i++) {
      const pos = this._toScreenCoords(touches[i].clientX, touches[i].clientY);
      sumX += pos.x;
      sumY += pos.y;
    }
    const count = touches.length;
    this.drawingPoints.push({ x: sumX / count, y: sumY / count });
    this.callbacks.onDrawStart([...this.drawingPoints]); // 传拷贝
  }

  _startDrawingMouse(clientX, clientY) {
    this.mode = TouchMode.DRAWING;
    this.isDrawing = true;
    this.drawingPoints = [];
    this._stopMoving();

    const pos = this._toScreenCoords(clientX, clientY);
    this.drawingPoints.push(pos);
    this.callbacks.onDrawStart([...this.drawingPoints]);
  }

  _updateDrawing(touches) {
    if (!this.isDrawing || touches.length === 0) return;

    // 取第一个手指的位置（简化处理）
    const pos = this._toScreenCoords(touches[0].clientX, touches[0].clientY);
    this.drawingPoints.push(pos);
    this.callbacks.onDrawMove([...this.drawingPoints]);
  }

  _updateDrawingMouse(clientX, clientY) {
    if (!this.isDrawing) return;
    const pos = this._toScreenCoords(clientX, clientY);
    this.drawingPoints.push(pos);
    this.callbacks.onDrawMove([...this.drawingPoints]);
  }

  _finishDrawing() {
    if (this.drawingPoints.length > 1) {
      this.callbacks.onDrawEnd([...this.drawingPoints]);
    }
    this.isDrawing = false;
    this.drawingPoints = [];
    this.mode = TouchMode.MOVING;
  }

  // 外部接口：切换到画线模式（如按钮调用）
  enterDrawingMode() {
    this.mode = TouchMode.DRAWING;
    this._stopMoving();
  }

  // 外部接口：切换到移动模式
  enterMovingMode() {
    if (this.isDrawing) {
      this._finishDrawing();
    }
    this.mode = TouchMode.MOVING;
  }

  // 外部接口：取消当前画线
  cancelDrawing() {
    this.isDrawing = false;
    this.drawingPoints = [];
    this.mode = TouchMode.MOVING;
  }

  getMode() {
    return this.mode;
  }

  isDrawingMode() {
    return this.mode === TouchMode.DRAWING;
  }

  destroy() {
    const canvas = this.canvas;
    canvas.removeEventListener('touchstart', this._onTouchStart);
    canvas.removeEventListener('touchmove', this._onTouchMove);
    canvas.removeEventListener('touchend', this._onTouchEnd);
    canvas.removeEventListener('touchcancel', this._onTouchEnd);
    canvas.removeEventListener('mousedown', this._onMouseDown);
    canvas.removeEventListener('mousemove', this._onMouseMove);
    canvas.removeEventListener('mouseup', this._onMouseUp);
    canvas.removeEventListener('mouseleave', this._onMouseUp);
  }
}
