/**
 * 原生 <dialog> 工具：支持不支持 closedby 属性的浏览器点击背景轻关闭
 */
export function setupDialogFallbacks() {
  if ('closedBy' in HTMLDialogElement.prototype) return;

  const isOutside = (e, dialog) => {
    const r = dialog.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };

  for (const dialog of document.querySelectorAll('dialog[closedby="any"]')) {
    let pressedOutside = false;
    dialog.addEventListener('pointerdown', (e) => {
      pressedOutside = isOutside(e, dialog);
    });
    dialog.addEventListener('pointerup', (e) => {
      if (pressedOutside && isOutside(e, dialog)) dialog.close();
    });
  }
}

export function openLandmarkDialog(lm, onAction, map = null) {
  const dialog = document.getElementById('landmark-dialog');
  const titleEl = document.getElementById('landmark-dialog-title');
  const kvEl = document.getElementById('landmark-dialog-kv');
  const descEl = document.getElementById('landmark-dialog-desc');
  const actionBtn = document.getElementById('landmark-action-btn');

  titleEl.textContent = lm.name;
  kvEl.innerHTML = '';
  const items = [
    ['分类', lm.category || '地标'],
    ['原著章节', lm.chapter || '天铠大陆'],
    ['所属势力', lm.faction || '—'],
    ['相关人物', (lm.npcs || []).join('、') || '—'],
  ];
  if (map?.canon) {
    items.push(['五级层级 / 状态', `${map.canon.level} · 原著已核实`]);
    items.push(['坐标来源', 'game_design 原创布局（非原著测绘）']);
  }
  for (const [k, v] of items) {
    const wrap = document.createElement('div');
    const dt = document.createElement('dt');
    dt.textContent = k;
    const dd = document.createElement('dd');
    dd.textContent = v;
    wrap.append(dt, dd);
    kvEl.append(wrap);
  }
  descEl.textContent = lm.desc || '';

  if (lm.action && lm.actionLabel) {
    actionBtn.textContent = lm.actionLabel;
    actionBtn.classList.remove('hidden');
    actionBtn.onclick = () => {
      dialog.close('action');
      onAction(lm.action, lm);
    };
  } else {
    actionBtn.classList.add('hidden');
    actionBtn.onclick = null;
  }

  dialog.showModal();
}

export function openJsonDialog(title, dataObj, filename) {
  const dialog = document.getElementById('json-dialog');
  const titleEl = document.getElementById('json-dialog-title');
  const viewerEl = document.getElementById('json-viewer');
  const downloadBtn = document.getElementById('json-download-btn');
  const copyBtn = document.getElementById('json-copy-btn');

  const jsonStr = JSON.stringify(dataObj, null, 2);
  titleEl.textContent = `地图数据 · ${title}`;
  viewerEl.textContent = jsonStr;

  downloadBtn.onclick = () => {
    const blob = new Blob([jsonStr], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.append(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  copyBtn.onclick = async () => {
    try {
      await navigator.clipboard.writeText(jsonStr);
      const prev = copyBtn.textContent;
      copyBtn.textContent = '已复制';
      setTimeout(() => { copyBtn.textContent = prev; }, 1200);
    } catch {
      copyBtn.textContent = '复制失败';
    }
  };

  dialog.showModal();
}
