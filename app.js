// Director - 木偶人姿势控制台
// 使用全局 THREE 对象，兼容 file:// 协议直接打开

var state = {
  mode: 'fk',
  transform: 'rotate',
  cameraMode: 'orbit',
  selectedBone: null,
  focal: 50,
  dof: 0,
  exposure: 1.0,
  camHeight: 1.5,
  aspect: '16:9',
  showFrame: false,
  showGrid: false,
  bgMode: 'dark',
  lightIntensity: 150,
  keyframes: [],
  currentFrame: 0,
  totalFrames: 120,
  playing: false,
  playTimer: null,
  fps: 24,
  keys: {},
  isDragging: false,
  dragStartX: 0,
  dragStartY: 0
};

var BONE_DEFS = [
  { id: 'hips',        label: '髋部',    parent: null,           pos: [0, 1.0, 0],     indent: 0 },
  { id: 'spine',       label: '脊柱',    parent: 'hips',         pos: [0, 0.15, 0],    indent: 1 },
  { id: 'chest',       label: '胸部',    parent: 'spine',        pos: [0, 0.2, 0],     indent: 2 },
  { id: 'neck',        label: '颈部',    parent: 'chest',        pos: [0, 0.22, 0],    indent: 3 },
  { id: 'head',        label: '头部',    parent: 'neck',         pos: [0, 0.12, 0],    indent: 4 },
  { id: 'l_shoulder',  label: '左肩',    parent: 'chest',        pos: [0.18, 0.18, 0], indent: 3 },
  { id: 'l_arm',       label: '左上臂',  parent: 'l_shoulder',   pos: [0.22, 0, 0],    indent: 4 },
  { id: 'l_forearm',   label: '左前臂',  parent: 'l_arm',        pos: [0.22, 0, 0],    indent: 5 },
  { id: 'l_hand',      label: '左手',    parent: 'l_forearm',    pos: [0.18, 0, 0],    indent: 6 },
  { id: 'r_shoulder',  label: '右肩',    parent: 'chest',        pos: [-0.18, 0.18, 0],indent: 3 },
  { id: 'r_arm',       label: '右上臂',  parent: 'r_shoulder',   pos: [-0.22, 0, 0],   indent: 4 },
  { id: 'r_forearm',   label: '右前臂',  parent: 'r_arm',        pos: [-0.22, 0, 0],   indent: 5 },
  { id: 'r_hand',      label: '右手',    parent: 'r_forearm',    pos: [-0.18, 0, 0],   indent: 6 },
  { id: 'l_thigh',     label: '左大腿',  parent: 'hips',         pos: [0.12, -0.1, 0], indent: 1 },
  { id: 'l_shin',      label: '左小腿',  parent: 'l_thigh',      pos: [0, -0.42, 0],   indent: 2 },
  { id: 'l_foot',      label: '左脚',    parent: 'l_shin',       pos: [0, -0.38, 0],   indent: 3 },
  { id: 'r_thigh',     label: '右大腿',  parent: 'hips',         pos: [-0.12, -0.1, 0],indent: 1 },
  { id: 'r_shin',      label: '右小腿',  parent: 'r_thigh',      pos: [0, -0.42, 0],   indent: 2 },
  { id: 'r_foot',      label: '右脚',    parent: 'r_shin',       pos: [0, -0.38, 0],   indent: 3 }
];

var POSES = {
  tpose: {
    l_arm:[0,0,-1.57], r_arm:[0,0,1.57],
    l_forearm:[0,0,0], r_forearm:[0,0,0],
    l_thigh:[0,0,0], r_thigh:[0,0,0],
    l_shin:[0,0,0], r_shin:[0,0,0]
  },
  apose: {
    l_arm:[0,0,-0.7], r_arm:[0,0,0.7],
    l_forearm:[0,0,0], r_forearm:[0,0,0],
    l_thigh:[0,0,0.15], r_thigh:[0,0,-0.15],
    l_shin:[0,0,0], r_shin:[0,0,0]
  },
  stand: {
    l_arm:[0,0,-0.3], r_arm:[0,0,0.3],
    l_forearm:[0,0,0.2], r_forearm:[0,0,-0.2],
    l_thigh:[0,0,0], r_thigh:[0,0,0],
    l_shin:[0,0,0], r_shin:[0,0,0]
  },
  sit: {
    hips:[0.3,0,0],
    l_thigh:[1.4,0,0.1], r_thigh:[1.4,0,-0.1],
    l_shin:[-1.4,0,0], r_shin:[-1.4,0,0],
    l_arm:[0,0,-0.4], r_arm:[0,0,0.4],
    l_forearm:[0.5,0,0], r_forearm:[0.5,0,0]
  },
  run: {
    hips:[0.1,0,0],
    l_thigh:[-0.8,0,0], r_thigh:[0.9,0,0],
    l_shin:[0.5,0,0], r_shin:[1.2,0,0],
    l_arm:[0.6,0,-0.2], r_arm:[-0.6,0,0.2],
    l_forearm:[-0.5,0,0], r_forearm:[0.5,0,0]
  },
  fight: {
    hips:[0,0.1,0],
    l_thigh:[0.2,0,0.3], r_thigh:[0.2,0,-0.3],
    l_shin:[-0.3,0,0], r_shin:[-0.3,0,0],
    l_arm:[0.3,0,-1.2], r_arm:[-0.5,0,1.0],
    l_forearm:[-0.8,0,0], r_forearm:[0.8,0,0]
  },
  point: {
    r_arm:[-0.3,0,0.5], r_forearm:[-0.2,0,0],
    l_arm:[0,0,-0.3], l_forearm:[0.4,0,0],
    head:[-0.1,0.2,0]
  },
  think: {
    r_arm:[0.5,0,0.6], r_forearm:[-1.0,0,0],
    head:[0.15,-0.3,0],
    l_arm:[0,0,-0.2], l_forearm:[0.2,0,0]
  }
};

var renderer, scene, camera, controls;
var bones = {};
var boneMeshes = {};
var raycaster, mouse, clock;
var minimapRenderer, minimapCamera;
var dirLight, ambientLight;

// ─── 加载进度 ────────────────────────────────────────────────
function setLoadingProgress(pct, text) {
  var fill = document.getElementById('loading-fill');
  var txt = document.getElementById('loading-text');
  if (fill) fill.style.width = pct + '%';
  if (txt && text) txt.textContent = text;
}

function hideLoading() {
  var el = document.getElementById('loading');
  if (!el) return;
  el.style.opacity = '0';
  el.style.transition = 'opacity 0.5s';
  setTimeout(function() { el.style.display = 'none'; }, 500);
}

// ─── 初始化 ──────────────────────────────────────────────────
function init() {
  setLoadingProgress(20, '初始化渲染器...');

  var canvas = document.getElementById('canvas');
  var container = document.getElementById('viewport-container');
  var w = container.clientWidth, h = container.clientHeight;

  renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(w, h);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;

  setLoadingProgress(35, '创建场景...');

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0a0a18);
  scene.fog = new THREE.Fog(0x0a0a18, 15, 40);

  camera = new THREE.PerspectiveCamera(50, w / h, 0.01, 100);
  camera.position.set(0, 1.6, 4.5);
  camera.lookAt(0, 1.0, 0);

  ambientLight = new THREE.AmbientLight(0x404060, 0.6);
  scene.add(ambientLight);

  dirLight = new THREE.DirectionalLight(0xffffff, 1.5);
  dirLight.position.set(3, 6, 4);
  dirLight.castShadow = true;
  dirLight.shadow.mapSize.width = 1024;
  dirLight.shadow.mapSize.height = 1024;
  dirLight.shadow.camera.near = 0.1;
  dirLight.shadow.camera.far = 30;
  dirLight.shadow.camera.left = -5;
  dirLight.shadow.camera.right = 5;
  dirLight.shadow.camera.top = 5;
  dirLight.shadow.camera.bottom = -5;
  scene.add(dirLight);

  var fillLight = new THREE.PointLight(0x4060ff, 0.5, 10);
  fillLight.position.set(-3, 2, -2);
  scene.add(fillLight);

  var groundGeo = new THREE.PlaneGeometry(20, 20);
  var groundMat = new THREE.MeshLambertMaterial({ color: 0x0d0d20 });
  var ground = new THREE.Mesh(groundGeo, groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  var grid = new THREE.GridHelper(20, 40, 0x1a1a3a, 0x0f0f28);
  scene.add(grid);

  setLoadingProgress(55, '构建木偶人...');

  controls = new THREE.OrbitControls(camera, renderer.domElement);
  controls.target.set(0, 1.0, 0);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minDistance = 0.5;
  controls.maxDistance = 20;
  controls.update();

  raycaster = new THREE.Raycaster();
  mouse = new THREE.Vector2();
  clock = new THREE.Clock();

  buildPuppet();
  buildBoneTree();
  buildAnimalPuppet();

  setLoadingProgress(80, '初始化小地图...');
  initMinimap();

  setLoadingProgress(100, '完成！');
  bindEvents();

  setTimeout(function() {
    hideLoading();
    animate();
  }, 400);
}

// ─── 构建木偶人 ──────────────────────────────────────────────
function buildPuppet() {
  var matNormal = new THREE.MeshPhongMaterial({ color: 0x3a5a8a, shininess: 60 });
  var matJoint  = new THREE.MeshPhongMaterial({ color: 0xe94560, shininess: 80 });
  var matHead   = new THREE.MeshPhongMaterial({ color: 0xd4a574, shininess: 40 });

  // 关节球尺寸映射
  var jointSize = {
    hips: 0.09, spine: 0.07, chest: 0.08, neck: 0.05, head: 0.13,
    l_shoulder: 0.055, l_arm: 0.05, l_forearm: 0.045, l_hand: 0.04,
    r_shoulder: 0.055, r_arm: 0.05, r_forearm: 0.045, r_hand: 0.04,
    l_thigh: 0.065, l_shin: 0.055, l_foot: 0.04,
    r_thigh: 0.065, r_shin: 0.055, r_foot: 0.04
  };

  // 肢体段长度（从父关节到子关节的连接体）
  var limbDefs = [
    { from: 'hips',       to: 'spine',      r: 0.045 },
    { from: 'spine',      to: 'chest',      r: 0.045 },
    { from: 'chest',      to: 'neck',       r: 0.035 },
    { from: 'neck',       to: 'head',       r: 0.03  },
    { from: 'chest',      to: 'l_shoulder', r: 0.03  },
    { from: 'l_shoulder', to: 'l_arm',      r: 0.03  },
    { from: 'l_arm',      to: 'l_forearm',  r: 0.028 },
    { from: 'l_forearm',  to: 'l_hand',     r: 0.024 },
    { from: 'chest',      to: 'r_shoulder', r: 0.03  },
    { from: 'r_shoulder', to: 'r_arm',      r: 0.03  },
    { from: 'r_arm',      to: 'r_forearm',  r: 0.028 },
    { from: 'r_forearm',  to: 'r_hand',     r: 0.024 },
    { from: 'hips',       to: 'l_thigh',    r: 0.05  },
    { from: 'l_thigh',    to: 'l_shin',     r: 0.045 },
    { from: 'l_shin',     to: 'l_foot',     r: 0.035 },
    { from: 'hips',       to: 'r_thigh',    r: 0.05  },
    { from: 'r_thigh',    to: 'r_shin',     r: 0.045 },
    { from: 'r_shin',     to: 'r_foot',     r: 0.035 }
  ];

  // 先建立所有骨骼 Group
  BONE_DEFS.forEach(function(def) {
    var group = new THREE.Group();
    group.userData.boneId = def.id;
    bones[def.id] = group;
  });

  // 设置父子关系和本地位置
  BONE_DEFS.forEach(function(def) {
    var group = bones[def.id];
    group.position.set(def.pos[0], def.pos[1], def.pos[2]);
    if (def.parent) {
      bones[def.parent].add(group);
    } else {
      scene.add(group);
    }
  });

  // 添加关节球体
  BONE_DEFS.forEach(function(def) {
    var r = jointSize[def.id] || 0.05;
    var geo = new THREE.SphereGeometry(r, 10, 8);
    var mat = (def.id === 'head') ? matHead : matJoint;
    var mesh = new THREE.Mesh(geo, mat.clone());
    mesh.castShadow = true;
    mesh.userData.boneId = def.id;
    bones[def.id].add(mesh);
    boneMeshes[def.id] = mesh;
  });

  // 添加头部五官（简单几何体）
  var eyeGeo = new THREE.SphereGeometry(0.018, 6, 6);
  var eyeMat = new THREE.MeshPhongMaterial({ color: 0x111111 });
  var eyeL = new THREE.Mesh(eyeGeo, eyeMat);
  eyeL.position.set(0.04, 0.03, 0.11);
  bones['head'].add(eyeL);
  var eyeR = new THREE.Mesh(eyeGeo, eyeMat);
  eyeR.position.set(-0.04, 0.03, 0.11);
  bones['head'].add(eyeR);

  // 添加肢体连接段（胶囊形用 CylinderGeometry 近似）
  var limbMat = new THREE.MeshPhongMaterial({ color: 0x2a4a7a, shininess: 30 });
  limbDefs.forEach(function(ld) {
    var fromBone = bones[ld.from];
    var toBone   = bones[ld.to];
    // 子骨骼的本地偏移就是连接段方向
    var toPos = new THREE.Vector3(
      BONE_DEFS.find(function(d){ return d.id === ld.to; }).pos[0],
      BONE_DEFS.find(function(d){ return d.id === ld.to; }).pos[1],
      BONE_DEFS.find(function(d){ return d.id === ld.to; }).pos[2]
    );
    var len = toPos.length();
    if (len < 0.01) return;
    var geo = new THREE.CylinderGeometry(ld.r, ld.r * 0.85, len, 8);
    var mesh = new THREE.Mesh(geo, limbMat.clone());
    mesh.castShadow = true;
    // 将圆柱放在父骨骼坐标系内，指向子骨骼
    var dir = toPos.clone().normalize();
    var up = new THREE.Vector3(0, 1, 0);
    var quat = new THREE.Quaternion().setFromUnitVectors(up, dir);
    mesh.quaternion.copy(quat);
    mesh.position.copy(toPos.clone().multiplyScalar(0.5));
    fromBone.add(mesh);
  });

  // 应用默认站立姿势
  applyPoseData(POSES.stand);
}

// ─── 骨骼树 UI ───────────────────────────────────────────────
function buildBoneTree() {
  var ul = document.getElementById('bone-tree');
  ul.innerHTML = '';
  BONE_DEFS.forEach(function(def) {
    var li = document.createElement('li');
    li.className = 'bone-item';
    li.id = 'bi-' + def.id;
    li.style.paddingLeft = (8 + def.indent * 14) + 'px';
    li.innerHTML = '<span class="bone-dot"></span>' + def.label;
    li.addEventListener('click', function() { selectBone(def.id); });
    ul.appendChild(li);
  });
}

// ─── 选择骨骼 ────────────────────────────────────────────────
function selectBone(id) {
  // 取消旧选中
  if (state.selectedBone) {
    var oldLi = document.getElementById('bi-' + state.selectedBone);
    if (oldLi) oldLi.classList.remove('selected');
    var oldMesh = boneMeshes[state.selectedBone];
    if (oldMesh) oldMesh.material.emissive.setHex(0x000000);
  }

  state.selectedBone = id;

  var li = document.getElementById('bi-' + id);
  if (li) li.classList.add('selected');

  var mesh = boneMeshes[id];
  if (mesh) mesh.material.emissive.setHex(0x441122);

  // 显示控制面板
  document.getElementById('no-sel').style.display = 'none';
  document.getElementById('joint-ctrl').style.display = 'block';
  var def = BONE_DEFS.find(function(d){ return d.id === id; });
  document.getElementById('joint-name-label').textContent = def ? def.label : id;

  syncSliders();
}

function syncSliders() {
  if (!state.selectedBone) return;
  var bone = bones[state.selectedBone];
  if (!bone) return;
  var rx = THREE.MathUtils.radToDeg(bone.rotation.x);
  var ry = THREE.MathUtils.radToDeg(bone.rotation.y);
  var rz = THREE.MathUtils.radToDeg(bone.rotation.z);
  document.getElementById('rx').value = rx;
  document.getElementById('ry').value = ry;
  document.getElementById('rz').value = rz;
  document.getElementById('rx-v').textContent = Math.round(rx) + '\u00b0';
  document.getElementById('ry-v').textContent = Math.round(ry) + '\u00b0';
  document.getElementById('rz-v').textContent = Math.round(rz) + '\u00b0';
}

// ─── 姿势应用 ────────────────────────────────────────────────
function applyPoseData(poseData) {
  // 先重置所有骨骼旋转
  BONE_DEFS.forEach(function(def) {
    bones[def.id].rotation.set(0, 0, 0);
  });
  // 应用姿势数据
  Object.keys(poseData).forEach(function(id) {
    if (bones[id]) {
      var r = poseData[id];
      bones[id].rotation.set(r[0], r[1], r[2]);
    }
  });
  syncSliders();
}

function getCurrentPose() {
  var pose = {};
  BONE_DEFS.forEach(function(def) {
    var b = bones[def.id];
    pose[def.id] = [b.rotation.x, b.rotation.y, b.rotation.z];
  });
  return pose;
}

// ─── 射线拾取骨骼 ────────────────────────────────────────────
function pickBone(event) {
  var container = document.getElementById('viewport-container');
  var rect = container.getBoundingClientRect();
  mouse.x =  ((event.clientX - rect.left) / rect.width)  * 2 - 1;
  mouse.y = -((event.clientY - rect.top)  / rect.height) * 2 + 1;

  raycaster.setFromCamera(mouse, camera);
  var meshList = currentCharacter === 'animal'
    ? Object.values(animalBoneMeshes)
    : Object.values(boneMeshes);
  var hits = raycaster.intersectObjects(meshList, false);
  if (hits.length > 0) {
    var id = hits[0].object.userData.boneId;
    if (id) {
      if (currentCharacter === 'animal') {
        // 选中动物骨骼
        state.selectedBone = id;
        document.querySelectorAll('.bone-item').forEach(function(el) {
          el.classList.toggle('selected', el.dataset.boneId === id);
        });
        syncAnimalSliders();
      } else {
        selectBone(id);
      }
    }
    return true;
  }
  return false;
}

// ─── 小地图 ──────────────────────────────────────────────────
function initMinimap() {
  var mc = document.getElementById('minimap-canvas');
  minimapRenderer = new THREE.WebGLRenderer({ canvas: mc, antialias: false });
  minimapRenderer.setSize(110, 82);
  minimapRenderer.setPixelRatio(1);

  minimapCamera = new THREE.OrthographicCamera(-2.5, 2.5, 1.9, -1.9, 0.1, 20);
  minimapCamera.position.set(0, 10, 0);
  minimapCamera.lookAt(0, 0, 0);
}

// ─── 事件绑定 ────────────────────────────────────────────────
function bindEvents() {
  var canvas = document.getElementById('canvas');
  var container = document.getElementById('viewport-container');

  // 鼠标点击拾取骨骼
  canvas.addEventListener('click', function(e) {
    if (state.isDragging) return;
    pickBone(e);
  });

  // 拖拽旋转选中骨骼
  canvas.addEventListener('mousedown', function(e) {
    if (e.button === 0 && state.selectedBone) {
      state.isDragging = false;
      state.dragStartX = e.clientX;
      state.dragStartY = e.clientY;
    }
  });

  canvas.addEventListener('mousemove', function(e) {
    if (e.buttons === 1 && state.selectedBone && state.mode === 'fk') {
      var dx = e.clientX - state.dragStartX;
      var dy = e.clientY - state.dragStartY;
      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
        state.isDragging = true;
        if (currentCharacter === 'animal') {
          var ab = animalBones[state.selectedBone];
          if (ab) {
            ab.rotation.y += dx * 0.01;
            ab.rotation.x += dy * 0.01;
            state.dragStartX = e.clientX;
            state.dragStartY = e.clientY;
            syncAnimalSliders();
          }
        } else {
          var bone = bones[state.selectedBone];
          if (bone) {
            bone.rotation.y += dx * 0.01;
            bone.rotation.x += dy * 0.01;
            state.dragStartX = e.clientX;
            state.dragStartY = e.clientY;
            syncSliders();
          }
        }
      }
    }
  });

  canvas.addEventListener('mouseup', function() {
    setTimeout(function() { state.isDragging = false; }, 10);
  });

  // 键盘 FPS 控制
  window.addEventListener('keydown', function(e) { state.keys[e.code] = true; });
  window.addEventListener('keyup',   function(e) { state.keys[e.code] = false; });

  // 时间轴游标拖拽
  var tlTrack = document.getElementById('timeline-track');
  var tlCursor = document.getElementById('timeline-cursor');
  var tlDragging = false;
  function tlSeek(clientX) {
    var rect = tlTrack.getBoundingClientRect();
    var pct = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    state.currentFrame = Math.round(pct * state.totalFrames);
    updateTimelineCursor();
    if (state.keyframes.length > 0) interpolatePose(state.currentFrame);
  }
  tlCursor.style.pointerEvents = 'auto';
  tlCursor.style.cursor = 'ew-resize';
  tlCursor.style.width = '8px';
  tlCursor.style.marginLeft = '-4px';
  tlCursor.addEventListener('mousedown', function(e) {
    e.stopPropagation();
    tlDragging = true;
    document.addEventListener('mousemove', tlOnMove);
    document.addEventListener('mouseup', tlOnUp);
  });
  function tlOnMove(e) { if (tlDragging) tlSeek(e.clientX); }
  function tlOnUp() {
    tlDragging = false;
    document.removeEventListener('mousemove', tlOnMove);
    document.removeEventListener('mouseup', tlOnUp);
  }

  // 窗口缩放
  window.addEventListener('resize', onResize);
}

function onResize() {
  var container = document.getElementById('viewport-container');
  var w = container.clientWidth, h = container.clientHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  updateFrameOverlay();
  updateGridOverlay();
}

// ─── FPS 摄像机移动 ──────────────────────────────────────────
function updateFPSCamera(delta) {
  if (state.cameraMode !== 'fps') return;
  var speed = 2.5 * delta;
  var dir = new THREE.Vector3();
  camera.getWorldDirection(dir);
  var right = new THREE.Vector3().crossVectors(dir, camera.up).normalize();

  if (state.keys['KeyW'] || state.keys['ArrowUp'])    camera.position.addScaledVector(dir, speed);
  if (state.keys['KeyS'] || state.keys['ArrowDown'])  camera.position.addScaledVector(dir, -speed);
  if (state.keys['KeyA'] || state.keys['ArrowLeft'])  camera.position.addScaledVector(right, -speed);
  if (state.keys['KeyD'] || state.keys['ArrowRight']) camera.position.addScaledVector(right, speed);
  if (state.keys['KeyQ']) camera.position.y -= speed;
  if (state.keys['KeyE']) camera.position.y += speed;
}

// ─── 摄像机信息 HUD ──────────────────────────────────────────
function updateCameraInfo() {
  var modeNames = { orbit: '轨道', dolly: '推拉', pan: '摇移', fps: 'FPS' };
  document.getElementById('info-focal').textContent = '焦距: ' + state.focal + 'mm';
  document.getElementById('info-aperture').textContent = '光圈: f/2.8';
  document.getElementById('info-mode').textContent = '模式: ' + (modeNames[state.cameraMode] || state.cameraMode);
}

// ─── 取景框叠加层 ────────────────────────────────────────────
function updateFrameOverlay() {
  var el = document.getElementById('frame-overlay');
  if (!state.showFrame) { el.style.display = 'none'; return; }
  el.style.display = 'block';
  var container = document.getElementById('viewport-container');
  var cw = container.clientWidth, ch = container.clientHeight;
  var parts = state.aspect.split(':');
  var ar = parseFloat(parts[0]) / parseFloat(parts[1]);
  var fw, fh;
  if (cw / ch > ar) {
    fh = ch * 0.9;
    fw = fh * ar;
  } else {
    fw = cw * 0.9;
    fh = fw / ar;
  }
  el.style.width  = Math.round(fw) + 'px';
  el.style.height = Math.round(fh) + 'px';
  el.style.left   = Math.round((cw - fw) / 2) + 'px';
  el.style.top    = Math.round((ch - fh) / 2) + 'px';
}

// ─── 三分法网格叠加层 ────────────────────────────────────────
function updateGridOverlay() {
  var canvas = document.getElementById('grid-overlay');
  if (!state.showGrid) { canvas.style.display = 'none'; return; }
  canvas.style.display = 'block';
  var container = document.getElementById('viewport-container');
  var w = container.clientWidth, h = container.clientHeight;
  canvas.width  = w;
  canvas.height = h;
  canvas.style.width  = w + 'px';
  canvas.style.height = h + 'px';
  var ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(255,255,255,0.2)';
  ctx.lineWidth = 1;
  // 竖线
  for (var i = 1; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(w * i / 3, 0);
    ctx.lineTo(w * i / 3, h);
    ctx.stroke();
  }
  // 横线
  for (var j = 1; j < 3; j++) {
    ctx.beginPath();
    ctx.moveTo(0, h * j / 3);
    ctx.lineTo(w, h * j / 3);
    ctx.stroke();
  }
}

// ─── 关键帧点渲染（支持拖拽调节时间）────────────────────────
function renderKeyframeDots() {
  var track = document.getElementById('timeline-track');
  var old = track.querySelectorAll('.kf-dot');
  old.forEach(function(el) { el.remove(); });

  state.keyframes.forEach(function(kf, idx) {
    var dot = document.createElement('div');
    dot.className = 'kf-dot';
    dot.style.left = (kf.frame / state.totalFrames * 100) + '%';
    dot.title = '帧 ' + Math.round(kf.frame) + '  (拖拽调节时间)';

    // 右键删除关键帧
    dot.addEventListener('contextmenu', function(e) {
      e.preventDefault();
      e.stopPropagation();
      state.keyframes.splice(idx, 1);
      renderKeyframeDots();
      document.getElementById('status-bar').textContent = '已删除关键帧 (帧 ' + Math.round(kf.frame) + ')';
      setTimeout(function() {
        document.getElementById('status-bar').textContent = '左键选关节 · 右键旋转视角 · 滚轮缩放';
      }, 1500);
    });

    // 拖拽逻辑
    dot.addEventListener('mousedown', function(e) {
      if (e.button !== 0) return;
      e.stopPropagation(); // 不触发 seekTimeline
      var trackRect = track.getBoundingClientRect();
      var dragging = true;

      function onMove(ev) {
        if (!dragging) return;
        var x = ev.clientX - trackRect.left;
        var pct = Math.max(0, Math.min(1, x / trackRect.width));
        var newFrame = Math.round(pct * state.totalFrames);
        // 检查是否与其他关键帧冲突
        var conflict = false;
        for (var i = 0; i < state.keyframes.length; i++) {
          if (i !== idx && Math.round(state.keyframes[i].frame) === newFrame) {
            conflict = true; break;
          }
        }
        if (!conflict) {
          state.keyframes[idx].frame = newFrame;
          dot.style.left = (newFrame / state.totalFrames * 100) + '%';
          dot.title = '帧 ' + newFrame + '  (拖拽调节时间)';
          document.getElementById('status-bar').textContent =
            '关键帧 #' + (idx + 1) + ' → 帧 ' + newFrame;
        }
      }

      function onUp() {
        dragging = false;
        document.removeEventListener('mousemove', onMove);
        document.removeEventListener('mouseup', onUp);
        // 拖拽结束后重新排序并重绘
        state.keyframes.sort(function(a, b) { return a.frame - b.frame; });
        renderKeyframeDots();
        setTimeout(function() {
          document.getElementById('status-bar').textContent =
            '左键选关节 · 右键旋转视角 · 滚轮缩放';
        }, 1500);
      }

      document.addEventListener('mousemove', onMove);
      document.addEventListener('mouseup', onUp);
    });

    track.appendChild(dot);
  });
}

function updateTimelineCursor() {
  var cursor = document.getElementById('timeline-cursor');
  var pct = state.currentFrame / state.totalFrames * 100;
  cursor.style.left = pct + '%';
  var secs = state.currentFrame / state.fps;
  var m = Math.floor(secs / 60);
  var s = Math.floor(secs % 60);
  document.getElementById('tl-time').textContent =
    m + ':' + (s < 10 ? '0' : '') + s;
}

// ─── 关键帧插值（三次缓动）────────────────────────────────────
function easeInOut(t) {
  return t * t * (3 - 2 * t);
}

function interpolatePose(frame) {
  if (state.keyframes.length === 0) return;
  if (state.keyframes.length === 1) {
    if (currentCharacter === 'animal') applyAnimalPoseData(state.keyframes[0].pose);
    else applyPoseData(state.keyframes[0].pose);
    return;
  }
  var kfs = state.keyframes;
  var prev = null, next = null;
  for (var i = 0; i < kfs.length; i++) {
    if (kfs[i].frame <= frame) prev = kfs[i];
    if (kfs[i].frame >= frame && !next) next = kfs[i];
  }
  if (!prev) { if (currentCharacter === 'animal') applyAnimalPoseData(kfs[0].pose); else applyPoseData(kfs[0].pose); return; }
  if (!next || prev === next) { if (currentCharacter === 'animal') applyAnimalPoseData(prev.pose); else applyPoseData(prev.pose); return; }

  var t = easeInOut((frame - prev.frame) / (next.frame - prev.frame));
  var defs = currentCharacter === 'animal' ? ANIMAL_BONE_DEFS : BONE_DEFS;
  var blended = {};
  defs.forEach(function(def) {
    var a = prev.pose[def.id] || [0,0,0];
    var b = next.pose[def.id] || [0,0,0];
    blended[def.id] = [
      a[0] + (b[0] - a[0]) * t,
      a[1] + (b[1] - a[1]) * t,
      a[2] + (b[2] - a[2]) * t
    ];
  });
  if (currentCharacter === 'animal') applyAnimalPoseData(blended);
  else applyPoseData(blended);
}

// ─── 主渲染循环 ──────────────────────────────────────────────
function animate() {
  requestAnimationFrame(animate);
  var delta = clock.getDelta();

  updateFPSCamera(delta);

  if (state.cameraMode !== 'fps') {
    controls.update();
  }

  // 播放时间轴
  if (state.playing && state.keyframes.length > 1) {
    state.currentFrame += delta * state.fps;
    if (state.currentFrame >= state.totalFrames) {
      state.currentFrame = 0;
    }
    interpolatePose(state.currentFrame);
    updateTimelineCursor();
  }

  updateCameraInfo();
  renderer.render(scene, camera);

  // 小地图渲染
  if (minimapRenderer) {
    minimapRenderer.render(scene, minimapCamera);
  }
}

// ─── App 全局接口 ────────────────────────────────────────────
var App = {

  setMode: function(m) {
    state.mode = m;
    document.getElementById('btn-fk').classList.toggle('active', m === 'fk');
    document.getElementById('btn-ik').classList.toggle('active', m === 'ik');
    document.getElementById('mode-indicator').textContent = m.toUpperCase() + ' 模式';
  },

  setTransform: function(t) {
    state.transform = t;
    document.getElementById('btn-rotate').classList.toggle('active', t === 'rotate');
    document.getElementById('btn-translate').classList.toggle('active', t === 'translate');
  },

  setCameraMode: function(m) {
    state.cameraMode = m;
    ['orbit','dolly','pan','fps'].forEach(function(id) {
      var btn = document.getElementById('btn-' + id);
      if (btn) btn.classList.toggle('active', id === m);
    });
    if (m === 'fps') {
      controls.enabled = false;
    } else {
      controls.enabled = true;
      if (m === 'dolly') {
        controls.enableRotate = false;
        controls.enablePan = false;
      } else if (m === 'pan') {
        controls.enableRotate = false;
        controls.enablePan = true;
      } else {
        controls.enableRotate = true;
        controls.enablePan = true;
      }
    }
  },

  setRot: function(axis, val) {
    if (!state.selectedBone) return;
    var bone = bones[state.selectedBone];
    if (!bone) return;
    var rad = THREE.MathUtils.degToRad(parseFloat(val));
    bone.rotation[axis] = rad;
    var suffix = '\u00b0';
    document.getElementById('r' + axis + '-v').textContent = Math.round(val) + suffix;
  },

  setFocal: function(v) {
    state.focal = parseInt(v);
    var fov = 2 * Math.atan(18 / state.focal) * (180 / Math.PI);
    camera.fov = fov;
    camera.updateProjectionMatrix();
    document.getElementById('focal-v').textContent = v;
  },

  setDof: function(v) {
    state.dof = parseInt(v);
    document.getElementById('dof-v').textContent = v;
  },

  setExposure: function(v) {
    state.exposure = parseFloat(v) / 100;
    renderer.toneMappingExposure = state.exposure;
    document.getElementById('exp-v').textContent = state.exposure.toFixed(1);
  },

  setCamHeight: function(v) {
    state.camHeight = parseFloat(v) / 100;
    camera.position.y = state.camHeight;
    document.getElementById('camh-v').textContent = state.camHeight.toFixed(1);
  },

  camPreset: function(preset) {
    var presets = {
      front: { pos: [0, 1.6, 4.5],  target: [0, 1.0, 0] },
      side:  { pos: [4.5, 1.6, 0],  target: [0, 1.0, 0] },
      top:   { pos: [0, 6, 0.01],   target: [0, 0, 0]   },
      low:   { pos: [0, 0.3, 3.5],  target: [0, 1.2, 0] },
      '45':  { pos: [3, 2.5, 3],    target: [0, 1.0, 0] },
      close: { pos: [0, 1.7, 1.2],  target: [0, 1.6, 0] }
    };
    var p = presets[preset];
    if (!p) return;
    camera.position.set(p.pos[0], p.pos[1], p.pos[2]);
    controls.target.set(p.target[0], p.target[1], p.target[2]);
    controls.update();
  },

  changeBg: function(mode) {
    state.bgMode = mode;
    if (mode === 'image') return; // 图片背景由 loadBgImage 处理
    var configs = {
      dark:    { bg: 0x0a0a18, fog: 0x0a0a18, ambient: 0x404060, ambInt: 0.6 },
      studio:  { bg: 0x1a1a1a, fog: 0x1a1a1a, ambient: 0x606060, ambInt: 1.0 },
      outdoor: { bg: 0x87ceeb, fog: 0x87ceeb, ambient: 0x8090a0, ambInt: 1.2 },
      grid:    { bg: 0x0d0d0d, fog: 0x0d0d0d, ambient: 0x404040, ambInt: 0.8 }
    };
    var cfg = configs[mode] || configs.dark;
    scene.background = new THREE.Color(cfg.bg);
    scene.fog = new THREE.Fog(cfg.fog, 15, 40);
    ambientLight.color.setHex(cfg.ambient);
    ambientLight.intensity = cfg.ambInt;
  },

  loadBgImage: function(file) {
    var url = URL.createObjectURL(file);
    var loader = new THREE.TextureLoader();
    loader.load(url, function(tex) {
      tex.encoding = THREE.sRGBEncoding;
      scene.background = tex;
      scene.fog = null;
      state.bgMode = 'image';
      state.bgImageUrl = url;
      document.getElementById('status-bar').textContent = '背景图片已加载';
      setTimeout(function() {
        document.getElementById('status-bar').textContent = '左键选关节 · 右键旋转视角 · 滚轮缩放';
      }, 2000);
    });
  },

  clearBgImage: function() {
    state.bgMode = 'dark';
    state.bgImageUrl = null;
    App.changeBg('dark');
    document.getElementById('bg-select').value = 'dark';
    document.getElementById('status-bar').textContent = '背景已清除';
    setTimeout(function() {
      document.getElementById('status-bar').textContent = '左键选关节 · 右键旋转视角 · 滚轮缩放';
    }, 1500);
  },

  setLight: function(v) {
    state.lightIntensity = parseInt(v);
    dirLight.intensity = state.lightIntensity / 100;
  },

  applyPose: function(name) {
    var pose = POSES[name];
    if (pose) applyPoseData(pose);
  },

  resetPose: function() {
    BONE_DEFS.forEach(function(def) {
      bones[def.id].rotation.set(0, 0, 0);
    });
    syncSliders();
  },

  setAspect: function(v) {
    state.aspect = v;
    updateFrameOverlay();
  },

  toggleFrame: function(v) {
    state.showFrame = v;
    updateFrameOverlay();
  },

  toggleGrid: function(v) {
    state.showGrid = v;
    updateGridOverlay();
  },

  addKeyframe: function() {
    var kf = { frame: state.currentFrame, pose: getCurrentPose() };
    var replaced = false;
    for (var i = 0; i < state.keyframes.length; i++) {
      if (state.keyframes[i].frame === kf.frame) {
        state.keyframes[i] = kf;
        replaced = true;
        break;
      }
    }
    if (!replaced) {
      state.keyframes.push(kf);
      state.keyframes.sort(function(a, b) { return a.frame - b.frame; });
    }
    renderKeyframeDots();
    // 状态栏提示
    var sb = document.getElementById('status-bar');
    sb.textContent = '已添加关键帧 #' + state.keyframes.length + ' (帧 ' + state.currentFrame + ')';
    setTimeout(function() {
      sb.textContent = '左键选关节 · 右键旋转视角 · 滚轮缩放';
    }, 2000);
    // 自动推进到下一个间隔帧，方便连续添加
    state.currentFrame = Math.min(state.currentFrame + 24, state.totalFrames);
    updateTimelineCursor();
  },

  togglePlay: function() {
    state.playing = !state.playing;
    var label = state.playing ? '\u23f8 暂停' : '\u25b6 播放';
    document.getElementById('play-btn').textContent = label;
    document.getElementById('play-btn2').textContent = state.playing ? '\u23f8' : '\u25b6';
  },

  stopPlay: function() {
    state.playing = false;
    state.currentFrame = 0;
    document.getElementById('play-btn').textContent = '\u25b6 播放';
    document.getElementById('play-btn2').textContent = '\u25b6';
    updateTimelineCursor();
  },

  seekTimeline: function(event) {
    var track = document.getElementById('timeline-track');
    var rect = track.getBoundingClientRect();
    var pct = (event.clientX - rect.left) / rect.width;
    state.currentFrame = Math.round(pct * state.totalFrames);
    updateTimelineCursor();
    if (state.keyframes.length > 0) interpolatePose(state.currentFrame);
  },

  clearKeyframes: function() {
    state.keyframes = [];
    renderKeyframeDots();
  },

  screenshot: function() {
    renderer.render(scene, camera);
    var url = renderer.domElement.toDataURL('image/png');
    var a = document.createElement('a');
    a.href = url;
    a.download = 'director_shot.png';
    a.click();
  },

  saveProject: function() {
    var data = {
      version: 1,
      character: currentCharacter,
      bgMode: state.bgMode,
      lightIntensity: state.lightIntensity,
      focal: state.focal,
      keyframes: state.keyframes,
      humanPose: getCurrentPose(),
      animalPose: getAnimalCurrentPose()
    };
    var json = JSON.stringify(data, null, 2);
    var blob = new Blob([json], { type: 'application/json' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'director_project.json';
    a.click();
    URL.revokeObjectURL(url);
    document.getElementById('status-bar').textContent = '项目已保存';
    setTimeout(function() {
      document.getElementById('status-bar').textContent = '左键选关节 · 右键旋转视角 · 滚轮缩放';
    }, 2000);
  },

  loadProject: function(file) {
    var reader = new FileReader();
    reader.onload = function(e) {
      try {
        var data = JSON.parse(e.target.result);
        if (data.keyframes) state.keyframes = data.keyframes;
        if (data.lightIntensity !== undefined) {
          App.setLight(data.lightIntensity);
          document.getElementById('lv').textContent = data.lightIntensity;
        }
        if (data.bgMode && data.bgMode !== 'image') {
          App.changeBg(data.bgMode);
          document.getElementById('bg-select').value = data.bgMode;
        }
        if (data.focal) {
          App.setFocal(data.focal);
          document.getElementById('focal').value = data.focal;
          document.getElementById('focal-v').textContent = data.focal;
        }
        if (data.character) App.switchCharacter(data.character);
        if (data.humanPose) applyPoseData(data.humanPose);
        if (data.animalPose) applyAnimalPoseData(data.animalPose);
        renderKeyframeDots();
        document.getElementById('status-bar').textContent = '项目已加载';
        setTimeout(function() {
          document.getElementById('status-bar').textContent = '左键选关节 · 右键旋转视角 · 滚轮缩放';
        }, 2000);
      } catch(err) {
        alert('项目文件格式错误');
      }
    };
    reader.readAsText(file);
  }
};

window.App = App;

// ─── 动物木偶（四足骨骼）────────────────────────────────────
var ANIMAL_BONE_DEFS = [
  { id: 'a_hips',      label: '躯干中心', parent: null,          pos: [0, 0.7, 0],      indent: 0 },
  { id: 'a_spine',     label: '脊柱前',   parent: 'a_hips',      pos: [0, 0.05, 0.25],  indent: 1 },
  { id: 'a_chest',     label: '胸部',     parent: 'a_spine',     pos: [0, 0.05, 0.2],   indent: 2 },
  { id: 'a_neck',      label: '颈部',     parent: 'a_chest',     pos: [0, 0.1, 0.15],   indent: 3 },
  { id: 'a_head',      label: '头部',     parent: 'a_neck',      pos: [0, 0.08, 0.18],  indent: 4 },
  { id: 'a_tail1',     label: '尾根',     parent: 'a_hips',      pos: [0, 0.05, -0.2],  indent: 1 },
  { id: 'a_tail2',     label: '尾中',     parent: 'a_tail1',     pos: [0, 0.04, -0.18], indent: 2 },
  { id: 'a_tail3',     label: '尾尖',     parent: 'a_tail2',     pos: [0, 0.03, -0.16], indent: 3 },
  { id: 'a_fl_upper',  label: '左前大腿', parent: 'a_chest',     pos: [0.14, -0.1, 0.1],indent: 3 },
  { id: 'a_fl_lower',  label: '左前小腿', parent: 'a_fl_upper',  pos: [0, -0.28, 0],    indent: 4 },
  { id: 'a_fl_foot',   label: '左前蹄',   parent: 'a_fl_lower',  pos: [0, -0.24, 0.04], indent: 5 },
  { id: 'a_fr_upper',  label: '右前大腿', parent: 'a_chest',     pos: [-0.14,-0.1, 0.1],indent: 3 },
  { id: 'a_fr_lower',  label: '右前小腿', parent: 'a_fr_upper',  pos: [0, -0.28, 0],    indent: 4 },
  { id: 'a_fr_foot',   label: '右前蹄',   parent: 'a_fr_lower',  pos: [0, -0.24, 0.04], indent: 5 },
  { id: 'a_hl_upper',  label: '左后大腿', parent: 'a_hips',      pos: [0.14, -0.1,-0.1],indent: 1 },
  { id: 'a_hl_lower',  label: '左后小腿', parent: 'a_hl_upper',  pos: [0, -0.28, 0],    indent: 2 },
  { id: 'a_hl_foot',   label: '左后蹄',   parent: 'a_hl_lower',  pos: [0, -0.24,-0.04], indent: 3 },
  { id: 'a_hr_upper',  label: '右后大腿', parent: 'a_hips',      pos: [-0.14,-0.1,-0.1],indent: 1 },
  { id: 'a_hr_lower',  label: '右后小腿', parent: 'a_hr_upper',  pos: [0, -0.28, 0],    indent: 2 },
  { id: 'a_hr_foot',   label: '右后蹄',   parent: 'a_hr_lower',  pos: [0, -0.24,-0.04], indent: 3 }
];

var ANIMAL_POSES = {
  stand: {
    a_hips:[0,0,0], a_spine:[0,0,0], a_chest:[0,0,0],
    a_neck:[0.3,0,0], a_head:[0.2,0,0],
    a_tail1:[-0.3,0,0], a_tail2:[-0.2,0,0.1], a_tail3:[-0.1,0,0.2],
    a_fl_upper:[0,0,0], a_fl_lower:[0,0,0], a_fl_foot:[0,0,0],
    a_fr_upper:[0,0,0], a_fr_lower:[0,0,0], a_fr_foot:[0,0,0],
    a_hl_upper:[0,0,0], a_hl_lower:[0,0,0], a_hl_foot:[0,0,0],
    a_hr_upper:[0,0,0], a_hr_lower:[0,0,0], a_hr_foot:[0,0,0]
  },
  sit: {
    a_hips:[-0.4,0,0], a_spine:[0.2,0,0], a_chest:[0.1,0,0],
    a_neck:[0.4,0,0], a_head:[0.3,0,0],
    a_tail1:[-0.5,0,0], a_tail2:[-0.3,0,0.2], a_tail3:[-0.1,0,0.3],
    a_fl_upper:[0,0,0], a_fl_lower:[0,0,0], a_fl_foot:[0,0,0],
    a_fr_upper:[0,0,0], a_fr_lower:[0,0,0], a_fr_foot:[0,0,0],
    a_hl_upper:[1.2,0,0], a_hl_lower:[-1.4,0,0], a_hl_foot:[0.3,0,0],
    a_hr_upper:[1.2,0,0], a_hr_lower:[-1.4,0,0], a_hr_foot:[0.3,0,0]
  },
  run: {
    a_hips:[0.15,0,0], a_spine:[-0.1,0,0], a_chest:[-0.05,0,0],
    a_neck:[0.2,0,0], a_head:[0.1,0,0],
    a_tail1:[0.4,0,0], a_tail2:[0.3,0,0.1], a_tail3:[0.2,0,0.2],
    a_fl_upper:[-0.6,0,0.1], a_fl_lower:[0.8,0,0], a_fl_foot:[-0.3,0,0],
    a_fr_upper:[0.6,0,-0.1], a_fr_lower:[-0.2,0,0], a_fr_foot:[0.1,0,0],
    a_hl_upper:[0.7,0,0], a_hl_lower:[-0.9,0,0], a_hl_foot:[0.2,0,0],
    a_hr_upper:[-0.5,0,0], a_hr_lower:[0.3,0,0], a_hr_foot:[-0.1,0,0]
  }
};

// 动物骨骼和网格存储（与人类分开）
var animalBones = {};
var animalBoneMeshes = {};
var animalRoot = null; // 动物根节点 Group，方便整体显示/隐藏

function buildAnimalPuppet() {
  var matBody  = new THREE.MeshPhongMaterial({ color: 0x8b6914, shininess: 40 });
  var matJoint = new THREE.MeshPhongMaterial({ color: 0xc8860a, shininess: 70 });
  var matHead  = new THREE.MeshPhongMaterial({ color: 0xa07820, shininess: 40 });

  var jointSize = {
    a_hips:0.07, a_spine:0.06, a_chest:0.07, a_neck:0.045, a_head:0.1,
    a_tail1:0.04, a_tail2:0.032, a_tail3:0.022,
    a_fl_upper:0.05, a_fl_lower:0.04, a_fl_foot:0.032,
    a_fr_upper:0.05, a_fr_lower:0.04, a_fr_foot:0.032,
    a_hl_upper:0.055, a_hl_lower:0.045, a_hl_foot:0.032,
    a_hr_upper:0.055, a_hr_lower:0.045, a_hr_foot:0.032
  };

  var limbDefs = [
    { from:'a_hips',     to:'a_spine',    r:0.04 },
    { from:'a_spine',    to:'a_chest',    r:0.04 },
    { from:'a_chest',    to:'a_neck',     r:0.032 },
    { from:'a_neck',     to:'a_head',     r:0.028 },
    { from:'a_hips',     to:'a_tail1',    r:0.032 },
    { from:'a_tail1',    to:'a_tail2',    r:0.025 },
    { from:'a_tail2',    to:'a_tail3',    r:0.018 },
    { from:'a_chest',    to:'a_fl_upper', r:0.032 },
    { from:'a_fl_upper', to:'a_fl_lower', r:0.028 },
    { from:'a_fl_lower', to:'a_fl_foot',  r:0.022 },
    { from:'a_chest',    to:'a_fr_upper', r:0.032 },
    { from:'a_fr_upper', to:'a_fr_lower', r:0.028 },
    { from:'a_fr_lower', to:'a_fr_foot',  r:0.022 },
    { from:'a_hips',     to:'a_hl_upper', r:0.036 },
    { from:'a_hl_upper', to:'a_hl_lower', r:0.032 },
    { from:'a_hl_lower', to:'a_hl_foot',  r:0.022 },
    { from:'a_hips',     to:'a_hr_upper', r:0.036 },
    { from:'a_hr_upper', to:'a_hr_lower', r:0.032 },
    { from:'a_hr_lower', to:'a_hr_foot',  r:0.022 }
  ];

  animalRoot = new THREE.Group();
  scene.add(animalRoot);

  // 建立骨骼 Group
  ANIMAL_BONE_DEFS.forEach(function(def) {
    var group = new THREE.Group();
    group.userData.boneId = def.id;
    animalBones[def.id] = group;
  });

  // 父子关系和位置
  ANIMAL_BONE_DEFS.forEach(function(def) {
    var group = animalBones[def.id];
    group.position.set(def.pos[0], def.pos[1], def.pos[2]);
    if (def.parent) {
      animalBones[def.parent].add(group);
    } else {
      animalRoot.add(group);
    }
  });

  // 关节球
  ANIMAL_BONE_DEFS.forEach(function(def) {
    var r = jointSize[def.id] || 0.045;
    var geo = new THREE.SphereGeometry(r, 10, 8);
    var mat = (def.id === 'a_head') ? matHead : matJoint;
    var mesh = new THREE.Mesh(geo, mat.clone());
    mesh.castShadow = true;
    mesh.userData.boneId = def.id;
    animalBones[def.id].add(mesh);
    animalBoneMeshes[def.id] = mesh;
  });

  // 眼睛
  var eyeGeo = new THREE.SphereGeometry(0.016, 6, 6);
  var eyeMat = new THREE.MeshPhongMaterial({ color: 0x111111 });
  var eyeL = new THREE.Mesh(eyeGeo, eyeMat);
  eyeL.position.set(0.04, 0.02, 0.08);
  animalBones['a_head'].add(eyeL);
  var eyeR = new THREE.Mesh(eyeGeo, eyeMat);
  eyeR.position.set(-0.04, 0.02, 0.08);
  animalBones['a_head'].add(eyeR);

  // 耳朵（锥形）
  var earGeo = new THREE.ConeGeometry(0.025, 0.07, 6);
  var earMat = new THREE.MeshPhongMaterial({ color: 0x8b6914 });
  var earL = new THREE.Mesh(earGeo, earMat);
  earL.position.set(0.055, 0.09, 0);
  earL.rotation.z = -0.3;
  animalBones['a_head'].add(earL);
  var earR = new THREE.Mesh(earGeo, earMat);
  earR.position.set(-0.055, 0.09, 0);
  earR.rotation.z = 0.3;
  animalBones['a_head'].add(earR);

  // 肢体连接段
  var limbMat = new THREE.MeshPhongMaterial({ color: 0x7a5810, shininess: 25 });
  limbDefs.forEach(function(ld) {
    var fromBone = animalBones[ld.from];
    var toDef = null;
    for (var i = 0; i < ANIMAL_BONE_DEFS.length; i++) {
      if (ANIMAL_BONE_DEFS[i].id === ld.to) { toDef = ANIMAL_BONE_DEFS[i]; break; }
    }
    if (!toDef) return;
    var toPos = new THREE.Vector3(toDef.pos[0], toDef.pos[1], toDef.pos[2]);
    var len = toPos.length();
    if (len < 0.01) return;
    var geo = new THREE.CylinderGeometry(ld.r, ld.r * 0.85, len, 8);
    var mesh = new THREE.Mesh(geo, limbMat.clone());
    mesh.castShadow = true;
    var dir = toPos.clone().normalize();
    var up = new THREE.Vector3(0, 1, 0);
    var quat = new THREE.Quaternion().setFromUnitVectors(up, dir);
    mesh.quaternion.copy(quat);
    mesh.position.copy(toPos.clone().multiplyScalar(0.5));
    fromBone.add(mesh);
  });

  // 默认站立姿势
  applyAnimalPoseData(ANIMAL_POSES.stand);
  animalRoot.visible = false; // 默认隐藏，等待角色切换
}

function applyAnimalPoseData(poseData) {
  ANIMAL_BONE_DEFS.forEach(function(def) {
    var rot = poseData[def.id];
    if (rot && animalBones[def.id]) {
      animalBones[def.id].rotation.set(rot[0], rot[1], rot[2]);
    }
  });
}

function getAnimalCurrentPose() {
  var pose = {};
  ANIMAL_BONE_DEFS.forEach(function(def) {
    var b = animalBones[def.id];
    if (b) pose[def.id] = [b.rotation.x, b.rotation.y, b.rotation.z];
  });
  return pose;
}

// 角色切换
var currentCharacter = 'human'; // 'human' | 'animal'

App.switchCharacter = function(type) {
  currentCharacter = type;
  var humanRoot = bones['hips'];
  if (type === 'human') {
    if (humanRoot) humanRoot.visible = true;
    if (animalRoot) animalRoot.visible = false;
    buildBoneTree();
    document.getElementById('human-poses').style.display = '';
    document.getElementById('animal-poses').style.display = 'none';
    document.getElementById('char-human').style.background = '#e94560';
    document.getElementById('char-human').style.color = '#fff';
    document.getElementById('char-animal').style.background = '';
    document.getElementById('char-animal').style.color = '';
    document.getElementById('status-bar').textContent = '已切换到人类木偶';
  } else {
    if (humanRoot) humanRoot.visible = false;
    if (animalRoot) animalRoot.visible = true;
    buildAnimalBoneTree();
    document.getElementById('human-poses').style.display = 'none';
    document.getElementById('animal-poses').style.display = '';
    document.getElementById('char-animal').style.background = '#e94560';
    document.getElementById('char-animal').style.color = '#fff';
    document.getElementById('char-human').style.background = '';
    document.getElementById('char-human').style.color = '';
    document.getElementById('status-bar').textContent = '已切换到动物木偶';
  }
  state.selectedBone = null;
  setTimeout(function() {
    document.getElementById('status-bar').textContent = '左键选关节 · 右键旋转视角 · 滚轮缩放';
  }, 2000);
};

App.applyAnimalPreset = function(name) {
  if (ANIMAL_POSES[name]) applyAnimalPoseData(ANIMAL_POSES[name]);
};

function buildAnimalBoneTree() {
  var list = document.getElementById('bone-tree');
  list.innerHTML = '';
  ANIMAL_BONE_DEFS.forEach(function(def) {
    var item = document.createElement('div');
    item.className = 'bone-item';
    item.style.paddingLeft = (8 + def.indent * 12) + 'px';
    item.textContent = def.label;
    item.dataset.boneId = def.id;
    item.addEventListener('click', function() {
      state.selectedBone = def.id;
      document.querySelectorAll('.bone-item').forEach(function(el) {
        el.classList.remove('selected');
      });
      item.classList.add('selected');
      syncAnimalSliders();
    });
    list.appendChild(item);
  });
}

function syncAnimalSliders() {
  var id = state.selectedBone;
  if (!id || !animalBones[id]) return;
  var b = animalBones[id];
  var toDeg = function(r) { return Math.round(THREE.MathUtils.radToDeg(r)); };
  document.getElementById('rx').value = toDeg(b.rotation.x);
  document.getElementById('ry').value = toDeg(b.rotation.y);
  document.getElementById('rz').value = toDeg(b.rotation.z);
  document.getElementById('rx-v').textContent = toDeg(b.rotation.x) + '\u00b0';
  document.getElementById('ry-v').textContent = toDeg(b.rotation.y) + '\u00b0';
  document.getElementById('rz-v').textContent = toDeg(b.rotation.z) + '\u00b0';
}

// 覆盖 setRot 以支持动物骨骼
var _origSetRot = App.setRot;
App.setRot = function(axis, val) {
  if (currentCharacter === 'animal') {
    var id = state.selectedBone;
    if (!id || !animalBones[id]) return;
    var rad = THREE.MathUtils.degToRad(parseFloat(val));
    animalBones[id].rotation[axis] = rad;
    document.getElementById('r' + axis + '-v').textContent = Math.round(val) + '\u00b0';
  } else {
    _origSetRot.call(App, axis, val);
  }
};

// 启动
init();

// ─── 摄像机3D模型系统 ────────────────────────────────────────
var cameraModels = {}; // id -> THREE.Group
var activeCameraModelId = null;

var CAMERA_TYPES = {
  dslr: { label: 'DSLR单反' },
  video: { label: '摄像机' },
  cinema: { label: '电影机' },
  drone: { label: '无人机' },
  action: { label: '运动相机' },
  phone: { label: '手机' }
};

function buildDSLR() {
  var g = new THREE.Group();
  var mat = new THREE.MeshPhongMaterial({ color: 0x222222, shininess: 60 });
  var matGray = new THREE.MeshPhongMaterial({ color: 0x444444, shininess: 40 });
  var matLens = new THREE.MeshPhongMaterial({ color: 0x111133, shininess: 120 });
  var matRed = new THREE.MeshPhongMaterial({ color: 0xcc2222, shininess: 80 });
  // 机身
  var body = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.13, 0.09), mat);
  g.add(body);
  // 顶部手柄凸起
  var grip = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 0.09), matGray);
  grip.position.set(0.07, 0.09, 0);
  g.add(grip);
  // 镜头筒
  var lens = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 0.12, 16), matGray);
  lens.rotation.x = Math.PI / 2;
  lens.position.set(0, 0, 0.105);
  g.add(lens);
  // 镜头前玻璃
  var glass = new THREE.Mesh(new THREE.CircleGeometry(0.032, 16), matLens);
  glass.position.set(0, 0, 0.165);
  g.add(glass);
  // 取景器
  var vf = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.03, 0.03), matGray);
  vf.position.set(0, 0.085, -0.02);
  g.add(vf);
  // 热靴
  var shoe = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.008, 0.025), matRed);
  shoe.position.set(0, 0.07, 0.01);
  g.add(shoe);
  return g;
}

function buildVideoCamera() {
  var g = new THREE.Group();
  var mat = new THREE.MeshPhongMaterial({ color: 0x1a1a1a, shininess: 50 });
  var matGray = new THREE.MeshPhongMaterial({ color: 0x555555, shininess: 30 });
  var matLens = new THREE.MeshPhongMaterial({ color: 0x0a0a22, shininess: 130 });
  // 主机身（横向长方体）
  var body = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.12), mat);
  g.add(body);
  // 镜头
  var lens = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.05, 0.14, 16), matGray);
  lens.rotation.x = Math.PI / 2;
  lens.position.set(0, 0, 0.13);
  g.add(lens);
  var glass = new THREE.Mesh(new THREE.CircleGeometry(0.03, 16), matLens);
  glass.position.set(0, 0, 0.2);
  g.add(glass);
  // 手柄（顶部）
  var handle = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.07, 0.1), matGray);
  handle.position.set(0, 0.095, -0.01);
  g.add(handle);
  // 话筒
  var mic = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.1, 8), matGray);
  mic.position.set(0, 0.13, 0.02);
  g.add(mic);
  // 液晶屏
  var screen = new THREE.Mesh(new THREE.BoxGeometry(0.001, 0.07, 0.1),
    new THREE.MeshPhongMaterial({ color: 0x003366, shininess: 100 }));
  screen.position.set(-0.115, 0, 0);
  g.add(screen);
  return g;
}

function buildCinemaCamera() {
  var g = new THREE.Group();
  var mat = new THREE.MeshPhongMaterial({ color: 0x111111, shininess: 80 });
  var matSilver = new THREE.MeshPhongMaterial({ color: 0x888888, shininess: 100 });
  var matLens = new THREE.MeshPhongMaterial({ color: 0x050510, shininess: 150 });
  // 主机身（大方块）
  var body = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.18, 0.16), mat);
  g.add(body);
  // 大镜头
  var lens = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.07, 0.18, 20), matSilver);
  lens.rotation.x = Math.PI / 2;
  lens.position.set(0, 0, 0.17);
  g.add(lens);
  var glass = new THREE.Mesh(new THREE.CircleGeometry(0.055, 20), matLens);
  glass.position.set(0, 0, 0.26);
  g.add(glass);
  // 顶部手柄
  var handle = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, 0.06), matSilver);
  handle.position.set(0, 0.11, 0);
  g.add(handle);
  // 侧面监视器
  var monitor = new THREE.Mesh(new THREE.BoxGeometry(0.001, 0.1, 0.14),
    new THREE.MeshPhongMaterial({ color: 0x002244, shininess: 120 }));
  monitor.position.set(-0.105, 0.02, 0);
  g.add(monitor);
  // 跟焦器
  var ff = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 0.04), matSilver);
  ff.position.set(0.08, -0.06, 0.12);
  g.add(ff);
  return g;
}

function buildDrone() {
  var g = new THREE.Group();
  var mat = new THREE.MeshPhongMaterial({ color: 0x333333, shininess: 60 });
  var matWhite = new THREE.MeshPhongMaterial({ color: 0xdddddd, shininess: 40 });
  var matProp = new THREE.MeshPhongMaterial({ color: 0x111111, shininess: 30, side: THREE.DoubleSide });
  var matLens = new THREE.MeshPhongMaterial({ color: 0x0a0a22, shininess: 130 });
  // 中心机身
  var body = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, 0.14), mat);
  g.add(body);
  // 4条机臂
  var armPositions = [[0.12,0,0.12],[0.12,0,-0.12],[-0.12,0,0.12],[-0.12,0,-0.12]];
  armPositions.forEach(function(p) {
    var arm = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.17, 6), matWhite);
    arm.rotation.z = Math.PI / 2;
    var angle = Math.atan2(p[2], p[0]);
    arm.rotation.y = -angle;
    arm.position.set(p[0] * 0.5, 0, p[2] * 0.5);
    g.add(arm);
    // 电机
    var motor = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.022, 10), mat);
    motor.position.set(p[0], 0.015, p[2]);
    g.add(motor);
    // 螺旋桨
    var prop = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.003, 0.018), matProp);
    prop.position.set(p[0], 0.028, p[2]);
    g.add(prop);
  });
  // 云台相机
  var gimbal = new THREE.Mesh(new THREE.SphereGeometry(0.025, 10, 8), matWhite);
  gimbal.position.set(0, -0.04, 0.02);
  g.add(gimbal);
  var camLens = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, 0.03, 10), mat);
  camLens.rotation.x = Math.PI / 2;
  camLens.position.set(0, -0.04, 0.05);
  g.add(camLens);
  var glass = new THREE.Mesh(new THREE.CircleGeometry(0.012, 10), matLens);
  glass.position.set(0, -0.04, 0.065);
  g.add(glass);
  // 起落架
  [[-0.06, 0.06], [0.06, 0.06], [-0.06, -0.06], [0.06, -0.06]].forEach(function(xz) {
    var leg = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.06, 6), matWhite);
    leg.position.set(xz[0], -0.05, xz[1]);
    g.add(leg);
  });
  return g;
}

function buildActionCamera() {
  var g = new THREE.Group();
  var mat = new THREE.MeshPhongMaterial({ color: 0x111111, shininess: 50 });
  var matBlue = new THREE.MeshPhongMaterial({ color: 0x0055cc, shininess: 60 });
  var matLens = new THREE.MeshPhongMaterial({ color: 0x050510, shininess: 140 });
  // 小方形机身
  var body = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.05, 0.03), mat);
  g.add(body);
  // 镜头（前面圆形）
  var lens = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.01, 12), matLens);
  lens.rotation.x = Math.PI / 2;
  lens.position.set(0, 0, 0.02);
  g.add(lens);
  // 品牌色条
  var stripe = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.008, 0.001), matBlue);
  stripe.position.set(0, 0.022, 0.015);
  g.add(stripe);
  return g;
}

function buildPhoneCamera() {
  var g = new THREE.Group();
  var mat = new THREE.MeshPhongMaterial({ color: 0x1a1a1a, shininess: 80 });
  var matScreen = new THREE.MeshPhongMaterial({ color: 0x001133, shininess: 120 });
  var matLens = new THREE.MeshPhongMaterial({ color: 0x050510, shininess: 150 });
  // 手机机身
  var body = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.16, 0.008), mat);
  g.add(body);
  // 屏幕
  var screen = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.14, 0.001), matScreen);
  screen.position.set(0, 0, 0.005);
  g.add(screen);
  // 摄像头模组（背面）
  var camModule = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.04, 0.004), mat);
  camModule.position.set(0.018, 0.055, -0.006);
  g.add(camModule);
  // 三个镜头
  [[-0.008, 0.01], [0.008, 0.01], [0, -0.01]].forEach(function(xy) {
    var l = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.003, 10), matLens);
    l.rotation.x = Math.PI / 2;
    l.position.set(0.018 + xy[0], 0.055 + xy[1], -0.009);
    g.add(l);
  });
  return g;
}

var _cameraBuilders = {
  dslr: buildDSLR,
  video: buildVideoCamera,
  cinema: buildCinemaCamera,
  drone: buildDrone,
  action: buildActionCamera,
  phone: buildPhoneCamera
};

App.addCameraModel = function(type) {
  // 移除旧的同类型模型
  if (cameraModels[type]) {
    scene.remove(cameraModels[type]);
    delete cameraModels[type];
  }
  if (!_cameraBuilders[type]) return;
  var model = _cameraBuilders[type]();
  // 放置在场景右前方，稍微偏离角色
  model.position.set(1.2, 0.9, 0.8);
  model.scale.setScalar(1.5);
  model.userData.cameraType = type;
  model.userData.isPickable = false;
  scene.add(model);
  cameraModels[type] = model;
  activeCameraModelId = type;
  document.getElementById('status-bar').textContent = '已添加 ' + CAMERA_TYPES[type].label;
  setTimeout(function() {
    document.getElementById('status-bar').textContent = '左键选关节 · 右键旋转视角 · 滚轮缩放';
  }, 2000);
};

App.removeCameraModel = function(type) {
  if (cameraModels[type]) {
    scene.remove(cameraModels[type]);
    delete cameraModels[type];
  }
  if (activeCameraModelId === type) activeCameraModelId = null;
};

App.removeAllCameraModels = function() {
  Object.keys(cameraModels).forEach(function(k) { scene.remove(cameraModels[k]); });
  cameraModels = {};
  activeCameraModelId = null;
};

App.hasCameraModel = function(type) {
  return !!cameraModels[type];
};
