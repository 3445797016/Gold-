export class MacroRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.lastNodes = [];
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = this.canvas.getBoundingClientRect();
    const w = Math.max(1, Math.floor(rect.width * dpr));
    const h = Math.max(1, Math.floor(rect.height * dpr));
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
    return { w: rect.width, h: rect.height, dpr };
  }

  hitTest(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const mx = clientX - rect.left;
    const my = clientY - rect.top;
    for (let i = this.lastNodes.length - 1; i >= 0; i--) {
      const n = this.lastNodes[i];
      if (Math.hypot(mx - n.px, my - n.py) <= n.pr + 12) return n;
    }
    return null;
  }

  render(layer, selectedNodeId, hoverNodeId, timeSec, opts = {}) {
    const { w, h, dpr } = this.resize();
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(dpr, dpr);

    // 宣纸 / 星图底色
    const grad = ctx.createRadialGradient(w * 0.5, h * 0.45, 40, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
    if (layer.bgStyle === 'cosmic-scroll') {
      grad.addColorStop(0, '#f0e7d4');
      grad.addColorStop(0.65, '#dfd6c2');
      grad.addColorStop(1, '#c2c8be');
    } else if (layer.bgStyle === 'jade-dynasty') {
      grad.addColorStop(0, '#eef1e4');
      grad.addColorStop(0.7, '#d9e3d5');
      grad.addColorStop(1, '#bccbc2');
    } else {
      grad.addColorStop(0, '#f3ecda');
      grad.addColorStop(0.65, '#e2dcc7');
      grad.addColorStop(1, '#cbcab8');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    const padLeft = Math.min(72, w * 0.06);
    const padRight = opts.directoryOpen && w > 820 ? 284 : Math.min(72, w * 0.06);
    const padTop = Math.max(114, h * 0.14);
    const padBottom = w > 820 ? 126 : 168;
    const usableW = Math.max(160, w - padLeft - padRight);
    const usableH = Math.max(160, h - padTop - padBottom);

    // 细微舆图纬线与罗盘环（避开底部详栏与右侧目录栏）
    this.drawCompassDecoration(ctx, w, h, timeSec, padRight, padBottom);

    // 山水轮廓修饰
    this.drawInkMountains(ctx, w, h, layer.id);

    // 地域晕染块（与节点共享安全画布坐标系，标题放在椭圆顶部留白处）
    for (const r of layer.regions || []) {
      const cx = padLeft + r.x * usableW;
      const cy = padTop + r.y * usableH;
      const rx = r.rx * usableW;
      const ry = r.ry * usableH;
      ctx.save();
      ctx.fillStyle = r.color;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(64, 86, 76, 0.22)';
      ctx.setLineDash([6, 6]);
      ctx.lineWidth = 1.1;
      ctx.stroke();

      ctx.font = '700 13px "Songti SC", "Noto Serif SC", serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(42, 62, 54, 0.56)';
      ctx.fillText(r.label, cx, cy - ry + 18);
      ctx.restore();
    }

    const nodeMap = new Map();
    this.lastNodes = layer.nodes.map((n) => {
      const obj = {
        ...n,
        px: padLeft + n.x * usableW,
        py: padTop + n.y * usableH,
        pr: Math.max(14, Math.min(32, n.radius * Math.min(usableW / 860, 1.0))),
      };
      nodeMap.set(n.id, obj);
      return obj;
    });

    // 连线与动态流光
    const edgeLabels = [];
    for (const edge of layer.edges || []) {
      const a = nodeMap.get(edge.from);
      const b = nodeMap.get(edge.to);
      if (!a || !b) continue;
      const mx = (a.px + b.px) * 0.5;
      const my = (a.py + b.py) * 0.5 - (edge.style === 'airship' || edge.style === 'ascend' ? 38 : 16);

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(a.px, a.py);
      ctx.quadraticCurveTo(mx, my, b.px, b.py);
      if (edge.style === 'airship' || edge.style === 'ascend') {
        ctx.strokeStyle = 'rgba(184, 134, 42, 0.78)';
        ctx.setLineDash([8, 6]);
        ctx.lineWidth = 2.2;
      } else if (edge.style === 'danger') {
        ctx.strokeStyle = 'rgba(168, 68, 56, 0.62)';
        ctx.setLineDash([5, 5]);
        ctx.lineWidth = 1.8;
      } else if (edge.style === 'guild') {
        ctx.strokeStyle = 'rgba(184, 138, 46, 0.52)';
        ctx.setLineDash([3, 5]);
        ctx.lineWidth = 1.6;
      } else {
        ctx.strokeStyle = 'rgba(66, 94, 84, 0.42)';
        ctx.lineWidth = 1.5;
      }
      ctx.stroke();

      // 动态灵光珠
      if (edge.style === 'airship' || edge.style === 'ascend' || edge.style === 'route') {
        const u = (timeSec * 0.24 + (a.x + b.y)) % 1;
        const qx = (1 - u) * (1 - u) * a.px + 2 * (1 - u) * u * mx + u * u * b.px;
        const qy = (1 - u) * (1 - u) * a.py + 2 * (1 - u) * u * my + u * u * b.py;
        ctx.setLineDash([]);
        ctx.fillStyle = edge.style === 'airship' ? '#e5b84b' : '#2f8a75';
        ctx.beginPath();
        ctx.arc(qx, qy, 3.6, 0, Math.PI * 2);
        ctx.fill();
      }

      if (edge.label) {
        const tMid = edge.labelOffset ?? 0.5;
        const inv = 1 - tMid;
        const lx = inv * inv * a.px + 2 * inv * tMid * mx + tMid * tMid * b.px;
        const ly = inv * inv * a.py + 2 * inv * tMid * my + tMid * tMid * b.py - 8;
        edgeLabels.push({ text: edge.label, x: lx, y: ly });
      }
      ctx.restore();
    }

    // 节点绘制
    for (const n of this.lastNodes) {
      const isSelected = n.id === selectedNodeId;
      const isHover = n.id === hoverNodeId;
      const interactive = Boolean(n.drillLayer || n.sceneId);
      const pulse = Math.sin(timeSec * 2.8 + n.x * 5) * 0.5 + 0.5;

      if (interactive) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(n.px, n.py, n.pr + 6 + pulse * 6, 0, Math.PI * 2);
        ctx.strokeStyle = n.sceneId ? 'rgba(43, 122, 105, 0.45)' : 'rgba(184, 134, 42, 0.46)';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
      }

      ctx.fillStyle = 'rgba(32, 42, 38, 0.20)';
      ctx.beginPath();
      ctx.ellipse(n.px, n.py + n.pr * 0.3, n.pr, n.pr * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = n.color;
      ctx.beginPath();
      ctx.arc(n.px, n.py, isHover ? n.pr + 3 : n.pr, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = isSelected ? '#fff2bd' : isHover ? '#f8e6b4' : 'rgba(246, 240, 224, 0.9)';
      ctx.lineWidth = isSelected ? 3.5 : 2;
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 248, 226, 0.45)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(n.px, n.py, n.pr * 0.68, 0, Math.PI * 2);
      ctx.stroke();

      ctx.font = '700 12px "Songti SC", "Noto Serif SC", serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#fffaf0';
      ctx.fillText(n.name.slice(0, 2), n.px, n.py + 0.5);

      ctx.textBaseline = 'alphabetic';
      ctx.font = '700 12.5px "PingFang SC", "Noto Sans SC", sans-serif';
      const titleY = n.py + n.pr + 17;
      const tw = ctx.measureText(n.name).width + 12;
      ctx.fillStyle = isSelected ? 'rgba(34, 62, 54, 0.92)' : 'rgba(248, 244, 232, 0.92)';
      ctx.strokeStyle = interactive ? n.color : 'rgba(84, 88, 76, 0.35)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(n.px - tw * 0.5, titleY - 12, tw, 19, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = isSelected ? '#fff6dc' : '#20312b';
      ctx.fillText(n.name, n.px, titleY + 1);

      if (n.badge) {
        ctx.font = '600 10px "PingFang SC", "Noto Sans SC", sans-serif';
        const bw = ctx.measureText(n.badge).width + 10;
        ctx.fillStyle = 'rgba(246, 241, 228, 0.90)';
        ctx.beginPath();
        ctx.roundRect(n.px - bw * 0.5, titleY + 9, bw, 13, 3);
        ctx.fill();
        ctx.fillStyle = n.sceneId ? '#1e6e5c' : n.drillLayer ? '#9b6b1d' : 'rgba(66, 76, 70, 0.85)';
        ctx.fillText(n.badge, n.px, titleY + 19);
      }
    }

    // 避让节点本体与标题后再绘制带不透明宣纸衬底的连线标签
    ctx.save();
    ctx.font = '500 10px "PingFang SC", "Noto Sans SC", sans-serif';
    ctx.textAlign = 'center';
    const drawnEdges = [];
    for (const el of edgeLabels) {
      const collidesNode = this.lastNodes.some((n) => Math.hypot(el.x - n.px, el.y - (n.py + 16)) < n.pr + 42);
      const collidesEdge = drawnEdges.some((d) => Math.abs(el.x - d.x) < 62 && Math.abs(el.y - d.y) < 16);
      if (collidesNode || collidesEdge) continue;
      drawnEdges.push(el);
      const lw = ctx.measureText(el.text).width + 8;
      ctx.fillStyle = 'rgba(248, 243, 230, 0.92)';
      ctx.strokeStyle = 'rgba(72, 88, 80, 0.22)';
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.roundRect(el.x - lw * 0.5, el.y - 9, lw, 14, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(42, 54, 48, 0.9)';
      ctx.fillText(el.text, el.x, el.y + 1);
    }
    ctx.restore();

    // 淡雾云带
    const cloudDrift = (timeSec * 12) % (w + 260) - 130;
    ctx.fillStyle = 'rgba(255, 253, 246, 0.24)';
    ctx.beginPath();
    ctx.ellipse(cloudDrift, h * 0.22, 100, 18, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  drawCompassDecoration(ctx, w, h, t, padRight = 72, padBottom = 126) {
    ctx.save();
    ctx.strokeStyle = 'rgba(64, 88, 78, 0.08)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(w * 0.45, h * 0.46, Math.min(w, h) * 0.34, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(w * 0.45, h * 0.46, Math.min(w, h) * 0.20, 0, Math.PI * 2);
    ctx.stroke();

    // 罗盘置于开放舆图区域右下角（高于底部详栏，避开右侧目录）
    const cx = Math.max(56, w - padRight - 14);
    const cy = Math.max(120, h - padBottom - 28);
    ctx.strokeStyle = 'rgba(72, 92, 82, 0.28)';
    ctx.fillStyle = 'rgba(246, 241, 228, 0.52)';
    ctx.beginPath();
    ctx.arc(cx, cy, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(Math.sin(t * 0.3) * 0.06);
    ctx.fillStyle = 'rgba(168, 68, 56, 0.65)';
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(4.5, 0);
    ctx.lineTo(-4.5, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(62, 82, 74, 0.45)';
    ctx.beginPath();
    ctx.moveTo(0, 18);
    ctx.lineTo(4.5, 0);
    ctx.lineTo(-4.5, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.font = '600 10px "Songti SC", serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(54, 72, 64, 0.72)';
    ctx.fillText('北', cx, cy - 28);
    ctx.restore();
  }

  drawInkMountains(ctx, w, h, id) {
    ctx.save();
    const color = id === 'universe' ? 'rgba(62, 78, 92, 0.08)' : 'rgba(56, 92, 78, 0.09)';
    ctx.fillStyle = color;
    const peaks = id === 'muqin' ? [0.12, 0.34, 0.72, 0.88] : [0.18, 0.5, 0.82];
    for (const px of peaks) {
      const x = px * w;
      const y = h * 0.92;
      ctx.beginPath();
      ctx.moveTo(x - 140, y);
      ctx.quadraticCurveTo(x - 28, y - 130, x, y - 95);
      ctx.quadraticCurveTo(x + 36, y - 145, x + 150, y);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }
}
