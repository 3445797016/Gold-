import * as THREE from 'three';

const _YAW = THREE.MathUtils.degToRad(45);
const _PITCH = THREE.MathUtils.degToRad(42);
const _DIST = 66;
const MAP_CALIB = {
  centerX: -16.0,
  centerZ: 13.5,
  orthoHeight: 76.0,
  aspect: 1280 / 960,
  camOffset: new THREE.Vector3(
    Math.sin(_YAW) * Math.cos(_PITCH) * _DIST,
    Math.sin(_PITCH) * _DIST,
    Math.cos(_YAW) * Math.cos(_PITCH) * _DIST,
  ),
};

const _calibCam = new THREE.OrthographicCamera(
  (-MAP_CALIB.orthoHeight * MAP_CALIB.aspect) / 2,
  (MAP_CALIB.orthoHeight * MAP_CALIB.aspect) / 2,
  MAP_CALIB.orthoHeight / 2,
  -MAP_CALIB.orthoHeight / 2,
  0.1,
  300,
);
_calibCam.position.set(
  MAP_CALIB.centerX + MAP_CALIB.camOffset.x,
  MAP_CALIB.camOffset.y,
  MAP_CALIB.centerZ + MAP_CALIB.camOffset.z,
);
_calibCam.lookAt(MAP_CALIB.centerX, 0, MAP_CALIB.centerZ);
_calibCam.updateMatrixWorld(true);
_calibCam.updateProjectionMatrix();

const _tmpV = new THREE.Vector3();
const _ray = new THREE.Ray();
const _groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

export function worldToMapUV(x, z) {
  _tmpV.set(x, 0, z).project(_calibCam);
  return { u: (_tmpV.x + 1) * 0.5, v: (1 - _tmpV.y) * 0.5 };
}

export function mapUVToWorld(u, v) {
  const ndcX = u * 2 - 1;
  const ndcY = 1 - v * 2;
  const origin = new THREE.Vector3(ndcX, ndcY, -1).unproject(_calibCam);
  const target = new THREE.Vector3(ndcX, ndcY, 1).unproject(_calibCam);
  _ray.set(origin, target.sub(origin).normalize());
  const hit = new THREE.Vector3();
  _ray.intersectPlane(_groundPlane, hit);
  return { x: hit.x, z: hit.z };
}

export const TOWN_LANDMARKS = [
  { id: 'loft', name: '破旧阁楼 · 卓文居所', x: -26.0, z: 22.5, layer: 'canon', ref: '原著 Ch.1、6', desc: '卓文与春儿所居外院破屋，残破玉鼎藏于此间。', color: '#e8c474', icon: '屋' },
  { id: 'outer', name: '卓家外院', x: -13.5, z: 16.5, layer: 'canon', ref: '原著 Ch.1、15–18', desc: '卓家外院弟子杂居之所，外院大总管刘涛巡视于此。', color: '#d8b468', icon: '院' },
  { id: 'stele', name: '演武场 · 觉魂碑', x: 17.5, z: -3.5, layer: 'canon', ref: '原著 Ch.1、9–13', desc: '卓家觉魂仪式所在，家主卓向鼎观礼大典，古碑随铠魂品质显现十色灵芒。', color: '#42f2dc', icon: '碑' },
  { id: 'ningxiang', name: '内院 · 凝香阁', x: -16.0, z: -29.0, layer: 'canon', ref: '原著 Ch.1、4–5', desc: '内院精致双层阁楼，灵气充沛，曾为卓文旧居。', color: '#64d8b4', icon: '阁' },
  { id: 'wolong', name: '卧龙阁 · 二伯卓鼎天居所', x: -1.5, z: -33.5, layer: 'canon', ref: '原著 Ch.8–10', desc: '二伯卓鼎天内院深处宅院，由黑雨卫首领龙岩率百人私兵拱卫（注：家主为卓向鼎 Ch.1）。', color: '#f2b84b', icon: '卧' },
  { id: 'qianlong', name: '潜龙阁 · 卓文新居', x: 14.5, z: -27.5, layer: 'canon', ref: '原著 Ch.13、16–18', desc: '内院核心阁，阁前有广场、高大石碑、朱红大门与双石狮。', color: '#ffd36b', icon: '潜' },
  { id: 'gongfa', name: '功法阁', x: -27.5, z: -33.5, layer: 'canon', ref: '原著 Ch.25', desc: '内院深处占地宽广的塔状阁楼，典藏卓家历代功法武技。', color: '#d8a862', icon: '功' },
  { id: 'zhongli', name: '战魂阁 · 三层重力塔', x: 27.5, z: -25.5, layer: 'canon', ref: '原著 Ch.72–73', desc: '战魂阁内三层重力古塔，逐层倍增重力以淬炼肉身元力。', color: '#e89d52', icon: '塔' },
  { id: 'hualong', name: '化龙池', x: -11.5, z: -37.2, layer: 'canon', ref: '原著 Ch.40', desc: '卓家秘地金黄龙血小池，蕴含一丝上古真龙血脉。', color: '#ffcf48', icon: '池' },
  { id: 'bailian', name: '白莲阁 · 卓香儿', x: -26.5, z: -19.5, layer: 'canon', ref: '原著 Ch.14、18–19', desc: '内院核心三阁之一，阁主卓香儿。', color: '#b4e4c8', icon: '莲' },
  { id: 'heilong', name: '黑龙阁 · 卓天', x: 26.0, z: -13.5, layer: 'canon', ref: '原著 Ch.18–20、31', desc: '内院核心三阁之一，阁主卓天。', color: '#9ab0d8', icon: '黑' },
  { id: 'lanmei', name: '蓝魅阁 · 卓魅雪', x: 13.0, z: -36.8, layer: 'canon', ref: '原著 Ch.18–20、61', desc: '内院核心三阁之一，阁主卓魅雪。', color: '#86c6f2', icon: '魅' },
  { id: 'gate', name: '卓家府门', x: 12.5, z: 18.5, layer: 'game_design', ref: 'game_design', desc: '连接卓家大院与藤甲城坊市街道的门楼望台（城主古越天 Ch.91、157）。', color: '#d97654', icon: '门' },
  { id: 'market', name: '藤甲城商业街（卓/王/陈）', x: 31.0, z: 24.5, layer: 'canon', ref: '原著 Ch.27、59、76', desc: '三大家族卓/王/陈坊市云集（柳家与流炎佣兵团驻城外柳川镇 Ch.58、136）。', color: '#e6a856', icon: '市' },
  { id: 'wanbao', name: '万宝阁（珍宝商阁）', x: 36.0, z: 14.5, layer: 'canon', ref: '原著 Ch.73', desc: '藤甲城独立珍宝商阁，主营灵草丹药，与交易会所分属两处。', color: '#e6c368', icon: '宝' },
  { id: 'trading', name: '交易会所 · 仓木大师', x: 47.5, z: 25.5, layer: 'canon', ref: '原著 Ch.59–62', desc: '城主府于城中心为三品奥术师仓木大师所建，内禁斗殴、奇珍汇聚。', color: '#f0bc52', icon: '会' },
  { id: 'stage', name: '演武木台', x: 25.0, z: 3.8, layer: 'game_design', ref: 'game_design', desc: '外院与内院弟子切磋较技的木石擂台。', color: '#c48d56', icon: '台' },
];

export function initMapOverview(ctx) {
  const {
    minimapCanvas, getPlayerState, getNpcs, teleportPlayer,
    closeModals, openWorldModal, showToast,
    sceneId = 'tengjia',
    landmarks = TOWN_LANDMARKS,
    mapImageSrc = './assets/handpainted/ui/map_tengjia_painted.webp',
    mapCalib = MAP_CALIB,
    onTravelScene = null,
  } = ctx;
  const ACTIVE_LANDMARKS = landmarks;
  if (mapCalib && mapCalib !== MAP_CALIB) {
    MAP_CALIB.centerX = mapCalib.centerX;
    MAP_CALIB.centerZ = mapCalib.centerZ;
    MAP_CALIB.orthoHeight = mapCalib.orthoHeight;
    _calibCam.left = (-MAP_CALIB.orthoHeight * MAP_CALIB.aspect) / 2;
    _calibCam.right = (MAP_CALIB.orthoHeight * MAP_CALIB.aspect) / 2;
    _calibCam.top = MAP_CALIB.orthoHeight / 2;
    _calibCam.bottom = -MAP_CALIB.orthoHeight / 2;
    _calibCam.position.set(
      MAP_CALIB.centerX + MAP_CALIB.camOffset.x,
      MAP_CALIB.camOffset.y,
      MAP_CALIB.centerZ + MAP_CALIB.camOffset.z,
    );
    _calibCam.lookAt(MAP_CALIB.centerX, 0, MAP_CALIB.centerZ);
    _calibCam.updateProjectionMatrix();
    _calibCam.updateMatrixWorld(true);
  }

  const minimapCtx = minimapCanvas.getContext('2d');
  const mapImg = new Image();
  let mapImgReady = false;
  mapImg.onload = () => {
    mapImgReady = true;
    renderTownOverview();
  };
  mapImg.src = mapImageSrc;

  minimapCanvas.style.cursor = 'pointer';
  minimapCanvas.title = '点击展开藤甲城手绘舆图 [M]';
  minimapCanvas.addEventListener('click', () => {
    if (openWorldModal) openWorldModal('town');
  });

  const tabBtns = document.querySelectorAll('.map-tab-btn');
  const townPane = document.getElementById('map-pane-town');
  const macroPane = document.getElementById('map-pane-macro');
  const townCanvas = document.getElementById('town-map-canvas');
  const townTooltip = document.getElementById('town-map-tooltip');
  const filterSelect = document.getElementById('map-layer-filter');
  const zoomInBtn = document.getElementById('map-zoom-in');
  const zoomOutBtn = document.getElementById('map-zoom-out');
  const zoomResetBtn = document.getElementById('map-zoom-reset');
  const macroWrap = document.getElementById('macro-scroll-wrap');
  const macroDetail = document.getElementById('macro-node-detail');

  let activeTab = 'town';
  let layerFilter = 'all';
  let zoom = 1.0;
  let panX = 0;
  let panY = 0;
  let dragging = false;
  let dragMoved = false;
  let dragStartX = 0;
  let dragStartY = 0;
  let hoverItem = null;

  function switchTab(tab) {
    activeTab = tab;
    tabBtns.forEach((b) => b.classList.toggle('active', b.dataset.mapTab === tab));
    if (townPane) townPane.classList.toggle('hidden', tab !== 'town');
    if (macroPane) macroPane.classList.toggle('hidden', tab !== 'macro');
    if (tab === 'town') renderTownOverview();
  }
  tabBtns.forEach((b) => b.addEventListener('click', () => switchTab(b.dataset.mapTab)));

  if (filterSelect) filterSelect.addEventListener('change', () => { layerFilter = filterSelect.value; renderTownOverview(); });
  if (zoomInBtn) zoomInBtn.addEventListener('click', () => { zoom = Math.min(2.6, zoom * 1.25); renderTownOverview(); });
  if (zoomOutBtn) zoomOutBtn.addEventListener('click', () => { zoom = Math.max(1.0, zoom / 1.25); clampPan(); renderTownOverview(); });
  if (zoomResetBtn) zoomResetBtn.addEventListener('click', () => { zoom = 1.0; panX = 0; panY = 0; renderTownOverview(); });

  function clampPan() {
    if (!townCanvas) return;
    const maxPanX = (townCanvas.width * (zoom - 1)) * 0.5;
    const maxPanY = (townCanvas.height * (zoom - 1)) * 0.5;
    panX = Math.max(-maxPanX, Math.min(maxPanX, panX));
    panY = Math.max(-maxPanY, Math.min(maxPanY, panY));
  }

  function uvToCanvasXY(u, v) {
    const w = townCanvas.width;
    const h = townCanvas.height;
    return {
      cx: (u - 0.5) * w * zoom + w * 0.5 + panX,
      cy: (v - 0.5) * h * zoom + h * 0.5 + panY,
    };
  }

  function canvasXYToUV(cx, cy) {
    const w = townCanvas.width;
    const h = townCanvas.height;
    return {
      u: (cx - panX - w * 0.5) / (w * zoom) + 0.5,
      v: (cy - panY - h * 0.5) / (h * zoom) + 0.5,
    };
  }

  function getVisibleLandmarks() {
    if (layerFilter === 'canon') return ACTIVE_LANDMARKS.filter((l) => l.layer === 'canon');
    if (layerFilter === 'game_design') return ACTIVE_LANDMARKS.filter((l) => l.layer === 'game_design');
    return ACTIVE_LANDMARKS;
  }

  function renderTownOverview() {
    if (!townCanvas) return;
    const ctx2 = townCanvas.getContext('2d');
    const w = townCanvas.width;
    const h = townCanvas.height;
    ctx2.clearRect(0, 0, w, h);
    ctx2.fillStyle = '#231e17';
    ctx2.fillRect(0, 0, w, h);

    if (mapImgReady) {
      const dw = w * zoom;
      const dh = h * zoom;
      const dx = (w - dw) * 0.5 + panX;
      const dy = (h - dh) * 0.5 + panY;
      ctx2.drawImage(mapImg, dx, dy, dw, dh);
    }

    ctx2.strokeStyle = 'rgba(218, 184, 118, 0.55)';
    ctx2.lineWidth = 2;
    ctx2.strokeRect(6, 6, w - 12, h - 12);

    const npcs = getNpcs ? getNpcs() : [];
    for (const npc of npcs) {
      const uv = worldToMapUV(npc.x, npc.z);
      const { cx, cy } = uvToCanvasXY(uv.u, uv.v);
      ctx2.fillStyle = npc.type === 'char_heiyuwei' ? '#6c7a89' : '#7ae8c8';
      ctx2.strokeStyle = '#141816';
      ctx2.lineWidth = 1.6;
      ctx2.beginPath();
      ctx2.arc(cx, cy, 4.5, 0, Math.PI * 2);
      ctx2.fill();
      ctx2.stroke();
    }

    const marks = getVisibleLandmarks();
    for (const lm of marks) {
      const uv = worldToMapUV(lm.x, lm.z);
      const { cx, cy } = uvToCanvasXY(uv.u, uv.v);
      const isCanon = lm.layer === 'canon';
      const isHover = hoverItem && hoverItem.kind === 'landmark' && hoverItem.data.id === lm.id;

      ctx2.save();
      ctx2.beginPath();
      ctx2.arc(cx, cy, isHover ? 15 : 12.5, 0, Math.PI * 2);
      ctx2.fillStyle = isCanon ? 'rgba(26, 22, 16, 0.88)' : 'rgba(28, 28, 26, 0.78)';
      ctx2.fill();
      ctx2.lineWidth = isHover ? 2.8 : 2.0;
      ctx2.strokeStyle = isCanon ? lm.color : 'rgba(205, 178, 130, 0.75)';
      if (!isCanon) ctx2.setLineDash([4, 3]);
      ctx2.stroke();
      ctx2.setLineDash([]);

      ctx2.fillStyle = isCanon ? '#fff2cc' : '#d8ccb4';
      ctx2.font = 'bold 12px "Noto Serif SC", serif';
      ctx2.textAlign = 'center';
      ctx2.textBaseline = 'middle';
      ctx2.fillText(lm.icon, cx, cy + 0.5);

      ctx2.font = '600 11px "Noto Serif SC", sans-serif';
      const tw = ctx2.measureText(lm.name).width;
      const pw = tw + 12;
      const ph = 18;
      const py = cy + 15;
      ctx2.fillStyle = isCanon ? 'rgba(20, 17, 13, 0.86)' : 'rgba(24, 24, 22, 0.76)';
      ctx2.strokeStyle = isCanon ? 'rgba(232, 196, 116, 0.75)' : 'rgba(180, 165, 135, 0.45)';
      ctx2.lineWidth = 1;
      ctx2.beginPath();
      ctx2.roundRect(cx - pw * 0.5, py, pw, ph, 4);
      ctx2.fill();
      ctx2.stroke();
      ctx2.fillStyle = isCanon ? '#f7e5b7' : '#d4cbb8';
      ctx2.fillText(lm.name, cx, py + ph * 0.5 + 0.5);
      ctx2.restore();
    }

    if (getPlayerState) {
      const p = getPlayerState();
      const uv = worldToMapUV(p.x, p.z);
      const { cx, cy } = uvToCanvasXY(uv.u, uv.v);
      const uvAhead = worldToMapUV(p.x + (p.dirX || 0) * 2.5, p.z + (p.dirZ || 1) * 2.5);
      const ahead = uvToCanvasXY(uvAhead.u, uvAhead.v);
      const ang = Math.atan2(ahead.cy - cy, ahead.cx - cx);

      ctx2.save();
      ctx2.translate(cx, cy);
      ctx2.beginPath();
      ctx2.arc(0, 0, 11, 0, Math.PI * 2);
      ctx2.fillStyle = 'rgba(255, 224, 128, 0.28)';
      ctx2.fill();
      ctx2.rotate(ang);
      ctx2.fillStyle = '#fff5cc';
      ctx2.strokeStyle = '#6b3e12';
      ctx2.lineWidth = 1.8;
      ctx2.beginPath();
      ctx2.moveTo(11, 0);
      ctx2.lineTo(-7, -6.5);
      ctx2.lineTo(-4, 0);
      ctx2.lineTo(-7, 6.5);
      ctx2.closePath();
      ctx2.fill();
      ctx2.stroke();
      ctx2.restore();
    }

    ctx2.save();
    ctx2.translate(38, 38);
    ctx2.fillStyle = 'rgba(20, 18, 14, 0.78)';
    ctx2.strokeStyle = 'rgba(218, 184, 118, 0.7)';
    ctx2.lineWidth = 1.5;
    ctx2.beginPath();
    ctx2.arc(0, 0, 22, 0, Math.PI * 2);
    ctx2.fill();
    ctx2.stroke();
    const n0 = worldToMapUV(-16, 13.5);
    const n1 = worldToMapUV(-16, 3.5);
    const northAng = Math.atan2(n1.v - n0.v, n1.u - n0.u);
    ctx2.rotate(northAng);
    ctx2.fillStyle = '#e8684a';
    ctx2.beginPath();
    ctx2.moveTo(15, 0);
    ctx2.lineTo(-5, -5);
    ctx2.lineTo(-2, 0);
    ctx2.lineTo(-5, 5);
    ctx2.closePath();
    ctx2.fill();
    ctx2.restore();
    ctx2.fillStyle = '#f5dfb0';
    ctx2.font = 'bold 10px "Noto Serif SC", serif';
    ctx2.textAlign = 'center';
    ctx2.fillText('北', 26, 20);
  }

  function findHit(canvasX, canvasY) {
    for (const lm of getVisibleLandmarks()) {
      const uv = worldToMapUV(lm.x, lm.z);
      const { cx, cy } = uvToCanvasXY(uv.u, uv.v);
      if (Math.hypot(canvasX - cx, canvasY - cy) < 20) return { kind: 'landmark', data: lm, cx, cy };
    }
    const npcs = getNpcs ? getNpcs() : [];
    for (const npc of npcs) {
      const uv = worldToMapUV(npc.x, npc.z);
      const { cx, cy } = uvToCanvasXY(uv.u, uv.v);
      if (Math.hypot(canvasX - cx, canvasY - cy) < 12) return { kind: 'npc', data: npc, cx, cy };
    }
    return null;
  }

  if (townCanvas) {
    const getCanvasPos = (ev) => {
      const rect = townCanvas.getBoundingClientRect();
      return {
        x: ((ev.clientX - rect.left) / rect.width) * townCanvas.width,
        y: ((ev.clientY - rect.top) / rect.height) * townCanvas.height,
      };
    };

    townCanvas.addEventListener('wheel', (ev) => {
      ev.preventDefault();
      zoom = Math.max(1.0, Math.min(2.6, zoom * (ev.deltaY < 0 ? 1.15 : 0.87)));
      clampPan();
      renderTownOverview();
    }, { passive: false });

    townCanvas.addEventListener('pointerdown', (ev) => {
      dragging = true;
      dragMoved = false;
      dragStartX = ev.clientX;
      dragStartY = ev.clientY;
    });
    window.addEventListener('pointermove', (ev) => {
      if (dragging) {
        const dx = ev.clientX - dragStartX;
        const dy = ev.clientY - dragStartY;
        if (Math.hypot(dx, dy) > 4) dragMoved = true;
        panX += dx; panY += dy;
        dragStartX = ev.clientX; dragStartY = ev.clientY;
        clampPan();
        renderTownOverview();
        return;
      }
      if (activeTab !== 'town' || !townCanvas.offsetParent) return;
      const pos = getCanvasPos(ev);
      if (pos.x < 0 || pos.y < 0 || pos.x > townCanvas.width || pos.y > townCanvas.height) {
        hoverItem = null;
        if (townTooltip) townTooltip.classList.add('hidden');
        return;
      }
      const hit = findHit(pos.x, pos.y);
      hoverItem = hit;
      townCanvas.style.cursor = hit ? 'pointer' : (zoom > 1.02 ? 'grab' : 'crosshair');
      if (townTooltip) {
        if (hit && hit.kind === 'landmark') {
          const lm = hit.data;
          const badge = lm.layer === 'canon' ? '<span class="tt-badge canon">原著已核实</span>' : '<span class="tt-badge design">game_design</span>';
          townTooltip.innerHTML = `<strong>${lm.name}</strong> ${badge}<div class="tt-desc">${lm.desc}</div><div class="tt-hint">点击即可快速传送至此</div>`;
          townTooltip.classList.remove('hidden');
        } else if (hit && hit.kind === 'npc') {
          townTooltip.innerHTML = `<strong>${hit.data.name}</strong> <span class="tt-badge npc">人物</span><div class="tt-hint">点击传送到附近</div>`;
          townTooltip.classList.remove('hidden');
        } else {
          townTooltip.classList.add('hidden');
        }
      }
      renderTownOverview();
    });

    window.addEventListener('pointerup', (ev) => {
      if (!dragging) return;
      dragging = false;
      if (dragMoved) return;
      const pos = getCanvasPos(ev);
      if (pos.x < 0 || pos.y < 0 || pos.x > townCanvas.width || pos.y > townCanvas.height) return;
      const hit = findHit(pos.x, pos.y);
      if (hit) {
        const tx = hit.data.x;
        const tz = hit.data.z + (hit.kind === 'landmark' && hit.data.id === 'stele' ? 2.8 : 2.2);
        teleportPlayer(tx, tz);
        closeModals();
        if (showToast) showToast(`已传送至【${hit.data.name}】`);
      } else {
        const uv = canvasXYToUV(pos.x, pos.y);
        const world = mapUVToWorld(uv.u, uv.v);
        const tx = Math.max(-34, Math.min(52, world.x));
        const tz = Math.max(-36, Math.min(36, world.z));
        teleportPlayer(tx, tz);
        closeModals();
        if (showToast) showToast(`已传送至 (${tx.toFixed(0)}, ${tz.toFixed(0)})`);
      }
    });
  }

  fetch('./assets/world_macro_v82.json')
    .then((r) => r.json())
    .then((data) => {
      if (!macroWrap) return;
      const stages = data.stages || [];
      let activeStageIdx = 0;

      function renderMacro() {
        const stage = stages[activeStageIdx] || stages[0];
        const crumbsHtml = stages.map((st, idx) => {
          const isCur = idx === activeStageIdx;
          const verCls = st.verified ? 'ver' : 'unver';
          return `<button type="button" class="macro-crumb ${isCur ? 'active' : ''} ${verCls}" data-stage-idx="${idx}">
            <span class="crumb-step">第${idx + 1}重</span>
            <span class="crumb-title">${st.title}</span>
            <span class="crumb-tag">${st.verified ? '原著已核实' : '大纲待核实'}</span>
          </button>${idx < stages.length - 1 ? '<span class="crumb-arrow">⟶</span>' : ''}`;
        }).join('');

        const nodesHtml = (stage.nodes || []).map((nd) => {
          const isCorr = nd.status === 'corrected';
          const cls = nd.playable ? 'playable' : (isCorr ? 'corrected' : (nd.verified ? 'verified' : 'unverified'));
          const tag = nd.playable ? '当前探索' : (isCorr ? ('原著纠偏 · ' + (nd.refs || '')) : (nd.verified ? (nd.refs || '已核实') : '待核实 / 非 canon'));
          return `<button type="button" class="ink-node ${cls}" data-node-id="${nd.id}">
            <span class="ink-node-head"><em>${nd.level || '界'}</em><span class="ink-tag">${tag}</span></span>
            <span class="ink-node-name">${nd.name}</span>
          </button>`;
        }).join('');

        macroWrap.innerHTML = `
          <div class="macro-breadcrumbs">${crumbsHtml}</div>
          <div class="macro-stage-canvas">
            <div class="macro-stage-head">
              <h3>${stage.title}</h3>
              <p>${stage.subtitle}</p>
              <div class="macro-legend">原著世界观核查（V8.3）：<span class="leg-ver">● 29 项原著核实</span> · <span class="leg-corr">● 2 项原著纠偏（邹天宗/苍龙殿）</span> · <span class="leg-unver">◌ 8 项待核实</span></div>
            </div>
            <div class="ink-node-flow">${nodesHtml}</div>
          </div>
        `;

        macroWrap.querySelectorAll('.macro-crumb').forEach((btn) => {
          btn.addEventListener('click', () => {
            activeStageIdx = Number(btn.dataset.stageIdx);
            renderMacro();
          });
        });

        macroWrap.querySelectorAll('.ink-node').forEach((btn) => {
          btn.addEventListener('click', () => {
            const nd = (stage.nodes || []).find((x) => x.id === btn.dataset.nodeId);
            if (!nd || !macroDetail) return;
            macroWrap.querySelectorAll('.ink-node').forEach((b) => b.classList.remove('selected'));
            btn.classList.add('selected');
            const badge = nd.playable
              ? '<span class="tt-badge canon">当前可探索场景</span>'
              : (nd.status === 'corrected'
                ? '<span class="tt-badge corr">原著纠偏</span>'
                : (nd.verified ? '<span class="tt-badge canon">原著已核实</span>' : '<span class="tt-badge unver">待核实 · 非 canon</span>'));
            macroDetail.innerHTML = `
              <div class="md-head"><strong>${nd.name}</strong> ${badge} <span class="md-ref">${nd.refs || ''}</span></div>
              <div class="md-body">${nd.summary || '该界域尚未解锁探索，仅作宏大世界观层级展示。'}</div>
              ${nd.playable ? `<button type="button" class="md-jump-btn" id="macro-back-town">${(nd.sceneId && nd.sceneId !== sceneId) ? ('前往【' + nd.name + '】实景探索') : '切换至当前场景手绘舆图'}</button>` : ''}
            `;
            const backBtn = document.getElementById('macro-back-town');
            if (backBtn) backBtn.addEventListener('click', () => {
              if (nd.sceneId && nd.sceneId !== sceneId && onTravelScene) {
                onTravelScene(nd.sceneId);
              } else {
                switchTab('town');
              }
            });
          });
        });
      }

      renderMacro();
    })
    .catch(() => {});

  function drawMinimap() {
    const w = minimapCanvas.width;
    const h = minimapCanvas.height;
    const cx = w * 0.5;
    const cy = h * 0.5;
    const rad = w * 0.48;

    minimapCtx.clearRect(0, 0, w, h);
    minimapCtx.save();
    minimapCtx.beginPath();
    minimapCtx.arc(cx, cy, rad, 0, Math.PI * 2);
    minimapCtx.clip();

    minimapCtx.fillStyle = '#1b1812';
    minimapCtx.fillRect(0, 0, w, h);

    const p = getPlayerState ? getPlayerState() : { x: -16, z: 13.5, dirX: 0, dirZ: 1 };
    const pUV = worldToMapUV(p.x, p.z);

    const miniZoom = 2.95;
    const drawW = w * miniZoom;
    const drawH = (w / MAP_CALIB.aspect) * miniZoom;
    const imgX = cx - pUV.u * drawW;
    const imgY = cy - pUV.v * drawH;
    if (mapImgReady) {
      minimapCtx.drawImage(mapImg, imgX, imgY, drawW, drawH);
    }

    const vg = minimapCtx.createRadialGradient(cx, cy, rad * 0.58, cx, cy, rad);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(14,12,8,0.52)');
    minimapCtx.fillStyle = vg;
    minimapCtx.fillRect(0, 0, w, h);

    for (const lm of ACTIVE_LANDMARKS) {
      const uv = worldToMapUV(lm.x, lm.z);
      const mx = imgX + uv.u * drawW;
      const my = imgY + uv.v * drawH;
      if (Math.hypot(mx - cx, my - cy) < rad - 7) {
        minimapCtx.fillStyle = lm.color;
        minimapCtx.strokeStyle = '#14120e';
        minimapCtx.lineWidth = 1.4;
        minimapCtx.beginPath();
        minimapCtx.arc(mx, my, lm.layer === 'canon' ? 4.2 : 3.2, 0, Math.PI * 2);
        minimapCtx.fill();
        minimapCtx.stroke();
      }
    }

    const npcs = getNpcs ? getNpcs() : [];
    for (const npc of npcs) {
      const uv = worldToMapUV(npc.x, npc.z);
      const mx = imgX + uv.u * drawW;
      const my = imgY + uv.v * drawH;
      if (Math.hypot(mx - cx, my - cy) < rad - 6) {
        minimapCtx.fillStyle = '#7ef2d4';
        minimapCtx.beginPath();
        minimapCtx.arc(mx, my, 2.3, 0, Math.PI * 2);
        minimapCtx.fill();
      }
    }

    const pAhead = worldToMapUV(p.x + (p.dirX || 0) * 2.5, p.z + (p.dirZ || 1) * 2.5);
    const pAng = Math.atan2((pAhead.v - pUV.v) * drawH, (pAhead.u - pUV.u) * drawW);
    minimapCtx.save();
    minimapCtx.translate(cx, cy);
    minimapCtx.rotate(pAng);
    minimapCtx.fillStyle = '#fff5cc';
    minimapCtx.strokeStyle = '#5e340e';
    minimapCtx.lineWidth = 1.5;
    minimapCtx.beginPath();
    minimapCtx.moveTo(7.5, 0);
    minimapCtx.lineTo(-5, -4.5);
    minimapCtx.lineTo(-3, 0);
    minimapCtx.lineTo(-5, 4.5);
    minimapCtx.closePath();
    minimapCtx.fill();
    minimapCtx.stroke();
    minimapCtx.restore();

    const n0 = worldToMapUV(-16, 13.5);
    const n1 = worldToMapUV(-16, 3.5);
    const nAng = Math.atan2(n1.v - n0.v, n1.u - n0.u);
    const nx = cx + Math.cos(nAng) * (rad - 11);
    const ny = cy + Math.sin(nAng) * (rad - 11);
    minimapCtx.fillStyle = 'rgba(20, 16, 12, 0.85)';
    minimapCtx.beginPath();
    minimapCtx.arc(nx, ny, 8, 0, Math.PI * 2);
    minimapCtx.fill();
    minimapCtx.fillStyle = '#f27858';
    minimapCtx.font = 'bold 9px serif';
    minimapCtx.textAlign = 'center';
    minimapCtx.textBaseline = 'middle';
    minimapCtx.fillText('北', nx, ny + 0.5);

    minimapCtx.restore();

    minimapCtx.strokeStyle = 'rgba(222, 190, 124, 0.78)';
    minimapCtx.lineWidth = 2;
    minimapCtx.beginPath();
    minimapCtx.arc(cx, cy, rad - 1, 0, Math.PI * 2);
    minimapCtx.stroke();
  }

  return { drawMinimap, renderTownOverview, switchTab };
}
