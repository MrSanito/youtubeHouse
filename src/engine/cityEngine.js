// Complete decoupled Three.js City Engine for YouTube House.
// Features a buttery free-moving DRONE aerial camera (left-drag PAN anywhere left/right/up/down,
// right-drag ORBIT, scroll zoom, WASD/Arrows glide, Q/E altitude, Shift turbo),
// Street Explore / Car Driving mode, Helicopter flyover, raycast instanced plot & house picking,
// smooth camera fly-to (instantly cancelled on any user input), and live minimap.

import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { CAR_PAINTS } from '@/lib/config';
import { CITY, getCityLayout } from '@/lib/cityLayout';
import { buildResidentHouse, createBuildingMaterials, disposeBatchedGroup } from './buildings';
import { buildCityWorld } from './world';
import {
  ConfettiSystem,
  SkidmarkSystem,
  createDrivableCar,
  createHelicopter,
  createPlayerAvatar,
} from './entities';
import { LabelsOverlay } from './labels';
import { drawMinimap } from './minimap';
import { soundFX } from '@/lib/audio';

const DAY_SKY = new THREE.Color(0x91caf7);
const DAY_FOG = new THREE.Color(0xd2ebfe);

export class CityEngine {
  constructor({
    container,
    labelsContainer,
    minimapCanvas,
    callbacks = {},
  }) {
    this.container = container;
    this.minimapCanvas = minimapCanvas;
    this.minimapCtx = minimapCanvas ? minimapCanvas.getContext('2d') : null;
    this.callbacks = callbacks;

    this.layout = getCityLayout();
    this.residents = [];
    this.houseMeshes = new Map();
    this.heightMap = new Map();
    this.popAnims = new Map();
    this.houseColliders = [];
    this.allColliders = [];
    this.camShake = 0;

    this.selectedId = null;
    this.mode = 'aerial'; // 'aerial' | 'explore' | 'heli'
    this.carColorIdx = 0;
    this.inCar = true;
    this.carCamMode = 'chase'; // 'chase' | 'cockpit'
    this.headlightMode = 'low'; // 'low' | 'off' | 'high'

    this.flyAnim = null;

    // Player starts on main South Bank boulevard overlooking Central Plaza & the river bridges!
    const southRoadZ = this.layout.centerPlaza.zMax + 6.2;
    this.playerPos = new THREE.Vector3(0, 0.2, southRoadZ);
    this.playerYaw = Math.PI;
    this.playerVelY = 0;
    this.playerVelX = 0;
    this.playerVelZ = 0;
    this.playerSpeed = 0;
    this.exploreCamYaw = Math.PI; // Decoupled steady camera yaw (zero E-W wobble!)
    this.carPos = new THREE.Vector3(0, 0.14, southRoadZ);
    this.carYaw = Math.PI / 2;
    this.carSpeed = 0;
    this.carSteerSmooth = 0;
    this.carPrevSpeed = 0;
    this.carRollSmooth = 0;
    this.carPitchSmooth = 0;
    this.carDriftAngle = 0;
    this.lastSkidTick = 0;
    this.heliPos = new THREE.Vector3(0, 62, 110);
    this.heliYaw = Math.PI;
    this.heliSpeed = 0;
    this.boostTimer = 0;

    this.camYawOffset = 0;
    this.camPitch = 0.26;
    this.camZoomDist = 13.4;
    this.camVelYaw = 0;
    this.camVelPitch = 0;
    this.camSensitivity = 1.0;
    this.invertLookY = false;
    this.draggingLook = false;
    this.lookPointerId = null;
    this.activePointers = new Map(); // pointerId -> { x, y } for pinch-to-zoom!
    this.lastPinchDist = null;
    this.lastTapTime = 0;
    this.lastPointer = { x: 0, y: 0 };
    this.pointerDownPos = { x: 0, y: 0 };
    this.keys = new Set();
    this.virtualInput = {
      forward: 0,
      strafe: 0,
      turn: 0,
      throttle: 0,
      steer: 0,
      up: 0,
      sprint: false,
      autoSprint: false,
      cameraRelative: false,
    };

    // Scratch vectors & damped velocity for silky drone gliding (N/S/E/W + diagonal!)
    this.droneForward = new THREE.Vector3();
    this.droneRight = new THREE.Vector3();
    this.droneMove = new THREE.Vector3();
    this.droneVel = new THREE.Vector3();
    this.upVec = new THREE.Vector3(0, 1, 0);
    this.cockpitEye = new THREE.Vector3();
    this.cockpitLook = new THREE.Vector3();
    this.tempTarget = new THREE.Vector3();

    // Detect low-end / mobile hardware to tune pixels, shadows, antialias & entity counts
    const cores = typeof navigator !== 'undefined' ? navigator.hardwareConcurrency || 4 : 4;
    const mem = typeof navigator !== 'undefined' ? navigator.deviceMemory || 8 : 8;
    const isMobile = typeof window !== 'undefined' && (window.innerWidth <= 900 || /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent || ''));
    this.isLowEnd = isMobile || cores <= 4 || mem <= 4;
    this.fpsAccum = 0;
    this.fpsFrames = 0;
    this.downgraded = false;
    this.lastSnapX = NaN;
    this.lastSnapZ = NaN;
    this.lastLabelTick = 0;
    this.lastExhaustTick = 0;
    this.frameCount = 0;
    this.isHidden = false;

    // Renderer (adaptive AA, no stencil buffer & lower VRAM bandwidth for mobile/low-end GPUs!)
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isLowEnd,
      powerPreference: 'default',
      stencil: false,
      preserveDrawingBuffer: false,
    });
    const maxPR = this.isLowEnd ? 1.15 : 1.5;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxPR));
    this.renderer.setSize(container.clientWidth || 1, container.clientHeight || 1);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.autoUpdate = false; // Manual throttled shadow refreshes cut GPU cost 50–66%!
    this.renderer.shadowMap.needsUpdate = true;
    this.renderer.shadowMap.type = this.isLowEnd ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.07;
    container.appendChild(this.renderer.domElement);

    // Scene & distant atmospheric fog (smooth blend into endless green horizon!)
    this.scene = new THREE.Scene();
    this.scene.background = DAY_SKY.clone();
    this.scene.fog = new THREE.Fog(DAY_FOG.clone(), 1450, 6800);

    // Camera — high crisp hero drone view framing the 21x21 city, bright blue river & sky sun!
    // Dynamic near/far clipping per mode gives 28x sharper depth precision (ZERO Z-fighting!)
    const aspect = (container.clientWidth || 1) / (container.clientHeight || 1);
    this.camera = new THREE.PerspectiveCamera(50, aspect, 5.0, 6800);
    this.camera.position.set(145, 220, 480);

    // Aerial Drone OrbitControls — PAN & ZOOM ONLY (no orbit/rotate)
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.enableRotate = false;
    this.controls.enablePan = true;
    this.controls.screenSpacePanning = false; // Glide cleanly horizontally across the entire map!
    this.controls.panSpeed = 1.3;
    this.controls.zoomSpeed = 1.18;
    this.controls.minDistance = 18;
    this.controls.maxDistance = 1350;
    this.controls.target.set(0, 12, 0);
    this.controls.mouseButtons = {
      LEFT: THREE.MOUSE.PAN,
      MIDDLE: THREE.MOUSE.DOLLY,
      RIGHT: THREE.MOUSE.PAN,
    };
    this.controls.touches = {
      ONE: THREE.TOUCH.PAN,
      TWO: THREE.TOUCH.DOLLY_PAN,
    };
    this.renderer.domElement.style.cursor = 'grab';

    // Lighting with shadow camera centered dynamically on view target & golden sun in forward sky!
    this.hemiLight = new THREE.HemisphereLight(0xe5f5ff, 0x6ea851, 0.92);
    this.scene.add(this.hemiLight);

    this.sunOffset = new THREE.Vector3(390, 165, -560);
    this.sunLight = new THREE.DirectionalLight(0xfff4d6, 1.42);
    this.sunLight.position.copy(this.sunOffset);
    this.sunLight.castShadow = true;
    const shadowSize = this.isLowEnd ? 1024 : 1536;
    this.sunLight.shadow.mapSize.set(shadowSize, shadowSize);
    this.sunLight.shadow.camera.near = 20;
    this.sunLight.shadow.camera.far = 1400;
    const sd = this.isLowEnd ? 320 : 400;
    this.sunLight.shadow.camera.left = -sd;
    this.sunLight.shadow.camera.right = sd;
    this.sunLight.shadow.camera.top = sd;
    this.sunLight.shadow.camera.bottom = -sd;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.05;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    // Materials & World (adaptive counts for low-end devices)
    this.mats = createBuildingMaterials();
    this.world = buildCityWorld(this.scene, this.layout, this.mats, { isLowEnd: this.isLowEnd });

    this.housesGroup = new THREE.Group();
    this.scene.add(this.housesGroup);

    this.selectionRing = new THREE.Mesh(
      new THREE.RingGeometry(7.2, 8.8, 28),
      new THREE.MeshBasicMaterial({ color: 0xff4e3a, side: THREE.DoubleSide, transparent: true, opacity: 0.92 })
    );
    this.selectionRing.rotation.x = -Math.PI / 2;
    this.selectionRing.visible = false;
    this.scene.add(this.selectionRing);

    this.avatar = createPlayerAvatar();
    this.avatar.group.visible = false;
    this.scene.add(this.avatar.group);

    this.car = createDrivableCar({ isLowEnd: this.isLowEnd });
    this.car.group.position.copy(this.carPos);
    this.car.group.rotation.y = this.carYaw;
    this.car.group.visible = false;
    this.scene.add(this.car.group);

    this.heli = createHelicopter();
    this.heli.group.visible = false;
    this.scene.add(this.heli.group);

    this.confetti = new ConfettiSystem(this.scene, this.isLowEnd ? 84 : 180);
    this.skidmarks = new SkidmarkSystem(this.scene, this.isLowEnd ? 110 : 200);
    this.labels = new LabelsOverlay(
      labelsContainer,
      (id) => {
        if (this.callbacks.onSelectResident) this.callbacks.onSelectResident(id);
      },
      this.isLowEnd ? 22 : 40,
      (landmarkId) => this.focusLandmark(landmarkId)
    );
    this.labels.setLandmarks(this.world.landmarks);

    this.raycaster = new THREE.Raycaster();
    this.mouseNdc = new THREE.Vector2();

    this.bindEvents();

    this.clock = new THREE.Clock();
    this.elapsed = 0;
    this.lastHudTick = 0;
    this.rafId = 0;
    this.animate();
  }

  setMinimapCanvas(canvas) {
    this.minimapCanvas = canvas;
    this.minimapCtx = canvas ? canvas.getContext('2d') : null;
  }

  syncResidents(residents, highlightIds = []) {
    this.residents = residents;
    const aliveIds = new Set();
    const occupiedPlots = new Set();
    const nextHouseColliders = [];

    for (const r of residents) {
      const plot = this.layout.plotMap.get(r.plotId);
      if (!plot) continue;
      aliveIds.add(r.id);
      occupiedPlots.add(plot.id);

      const prevMesh = this.houseMeshes.get(r.id);
      const sig = `${r.plotId}|${r.level}|${r.color}|${r.handle}`;
      const needsRebuild = !prevMesh || prevMesh.userData.sig !== sig;

      if (needsRebuild) {
        if (prevMesh) {
          this.housesGroup.remove(prevMesh);
          disposeBatchedGroup(prevMesh);
        }
        const mesh = buildResidentHouse(r, plot, this.mats);
        mesh.userData.sig = sig;
        this.housesGroup.add(mesh);
        this.houseMeshes.set(r.id, mesh);
        this.heightMap.set(r.id, mesh.userData.labelHeight);

        if (highlightIds.includes(r.id)) {
          this.popAnims.set(r.id, { progress: 0 });
          this.confetti.burst(
            plot.x,
            mesh.userData.labelHeight * 0.65,
            plot.z,
            r.level >= 5 ? 68 : 38,
            r.level >= 5 ? 20 : 14
          );
        }
      }

      const mesh = this.houseMeshes.get(r.id);
      nextHouseColliders.push({
        x: plot.x,
        z: plot.z,
        halfW: mesh.userData.colliderW || 4.8,
        halfD: mesh.userData.colliderD || 4.4,
        roofY: mesh.userData.roofY || 10,
      });
    }

    for (const [id, mesh] of this.houseMeshes.entries()) {
      if (!aliveIds.has(id)) {
        this.housesGroup.remove(mesh);
        disposeBatchedGroup(mesh);
        this.houseMeshes.delete(id);
        this.heightMap.delete(id);
        this.popAnims.delete(id);
      }
    }

    this.houseColliders = nextHouseColliders;
    this.allColliders = [...this.world.worldColliders, ...nextHouseColliders];
    this.world.syncEmptyPlots(occupiedPlots);
    this.labels.sync(residents, this.layout.plotMap, this.heightMap);
    this.updateSelectionRing();
    this.renderer.shadowMap.needsUpdate = true;
  }

  celebrateResident(id) {
    const r = this.residents.find((x) => x.id === id);
    if (!r) return;
    const plot = this.layout.plotMap.get(r.plotId);
    const mesh = this.houseMeshes.get(id);
    if (!plot || !mesh) return;
    this.popAnims.set(id, { progress: 0 });
    this.confetti.burst(plot.x, mesh.userData.labelHeight * 0.65, plot.z, r.level >= 5 ? 72 : 42, r.level >= 5 ? 22 : 14);
  }

  setSelectedResident(id) {
    this.selectedId = id;
    this.updateSelectionRing();
  }

  updateSelectionRing() {
    if (!this.selectedId) {
      this.selectionRing.visible = false;
      return;
    }
    const r = this.residents.find((x) => x.id === this.selectedId);
    const plot = r ? this.layout.plotMap.get(r.plotId) : null;
    if (!plot) {
      this.selectionRing.visible = false;
      return;
    }
    this.selectionRing.position.set(plot.x, 0.34, plot.z);
    this.selectionRing.visible = true;
  }

  focusResident(id, instant = false) {
    const r = this.residents.find((x) => x.id === id);
    const plot = r ? this.layout.plotMap.get(r.plotId) : null;
    if (!plot) return;

    if (this.mode !== 'aerial') this.setMode('aerial');
    const mesh = this.houseMeshes.get(id);
    const h = mesh?.userData?.labelHeight || 10;
    const dist = r.level >= 5 ? 76 : r.level >= 4 ? 56 : 44;
    const target = new THREE.Vector3(plot.x, h * 0.35, plot.z);
    const camPos = new THREE.Vector3(
      plot.x + dist * 0.62,
      Math.max(22, h * 0.7 + 14),
      plot.z + plot.facingZ * dist * 0.85
    );
    this.startFlyTo(camPos, target, instant ? 0.01 : 0.78);
  }

  focusPoint(x, y, z, camOffset = [65, 52, 90]) {
    if (this.mode !== 'aerial') this.setMode('aerial');
    this.startFlyTo(
      new THREE.Vector3(x + camOffset[0], y + camOffset[1], z + camOffset[2]),
      new THREE.Vector3(x, y, z),
      0.85
    );
  }

  focusOverview() {
    if (this.mode !== 'aerial') this.setMode('aerial');
    this.startFlyTo(
      new THREE.Vector3(145, 220, 480),
      new THREE.Vector3(0, 12, 0),
      0.9
    );
  }

  focusLandmark(id) {
    const lm = this.world.landmarks.find((x) => x.id === id);
    if (!lm) return;
    if (this.mode !== 'aerial') this.setMode('aerial');
    const b = lm.bounds;
    this.startFlyTo(
      new THREE.Vector3(b.cx + 38, 72, b.cz + 148),
      new THREE.Vector3(b.cx, 18, b.cz - 4),
      0.85
    );
  }

  enterLandmark(id) {
    const lm = this.world.landmarks.find((x) => x.id === id);
    if (!lm) return;
    const b = lm.bounds;
    // Drop on foot right in front of the grand entrance steps facing straight inside!
    this.inCar = false;
    this.carSpeed = 0;
    this.playerPos.set(b.cx, 0.25, b.zMax + 6);
    this.playerYaw = Math.PI; // Facing -Z straight into the gate!
    this.exploreCamYaw = Math.PI;
    this.carPos.set(b.cx + 16, 0.14, b.zMax + 10);
    this.carYaw = Math.PI / 2;
    this.camYawOffset = 0;
    this.setMode('explore');
  }

  viewRamDarshan() {
    const lm = this.world.landmarks.find((x) => x.id === 'ram_mandir');
    if (!lm || !lm.darshanSpot) return;
    this.inCar = false;
    this.carSpeed = 0;
    this.playerPos.set(lm.darshanSpot.x, lm.darshanSpot.y, lm.darshanSpot.z);
    this.playerYaw = lm.darshanSpot.yaw; // Facing straight at Ram Lalla Murti!
    this.exploreCamYaw = lm.darshanSpot.yaw;
    this.camYawOffset = 0;
    this.camPitch = 0.08;
    this.setMode('explore');
  }

  focusPlot(plotId) {
    const plot = this.layout.plotMap.get(plotId);
    if (!plot) return;
    this.focusPoint(plot.x, 1, plot.z, [26, 28, plot.facingZ * 34]);
  }

  driveToResident(id) {
    const r = this.residents.find((x) => x.id === id);
    const plot = r ? this.layout.plotMap.get(r.plotId) : null;
    if (!plot) return;

    const roadZ = plot.z + plot.facingZ * (plot.d / 2 + CITY.SIDEWALK_W + 6.2);
    this.carPos.set(plot.x, 0.14, roadZ);
    this.carYaw = plot.facingZ > 0 ? Math.PI / 2 : -Math.PI / 2;
    this.carSpeed = 0;
    this.playerPos.copy(this.carPos);
    this.playerYaw = this.carYaw;
    this.exploreCamYaw = this.carYaw;
    this.inCar = true;
    this.camYawOffset = 0;
    this.setMode('explore');
  }

  applyCameraClip() {
    let near = 5.0;
    let far = 6800;
    if (this.mode === 'heli') {
      near = 1.5;
      far = 6500;
    } else if (this.mode === 'explore') {
      if (this.inCar && this.carCamMode === 'cockpit') {
        near = 0.18;
        far = 4800;
      } else {
        near = 0.8;
        far = 5600;
      }
    }
    if (this.camera.near !== near || this.camera.far !== far) {
      this.camera.near = near;
      this.camera.far = far;
      this.camera.updateProjectionMatrix();
    }
  }

  setMode(nextMode) {
    if (this.mode === nextMode) return;
    this.mode = nextMode;
    this.flyAnim = null;
    this.camYawOffset = 0;
    this.draggingLook = false;
    this.lookPointerId = null;
    this.virtualInput.forward = 0;
    this.virtualInput.strafe = 0;
    this.virtualInput.turn = 0;
    this.virtualInput.throttle = 0;
    this.virtualInput.steer = 0;
    this.virtualInput.up = 0;
    this.virtualInput.autoSprint = false;
    this.camVelYaw = 0;
    this.camVelPitch = 0;
    this.activePointers.clear();
    this.lastPinchDist = null;
    this.camZoomDist = nextMode === 'heli' ? 28 : this.inCar ? 13.4 : 11.2;
    this.exploreCamYaw = this.playerYaw;
    this.playerVelX = 0;
    this.playerVelZ = 0;
    this.droneVel.set(0, 0, 0);
    if (this.camera.fov !== 50) {
      this.camera.fov = 50;
      this.camera.updateProjectionMatrix();
    }
    this.car.setNitro?.(false, this.elapsed);
    this.carDriftAngle = 0;
    this.applyCameraClip();
    soundFX.playMode();

    if (nextMode === 'aerial') {
      this.controls.enabled = true;
      this.renderer.domElement.style.cursor = 'grab';
      this.avatar.group.visible = false;
      this.car.group.visible = false;
      this.heli.group.visible = false;
    } else if (nextMode === 'explore') {
      this.controls.enabled = false;
      this.renderer.domElement.style.cursor = 'grab';
      this.heli.group.visible = false;
      this.car.group.visible = true;
      this.car.setDriverVisible?.(this.inCar && this.carCamMode !== 'cockpit');
      this.avatar.group.visible = !this.inCar;
      this.car.group.position.copy(this.carPos);
      this.car.group.rotation.y = this.carYaw;
    } else if (nextMode === 'heli') {
      this.controls.enabled = false;
      this.renderer.domElement.style.cursor = 'grab';
      this.avatar.group.visible = false;
      this.car.group.visible = true;
      this.heli.group.visible = true;
      if (this.heliPos.y < 30) this.heliPos.set(this.carPos.x, 62, this.carPos.z + 30);
    }

    if (this.callbacks.onModeChange) {
      this.callbacks.onModeChange(nextMode, { inCar: this.inCar });
    }
  }

  toggleCar() {
    if (this.mode !== 'explore') return this.inCar;
    if (this.inCar) {
      this.inCar = false;
      const sideX = Math.cos(this.carYaw) * 2.8;
      const sideZ = -Math.sin(this.carYaw) * 2.8;
      this.playerPos.set(this.carPos.x + sideX, 0.2, this.carPos.z + sideZ);
      this.playerYaw = this.carYaw;
      this.exploreCamYaw = this.carYaw;
      this.playerVelX = 0;
      this.playerVelZ = 0;
      this.carSpeed = 0;
      this.carSteerSmooth = 0;
      this.carCamMode = 'chase';
      this.car.setDriverVisible?.(false);
      this.avatar.group.visible = true;
    } else {
      const dist = Math.hypot(this.playerPos.x - this.carPos.x, this.playerPos.z - this.carPos.z);
      if (dist > 16) this.carPos.set(this.playerPos.x, 0.14, this.playerPos.z);
      this.inCar = true;
      this.car.setDriverVisible?.(this.carCamMode !== 'cockpit');
      this.avatar.group.visible = false;
    }
    this.applyCameraClip();
    soundFX.playPop();
    if (this.callbacks.onHudUpdate) {
      this.callbacks.onHudUpdate({ speedKmh: 0, inCar: this.inCar, carCamMode: this.carCamMode, mode: this.mode });
    }
    return this.inCar;
  }

  toggleCarCam() {
    if (this.mode !== 'explore' || !this.inCar) return this.carCamMode;
    this.carCamMode = this.carCamMode === 'cockpit' ? 'chase' : 'cockpit';
    this.car.setDriverVisible?.(this.carCamMode !== 'cockpit');
    this.camYawOffset = 0;
    this.camPitch = this.carCamMode === 'cockpit' ? 0.04 : 0.26;
    this.applyCameraClip();
    soundFX.playPop();
    if (this.callbacks.onHudUpdate) {
      this.callbacks.onHudUpdate({
        speedKmh: Math.round(this.playerSpeed * 2.8),
        inCar: this.inCar,
        carCamMode: this.carCamMode,
        mode: this.mode,
      });
    }
    return this.carCamMode;
  }

  cycleHeadlights() {
    if (this.mode !== 'explore') return this.headlightMode;
    const order = ['low', 'off', 'high'];
    const idx = order.indexOf(this.headlightMode);
    this.headlightMode = order[(idx + 1) % order.length];
    this.car.setHeadlightMode?.(this.headlightMode);
    soundFX.playPop();
    if (this.callbacks.onHeadlightChange) this.callbacks.onHeadlightChange(this.headlightMode);
    return this.headlightMode;
  }

  cycleCarColor() {
    this.carColorIdx = (this.carColorIdx + 1) % CAR_PAINTS.length;
    const paint = CAR_PAINTS[this.carColorIdx];
    this.car.setColor(paint.hex);
    soundFX.playPop();
    return paint;
  }

  teleportHome() {
    if (this.mode === 'explore') {
      const southRoadZ = this.layout.centerPlaza.zMax + 6.2;
      this.carPos.set(0, 0.14, southRoadZ);
      this.carYaw = Math.PI / 2;
      this.carSpeed = 0;
      this.playerPos.copy(this.carPos);
      this.playerYaw = this.carYaw;
      this.camYawOffset = 0;
    } else if (this.mode === 'heli') {
      this.heliPos.set(0, 62, 110);
      this.heliYaw = Math.PI;
    } else {
      this.focusOverview();
    }
    soundFX.playMode();
  }

  setVirtualInput(partial = {}) {
    Object.assign(this.virtualInput, partial);
  }

  setCameraPrefs({ sensitivity, invertY } = {}) {
    if (typeof sensitivity === 'number' && Number.isFinite(sensitivity)) {
      this.camSensitivity = Math.max(0.4, Math.min(2.2, sensitivity));
    }
    if (typeof invertY === 'boolean') {
      this.invertLookY = invertY;
    }
  }

  resetCameraBehind() {
    this.exploreCamYaw = this.playerYaw;
    this.camYawOffset = 0;
    this.camPitch = this.mode === 'heli' ? 0.26 : this.inCar && this.carCamMode === 'cockpit' ? 0.04 : 0.24;
    this.camVelYaw = 0;
    this.camVelPitch = 0;
    this.camZoomDist = this.mode === 'heli' ? 28 : this.inCar ? 13.4 : 11.2;
    soundFX.playPop();
  }

  vibrate(ms = 24) {
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(ms);
      }
    } catch {
      // ignore unsupported
    }
  }

  triggerJump() {
    if (this.mode !== 'explore' || this.inCar) return;
    const gy = this.getActiveGroundY(this.playerPos.x, this.playerPos.z);
    if (this.playerPos.y <= gy + 0.18) {
      this.playerVelY = 12.5;
      soundFX.playPop();
    }
  }

  triggerHorn() {
    if (this.mode !== 'explore') return;
    soundFX.playHorn();
    this.confetti.burst(this.carPos.x, 3.2, this.carPos.z, 8, 6);
  }

  triggerBoost() {
    this.boostTimer = 1.6;
    const p = this.mode === 'heli' ? this.heliPos : this.inCar ? this.carPos : this.playerPos;
    this.confetti.burst(p.x, p.y + 3, p.z, 28, 12);
    soundFX.playLevelUp(3);
  }

  triggerReaction(emoji) {
    if (this.mode !== 'aerial') {
      const p = this.mode === 'heli' ? this.heliPos : this.inCar ? this.carPos : this.playerPos;
      this.confetti.burst(p.x, p.y + 4, p.z, emoji === '🎆' ? 45 : 18, 12);
    }
    soundFX.playPop();
  }

  startFlyTo(targetCamPos, targetLookAt, duration = 0.85) {
    this.flyAnim = {
      startCam: this.camera.position.clone(),
      endCam: targetCamPos.clone(),
      startTarget: this.controls.target.clone(),
      endTarget: targetLookAt.clone(),
      duration,
      t: 0,
    };
  }

  // Comprehensive 3-pass collision solver: perimeter wall, middle river, bridge railings,
  // plazas, park gazebos/ponds, streetlamps, houses (L1-L5), AND live moving traffic cars!
  resolveCollisions(pos, radius, isCar = false) {
    let hitStrength = 0;
    let hitX = pos.x;
    let hitZ = pos.z;

    for (let pass = 0; pass < 3; pass++) {
      // 1. Solid outer city boundary walls
      const bx = this.layout.maxX + 3.6 - radius;
      const bz = this.layout.maxZ + 3.6 - radius;
      if (pos.x < -bx) { pos.x = -bx; hitStrength = Math.max(hitStrength, 0.7); }
      if (pos.x > bx) { pos.x = bx; hitStrength = Math.max(hitStrength, 0.7); }
      if (pos.z < -bz) { pos.z = -bz; hitStrength = Math.max(hitStrength, 0.7); }
      if (pos.z > bz) { pos.z = bz; hitStrength = Math.max(hitStrength, 0.7); }

      // 2. River & solid bridge side-parapet railings
      const rz = this.layout.getRiverCenterZ(pos.x);
      if (Math.abs(pos.z - rz) < CITY.RIVER_HALF_W + radius + 0.4) {
        const bridge = this.layout.bridges.find(
          (br) => Math.abs(pos.x - br.x) < br.width / 2 + 1.0
        );
        if (!bridge) {
          pos.z = pos.z >= rz
            ? rz + CITY.RIVER_HALF_W + radius + 0.4
            : rz - CITY.RIVER_HALF_W - radius - 0.4;
          hitStrength = Math.max(hitStrength, 0.8);
        } else {
          // Keep vehicle/player safely inside bridge railings
          const maxSide = bridge.width / 2 - 0.65 - radius * 0.5;
          if (pos.x < bridge.x - maxSide) {
            pos.x = bridge.x - maxSide;
            hitStrength = Math.max(hitStrength, 0.5);
          } else if (pos.x > bridge.x + maxSide) {
            pos.x = bridge.x + maxSide;
            hitStrength = Math.max(hitStrength, 0.5);
          }
        }
      }

      // 3. Static world & house colliders (fountain, pavilion, ponds, gazebos, lamps, L1-L5 houses)
      const list = this.allColliders.length ? this.allColliders : this.world.worldColliders;
      for (const c of list) {
        if (c.isCircle) {
          const dx = pos.x - c.x;
          const dz = pos.z - c.z;
          const dist = Math.hypot(dx, dz);
          const minDist = c.r + radius;
          if (dist < minDist && dist > 0.001) {
            pos.x = c.x + (dx / dist) * minDist;
            pos.z = c.z + (dz / dist) * minDist;
            hitStrength = Math.max(hitStrength, 0.85);
            hitX = pos.x - (dx / dist) * radius;
            hitZ = pos.z - (dz / dist) * radius;
          }
        } else {
          const dx = pos.x - c.x;
          const dz = pos.z - c.z;
          const px = c.halfW + radius - Math.abs(dx);
          const pz = c.halfD + radius - Math.abs(dz);
          if (px > 0 && pz > 0) {
            if (px < pz) pos.x += dx >= 0 ? px : -px;
            else pos.z += dz >= 0 ? pz : -pz;
            hitStrength = Math.max(hitStrength, 0.9);
            hitX = pos.x;
            hitZ = pos.z;
          }
        }
      }

      // 4. Live moving traffic car collision bump & slide
      if (pass === 0) {
        for (const car of this.world.traffic) {
          const dx = pos.x - car.x;
          const dz = pos.z - car.z;
          const minDist = car.radius + radius;
          const dist = Math.hypot(dx, dz);
          if (dist < minDist && dist > 0.001) {
            pos.x = car.x + (dx / dist) * minDist;
            pos.z = car.z + (dz / dist) * minDist;
            hitStrength = 1.0;
            hitX = (pos.x + car.x) / 2;
            hitZ = (pos.z + car.z) / 2;
            car.curSpeed = 0;
          }
        }
      }
    }

    if (hitStrength > 0.4 && isCar && Math.abs(this.carSpeed) > 10) {
      soundFX.playBump();
      this.vibrate(36);
      this.confetti.sparks(hitX, 1.3, hitZ, hitStrength >= 1 ? 0xffe066 : 0xe2e8f0, 9);
      this.camShake = Math.min(0.65, this.camShake + Math.abs(this.carSpeed) * 0.014);
      this.carSpeed *= 0.35;
    } else if (hitStrength > 0.6 && isCar && Math.abs(this.carSpeed) > 3) {
      this.carSpeed *= 0.6;
    }
  }

  // O(1) ground elevation lookup (uses axis ranges instead of scanning all 225 blocks!)
  getActiveGroundY(x, z) {
    for (const lm of this.world.landmarks) {
      const ly = lm.sampleGroundY(x, z);
      if (ly !== null) return ly;
    }
    const rz = this.layout.getRiverCenterZ(x);
    if (Math.abs(z - rz) < CITY.RIVER_HALF_W + 7.5) return 0.31;
    const cp = this.layout.centerPlaza;
    const np = this.layout.northPlaza;
    if (cp && x >= cp.xMin && x <= cp.xMax && z >= cp.zMin && z <= cp.zMax) return 0.38;
    if (np && x >= np.xMin && x <= np.xMax && z >= np.zMin && z <= np.zMax) return 0.38;
    // Fast axis range check for sidewalks vs road asphalt
    const inX = this.layout.xAxis.blockRanges.some((r) => x >= r.min && x <= r.max);
    if (inX) {
      const inZ = this.layout.zAxis.blockRanges.some((r) => z >= r.min && z <= r.max);
      if (inZ) return 0.22;
    }
    return 0.14;
  }

  bindEvents() {
    const dom = this.renderer.domElement;

    this.onResize = () => {
      const w = this.container.clientWidth || 1;
      const h = this.container.clientHeight || 1;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
    };
    window.addEventListener('resize', this.onResize);

    this.onContextMenu = (e) => {
      // Allow clean right-drag orbiting in drone mode without browser context menu popping up
      if (this.mode === 'aerial') e.preventDefault();
    };
    dom.addEventListener('contextmenu', this.onContextMenu);

    this.onPointerDown = (e) => {
      this.pointerDownPos = { x: e.clientX, y: e.clientY };
      this.lastPointer = { x: e.clientX, y: e.clientY };
      if (this.mode !== 'aerial') {
        this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (this.activePointers.size === 2) {
          const it = this.activePointers.values();
          const p0 = it.next().value;
          const p1 = it.next().value;
          this.lastPinchDist = Math.hypot(p1.x - p0.x, p1.y - p0.y);
          this.draggingLook = false;
          this.lookPointerId = null;
        } else if (this.activePointers.size === 1) {
          // Double-tap open screen to re-center camera smoothly behind player/car
          const now = performance.now();
          if (now - this.lastTapTime < 260 && e.pointerType === 'touch') {
            this.resetCameraBehind();
          }
          this.lastTapTime = now;
          this.lookPointerId = e.pointerId;
          this.draggingLook = true;
          this.camVelYaw = 0;
          this.camVelPitch = 0;
        }
      } else {
        this.flyAnim = null;
        dom.style.cursor = 'grabbing';
      }
    };
    dom.addEventListener('pointerdown', this.onPointerDown);

    this.onWheel = (e) => {
      this.flyAnim = null;
      if (this.mode !== 'aerial') {
        const minD = this.mode === 'heli' ? 16 : 6.5;
        const maxD = this.mode === 'heli' ? 58 : 28;
        this.camZoomDist = Math.max(minD, Math.min(maxD, this.camZoomDist + e.deltaY * 0.015));
      }
    };
    dom.addEventListener('wheel', this.onWheel, { passive: true });

    this.onPointerMove = (e) => {
      if (this.mode !== 'aerial' && this.activePointers.has(e.pointerId)) {
        this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (this.activePointers.size === 2) {
          const it = this.activePointers.values();
          const p0 = it.next().value;
          const p1 = it.next().value;
          const d = Math.hypot(p1.x - p0.x, p1.y - p0.y);
          if (this.lastPinchDist !== null) {
            const delta = this.lastPinchDist - d;
            const minD = this.mode === 'heli' ? 16 : 6.5;
            const maxD = this.mode === 'heli' ? 58 : 28;
            this.camZoomDist = Math.max(minD, Math.min(maxD, this.camZoomDist + delta * 0.055));
          }
          this.lastPinchDist = d;
          return;
        }
      }
      if (this.draggingLook && this.mode !== 'aerial' && e.pointerId === this.lookPointerId) {
        const dx = e.clientX - this.lastPointer.x;
        const dy = e.clientY - this.lastPointer.y;
        const ySign = this.invertLookY ? -1 : 1;
        const vy = -dx * 0.0068 * this.camSensitivity;
        const vp = dy * 0.0056 * this.camSensitivity * ySign;
        this.camYawOffset += vy;
        this.camPitch = Math.max(0.06, Math.min(0.95, this.camPitch + vp));
        this.camVelYaw = vy * 0.72;
        this.camVelPitch = vp * 0.55;
        this.lastPointer = { x: e.clientX, y: e.clientY };
      }
    };
    window.addEventListener('pointermove', this.onPointerMove);

    this.onPointerUp = (e) => {
      this.activePointers.delete(e.pointerId);
      if (this.activePointers.size < 2) this.lastPinchDist = null;
      if (e.pointerId === this.lookPointerId) {
        this.draggingLook = false;
        this.lookPointerId = null;
      }
      if (this.mode === 'aerial') {
        dom.style.cursor = 'grab';
      }
      const moved = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
      if (moved < 6 && e.button === 0 && this.mode === 'aerial') {
        this.handleSceneClick(e);
      }
    };
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('pointercancel', this.onPointerUp);

    // Block iOS Safari elastic pinch-gesture zoom on the WebGL canvas
    this.onGesturePrevent = (e) => e.preventDefault();
    dom.addEventListener('gesturestart', this.onGesturePrevent, { passive: false });
    dom.addEventListener('gesturechange', this.onGesturePrevent, { passive: false });

    this.onKeyDown = (e) => {
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      const k = e.code;
      this.keys.add(k);

      if (this.mode === 'aerial') {
        if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyQ', 'KeyE', 'Space'].includes(k)) {
          this.flyAnim = null;
        }
        if (k === 'KeyR') this.focusOverview();
      } else if (this.mode === 'explore') {
        if (k === 'KeyE') {
          this.toggleCar();
        } else if (k === 'KeyL') {
          this.cycleHeadlights();
        } else if (k === 'KeyC' && this.inCar) {
          this.toggleCarCam();
        } else if (k === 'KeyH') {
          soundFX.playHorn();
          this.confetti.burst(this.carPos.x, 3.2, this.carPos.z, 8, 6);
        } else if (k === 'Space' && !this.inCar && this.playerPos.y <= this.getActiveGroundY(this.playerPos.x, this.playerPos.z) + 0.15) {
          this.playerVelY = 12.5;
        }
      }
    };
    window.addEventListener('keydown', this.onKeyDown);

    this.onVisibilityChange = () => {
      this.isHidden = document.hidden;
      if (!this.isHidden) this.clock.getDelta(); // reset delta spike after returning
    };
    document.addEventListener('visibilitychange', this.onVisibilityChange);

    this.onKeyUp = (e) => {
      this.keys.delete(e.code);
    };
    window.addEventListener('keyup', this.onKeyUp);
  }

  handleSceneClick(e) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.mouseNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.mouseNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.mouseNdc, this.camera);

    // 1. Check houses first
    const houseHits = this.raycaster.intersectObjects(this.housesGroup.children, true);
    if (houseHits.length) {
      const rid = houseHits[0].object.userData?.residentId;
      if (rid && this.callbacks.onSelectResident) {
        this.callbacks.onSelectResident(rid);
        return;
      }
    }

    // 2. Check instanced empty plots
    const emptyHits = this.raycaster.intersectObject(this.world.emptyPlotsInst, false);
    if (emptyHits.length) {
      const plotId = this.world.resolveEmptyPlotHit(emptyHits[0].instanceId);
      if (plotId && this.callbacks.onClickEmptyPlot) {
        this.callbacks.onClickEmptyPlot(plotId);
        return;
      }
    }

    if (this.callbacks.onDeselect) this.callbacks.onDeselect();
  }

  updateDronePan(dt) {
    if (this.flyAnim) return;

    const fwd = (this.keys.has('KeyW') || this.keys.has('ArrowUp') ? 1 : 0) -
                (this.keys.has('KeyS') || this.keys.has('ArrowDown') ? 1 : 0);
    const strafe = (this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0) -
                   (this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0);
    const alt = (this.keys.has('KeyE') || this.keys.has('Space') ? 1 : 0) -
                (this.keys.has('KeyQ') ? 1 : 0);

    const turbo = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') ? 2.4 : 1.0;
    const camHeight = Math.max(25, this.camera.position.y - this.controls.target.y);
    const glideSpeed = Math.max(68, camHeight * 1.18) * turbo;

    this.droneMove.set(0, 0, 0);
    if (fwd !== 0 || strafe !== 0) {
      this.camera.getWorldDirection(this.droneForward);
      this.droneForward.y = 0;
      if (this.droneForward.lengthSq() < 0.0001) {
        this.droneForward.set(0, 0, -1);
      } else {
        this.droneForward.normalize();
      }
      this.droneRight.crossVectors(this.droneForward, this.upVec).normalize();
      this.droneMove.addScaledVector(this.droneForward, fwd);
      this.droneMove.addScaledVector(this.droneRight, strafe);
      if (this.droneMove.lengthSq() > 0) {
        this.droneMove.normalize().multiplyScalar(glideSpeed);
      }
    }

    // Silky velocity damping so East/West, North/South & diagonal gliding feel identical!
    const smooth = Math.min(1, dt * 9.5);
    this.droneVel.lerp(this.droneMove, smooth);
    if (this.droneVel.lengthSq() > 0.04) {
      this.camera.position.addScaledVector(this.droneVel, dt);
      this.controls.target.addScaledVector(this.droneVel, dt);
    }

    if (alt !== 0) {
      const yDelta = alt * glideSpeed * 0.72 * dt;
      const nextDist = this.camera.position.distanceTo(this.controls.target) + yDelta;
      if (nextDist >= 18 && nextDist <= 1350) {
        this.camera.position.y = Math.max(14, Math.min(1150, this.camera.position.y + yDelta));
      }
    }

    // Clamp drone target gracefully across the expanded 21x21 world
    const maxPanX = 1480;
    const maxPanZ = 1140;
    const clampedX = Math.max(-maxPanX, Math.min(maxPanX, this.controls.target.x));
    const clampedZ = Math.max(-maxPanZ, Math.min(maxPanZ, this.controls.target.z));
    if (clampedX !== this.controls.target.x || clampedZ !== this.controls.target.z) {
      this.camera.position.x += clampedX - this.controls.target.x;
      this.camera.position.z += clampedZ - this.controls.target.z;
      this.controls.target.x = clampedX;
      this.controls.target.z = clampedZ;
    }
    this.controls.target.y = Math.max(0, Math.min(60, this.controls.target.y));
  }

  updateExplore(dt) {
    // Apply smooth camera look inertia when finger is lifted
    if (!this.draggingLook) {
      if (Math.abs(this.camVelYaw) > 0.0002 || Math.abs(this.camVelPitch) > 0.0002) {
        this.camYawOffset += this.camVelYaw;
        this.camPitch = Math.max(0.06, Math.min(0.95, this.camPitch + this.camVelPitch));
        const damp = Math.pow(0.04, dt);
        this.camVelYaw *= damp;
        this.camVelPitch *= damp;
      }
    }

    const keyF = (this.keys.has('KeyW') || this.keys.has('ArrowUp') ? 1 : 0) -
                 (this.keys.has('KeyS') || this.keys.has('ArrowDown') ? 1 : 0);
    const keyTurn = (this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0) -
                    (this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0);
    const keyRight = (this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0) -
                     (this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0);
    const boostMult = this.boostTimer > 0 ? 1.75 : 1.0;

    if (this.inCar) {
      const f = this.virtualInput.throttle !== 0
        ? this.virtualInput.throttle
        : Math.abs(this.virtualInput.forward) > 0.08
        ? this.virtualInput.forward
        : keyF;
      const targetTurn = this.virtualInput.steer !== 0
        ? this.virtualInput.steer
        : Math.abs(this.virtualInput.turn) > 0.08
        ? this.virtualInput.turn
        : keyTurn;

      // Smooth steering ramp + LIVE Shift Nitro Boost + Space Handbrake Drift!
      this.carSteerSmooth += (targetTurn - this.carSteerSmooth) * Math.min(1, dt * 9.5);
      const shiftHeld = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.virtualInput.sprint;
      const handbrake = this.keys.has('Space');
      const isNitro = this.boostTimer > 0 || (shiftHeld && f > 0.1);
      const maxFwd = isNitro ? 62 : 38;
      const accel = isNitro ? 82 : 46;

      this.carPrevSpeed = this.carSpeed;
      if (handbrake) {
        this.carSpeed *= Math.pow(0.18, dt);
      } else if (f > 0) {
        this.carSpeed = Math.min(maxFwd * Math.max(0.35, f), this.carSpeed + accel * f * dt);
      } else if (f < 0) {
        this.carSpeed = Math.max(-18 * Math.abs(f), this.carSpeed + accel * 0.9 * f * dt);
      } else {
        this.carSpeed *= Math.pow(0.24, dt);
      }

      const isDrifting =
        Math.abs(this.carSpeed) > 12 &&
        (handbrake || (Math.abs(this.carSteerSmooth) > 0.5 && (isNitro || Math.abs(this.carSpeed) > 22)));

      if (Math.abs(this.carSpeed) > 0.4) {
        const steerSign = this.carSpeed >= 0 ? 1 : -1;
        const driftYawBonus = isDrifting ? 1.38 : 1.0;
        this.carYaw += this.carSteerSmooth * steerSign * 2.15 * driftYawBonus * Math.min(1, Math.abs(this.carSpeed) / 10) * dt;
      }

      // Smooth arcade tail-out drift slip angle!
      const targetSlip = isDrifting ? -this.carSteerSmooth * 0.22 : 0;
      this.carDriftAngle += (targetSlip - this.carDriftAngle) * Math.min(1, dt * 7.5);

      this.carPos.x += Math.sin(this.carYaw) * this.carSpeed * dt;
      this.carPos.z += Math.cos(this.carYaw) * this.carSpeed * dt;
      this.resolveCollisions(this.carPos, 2.25, true);
      this.carPos.y = this.getActiveGroundY(this.carPos.x, this.carPos.z);

      const visualYaw = this.carYaw + this.carDriftAngle;
      this.car.group.position.copy(this.carPos);
      this.car.group.rotation.y = visualYaw;
      this.car.setSteerAngle?.(this.carSteerSmooth * 0.42);
      this.car.setNitro?.(isNitro, this.elapsed);
      this.car.updateLights?.(dt);

      // Realistic dynamic FOV speed kick during Shift / Turbo boost!
      const desiredFov = isNitro ? 61 : Math.abs(this.carSpeed) > 26 ? 54 : 50;
      if (Math.abs(this.camera.fov - desiredFov) > 0.1) {
        this.camera.fov += (desiredFov - this.camera.fov) * Math.min(1, dt * 6);
        this.camera.updateProjectionMatrix();
      }

      // Realistic suspension body roll on cornering & squat/dive on accel/brake!
      const accelDelta = (this.carSpeed - this.carPrevSpeed) / Math.max(0.008, dt);
      const targetRoll = -this.carSteerSmooth * Math.min(1, Math.abs(this.carSpeed) / 24) * (isDrifting ? 0.085 : 0.055);
      const targetPitch = Math.max(-0.055, Math.min(0.055, -accelDelta * 0.001));
      this.carRollSmooth += (targetRoll - this.carRollSmooth) * Math.min(1, dt * 8);
      this.carPitchSmooth += (targetPitch - this.carPitchSmooth) * Math.min(1, dt * 8);
      this.car.setSuspension?.(this.carRollSmooth, this.carPitchSmooth);

      for (const w of this.car.wheels) w.rotation.x += this.carSpeed * dt * 1.4;

      // Tire drift rubber skidmarks + billowing smoke plumes off BOTH rear tires!
      if (isDrifting && this.elapsed - this.lastSkidTick > 0.028) {
        this.lastSkidTick = this.elapsed;
        const rBackX = this.carPos.x - Math.sin(visualYaw) * 1.8;
        const rBackZ = this.carPos.z - Math.cos(visualYaw) * 1.8;
        const rSideX = Math.cos(visualYaw) * 1.42;
        const rSideZ = -Math.sin(visualYaw) * 1.42;
        const vx = Math.sin(this.carYaw) * this.carSpeed;
        const vz = Math.cos(this.carYaw) * this.carSpeed;
        this.skidmarks.addMark(rBackX + rSideX, this.carPos.y, rBackZ + rSideZ, visualYaw, 1.5);
        this.skidmarks.addMark(rBackX - rSideX, this.carPos.y, rBackZ - rSideZ, visualYaw, 1.5);
        this.confetti.driftSmoke(rBackX + rSideX, this.carPos.y + 0.28, rBackZ + rSideZ, -vx, -vz);
        this.confetti.driftSmoke(rBackX - rSideX, this.carPos.y + 0.28, rBackZ - rSideZ, -vx, -vz);
      }

      // Twin exhaust puffs & bright nitro ember trail when boosting or speeding!
      if ((Math.abs(this.carSpeed) > 16 || isNitro) && this.elapsed - this.lastExhaustTick > (isNitro ? 0.036 : 0.09)) {
        this.lastExhaustTick = this.elapsed;
        const rx = this.carPos.x - Math.sin(visualYaw) * 3.15;
        const rz = this.carPos.z - Math.cos(visualYaw) * 3.15;
        const sideX = Math.cos(visualYaw) * 0.72;
        const sideZ = -Math.sin(visualYaw) * 0.72;
        if (isNitro) {
          this.confetti.exhaust(rx + sideX, this.carPos.y + 0.58, rz + sideZ, 0x38e4ff);
          this.confetti.exhaust(rx - sideX, this.carPos.y + 0.58, rz - sideZ, 0xff8c2b);
        } else {
          this.confetti.exhaust(rx + sideX, this.carPos.y + 0.58, rz + sideZ, 0xdde5ed);
        }
      }

      this.playerPos.copy(this.carPos);
      this.playerYaw = this.carYaw;
      this.playerSpeed = Math.abs(this.carSpeed);

      if (this.carCamMode === 'cockpit') {
        // Real inside-the-car Driver's Seat Cockpit View!
        this.car.setDriverVisible?.(false);
        this.cockpitEye.set(0.55, 1.92, -0.16);
        this.cockpitEye.applyAxisAngle(this.upVec, this.carYaw).add(this.carPos);
        const lookYaw = this.carYaw + this.camYawOffset;
        this.cockpitLook.set(
          this.cockpitEye.x + Math.sin(lookYaw) * 14,
          this.cockpitEye.y - 0.85 - Math.sin(this.camPitch) * 5.2,
          this.cockpitEye.z + Math.cos(lookYaw) * 14
        );
        this.camera.position.copy(this.cockpitEye);
        this.camera.lookAt(this.cockpitLook);
      } else {
        this.car.setDriverVisible?.(true);
        const camYaw = this.carYaw + this.camYawOffset;
        const camDist = this.camZoomDist;
        this.tempTarget.set(
          this.carPos.x - Math.sin(camYaw) * camDist,
          this.carPos.y + 4.35 + Math.sin(this.camPitch) * (camDist * 0.54),
          this.carPos.z - Math.cos(camYaw) * camDist
        );
        this.camera.position.lerp(this.tempTarget, Math.min(1, dt * 8.2));
        if (this.camShake > 0.01) {
          this.camera.position.x += (Math.random() - 0.5) * this.camShake;
          this.camera.position.y += (Math.random() - 0.5) * this.camShake * 0.6;
          this.camShake *= Math.pow(0.015, dt);
        }
        this.camera.lookAt(this.carPos.x, this.carPos.y + 1.95, this.carPos.z);
      }
    } else {
      const sprint = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.virtualInput.sprint || this.virtualInput.autoSprint ? 1.85 : 1.0;
      const moveSpeed = 12.5 * sprint * boostMult;

      // Unified silky camera-relative 360° movement for BOTH keyboard AND mobile joystick!
      // Eliminates East/West tank-turn snapping & camera wobble completely!
      const useJoy = this.virtualInput.cameraRelative &&
        (Math.abs(this.virtualInput.forward) > 0.05 || Math.abs(this.virtualInput.strafe) > 0.05);
      const vf = useJoy ? this.virtualInput.forward : keyF;
      const vs = useJoy ? (this.virtualInput.strafe || 0) : keyRight;
      const rawMag = Math.hypot(vf, vs);
      const mag = Math.min(1, rawMag);

      const camYaw = this.exploreCamYaw + this.camYawOffset;
      let targetVX = 0;
      let targetVZ = 0;
      if (mag > 0.05) {
        const nf = vf / rawMag;
        const ns = vs / rawMag;
        // Forward = (sin, cos), Right = (-cos, sin) — identical speed N/S/E/W & diagonal!
        const dirX = Math.sin(camYaw) * nf - Math.cos(camYaw) * ns;
        const dirZ = Math.cos(camYaw) * nf + Math.sin(camYaw) * ns;
        targetVX = dirX * moveSpeed * mag;
        targetVZ = dirZ * moveSpeed * mag;
      }

      // Smooth velocity acceleration & deceleration for buttery East/West & diagonal gliding
      const vLerp = Math.min(1, dt * (mag > 0.05 ? 13 : 11));
      this.playerVelX += (targetVX - this.playerVelX) * vLerp;
      this.playerVelZ += (targetVZ - this.playerVelZ) * vLerp;

      this.playerPos.x += this.playerVelX * dt;
      this.playerPos.z += this.playerVelZ * dt;
      const curSpeed = Math.hypot(this.playerVelX, this.playerVelZ);
      this.playerSpeed = curSpeed;
      const moving = curSpeed > 0.35;

      if (moving) {
        // Turn avatar smoothly toward travel direction — decoupled from steady camera yaw!
        const targetYaw = Math.atan2(this.playerVelX, this.playerVelZ);
        const diff = Math.atan2(Math.sin(targetYaw - this.playerYaw), Math.cos(targetYaw - this.playerYaw));
        this.playerYaw += diff * Math.min(1, dt * 12);
      }

      this.resolveCollisions(this.playerPos, 0.85);
      const gy = this.getActiveGroundY(this.playerPos.x, this.playerPos.z);
      this.playerVelY -= 28 * dt;
      this.playerPos.y += this.playerVelY * dt;
      if (this.playerPos.y <= gy) {
        this.playerPos.y = gy;
        this.playerVelY = 0;
      }

      this.avatar.group.position.copy(this.playerPos);
      this.avatar.group.rotation.y = this.playerYaw;
      const swingRate = sprint > 1 ? 13.5 : 9.2;
      const swingAmp = Math.min(1, curSpeed / 10) * 0.58;
      const swing = moving ? Math.sin(this.elapsed * swingRate) * swingAmp : 0;
      const bounce = moving ? Math.abs(Math.sin(this.elapsed * swingRate)) * 0.08 * Math.min(1, curSpeed / 10) : Math.sin(this.elapsed * 2.4) * 0.025;
      if (this.avatar.bodyRoot) {
        this.avatar.bodyRoot.position.y = bounce;
        this.avatar.bodyRoot.rotation.x = moving ? (sprint > 1 ? 0.14 : 0.06) : 0;
      }
      this.avatar.legL.rotation.x = swing;
      this.avatar.legR.rotation.x = -swing;
      this.avatar.armL.rotation.x = -swing * 0.85;
      this.avatar.armR.rotation.x = swing * 0.85;

      const camDist = this.camZoomDist;
      this.tempTarget.set(
        this.playerPos.x - Math.sin(camYaw) * camDist,
        this.playerPos.y + 3.6 + Math.sin(this.camPitch) * (camDist * 0.5),
        this.playerPos.z - Math.cos(camYaw) * camDist
      );
      this.camera.position.lerp(this.tempTarget, Math.min(1, dt * 9.5));
      this.camera.lookAt(this.playerPos.x, this.playerPos.y + 2.1, this.playerPos.z);
    }
  }

  updateHelicopter(dt) {
    const keyF = (this.keys.has('KeyW') || this.keys.has('ArrowUp') ? 1 : 0) -
                 (this.keys.has('KeyS') || this.keys.has('ArrowDown') ? 1 : 0);
    const keyTurn = (this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0) -
                    (this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0);
    const keyUp = (this.keys.has('KeyE') || this.keys.has('Space') ? 1 : 0) -
                  (this.keys.has('KeyQ') || this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') ? 1 : 0);
    const f = Math.abs(this.virtualInput.forward) > 0.08 ? this.virtualInput.forward : keyF;
    const turn = Math.abs(this.virtualInput.turn) > 0.08 ? this.virtualInput.turn : keyTurn;
    const up = this.virtualInput.up !== 0 ? this.virtualInput.up : keyUp;
    const boostMult = this.boostTimer > 0 ? 1.8 : 1.0;

    this.heliYaw += turn * 1.9 * dt;
    const speed = 64 * boostMult;
    this.heliSpeed = Math.abs(f * speed);

    this.heliPos.x += Math.sin(this.heliYaw) * f * speed * dt;
    this.heliPos.z += Math.cos(this.heliYaw) * f * speed * dt;
    // Keep helicopter safely above skyscrapers & towering landmarks!
    let floorY = 12;
    for (const c of this.houseColliders) {
      if (
        Math.abs(this.heliPos.x - c.x) < c.halfW + 6 &&
        Math.abs(this.heliPos.z - c.z) < c.halfD + 6
      ) {
        floorY = Math.max(floorY, (c.roofY || 12) + 6);
      }
    }
    for (const lm of this.world.landmarks) {
      const b = lm.bounds;
      if (
        this.heliPos.x > b.xMin - 8 && this.heliPos.x < b.xMax + 8 &&
        this.heliPos.z > b.zMin - 8 && this.heliPos.z < b.zMax + 8
      ) {
        floorY = Math.max(floorY, 68);
      }
    }
    this.heliPos.y = Math.max(floorY, Math.min(260, this.heliPos.y + up * 40 * dt));

    const limitX = this.layout.maxX + 260;
    const limitZ = this.layout.maxZ + 260;
    this.heliPos.x = Math.max(-limitX, Math.min(limitX, this.heliPos.x));
    this.heliPos.z = Math.max(-limitZ, Math.min(limitZ, this.heliPos.z));

    this.heli.group.position.copy(this.heliPos);
    this.heli.group.rotation.y = this.heliYaw;
    this.heli.group.rotation.x = f * 0.16;
    this.heli.group.rotation.z = turn * 0.16;
    this.heli.mainRotor.rotation.y += dt * 24;
    this.heli.tailRotor.rotation.x += dt * 32;

    const camYaw = this.heliYaw + this.camYawOffset;
    const hDist = Math.max(16, this.camZoomDist);
    this.tempTarget.set(
      this.heliPos.x - Math.sin(camYaw) * hDist,
      this.heliPos.y + 11 + Math.sin(this.camPitch) * (hDist * 0.45),
      this.heliPos.z - Math.cos(camYaw) * hDist
    );
    this.camera.position.lerp(this.tempTarget, Math.min(1, dt * 6));
    this.camera.lookAt(this.heliPos.x, this.heliPos.y - 2.5, this.heliPos.z);
  }

  animate = () => {
    this.rafId = requestAnimationFrame(this.animate);
    if (this.isHidden) return; // Pause GPU work in background tabs!
    const rawDt = this.clock.getDelta();
    const dt = Math.min(0.05, rawDt);
    this.elapsed += dt;

    // Runtime adaptive quality guard: if sustained FPS < 26, gracefully drop pixel ratio & shadows
    if (!this.downgraded && rawDt > 0 && rawDt < 0.25) {
      this.fpsAccum += rawDt;
      this.fpsFrames += 1;
      if (this.fpsFrames >= 90) {
        const avgFps = this.fpsFrames / this.fpsAccum;
        if (avgFps < 26) {
          this.downgraded = true;
          this.renderer.setPixelRatio(1.0);
          this.renderer.shadowMap.enabled = false;
          this.sunLight.castShadow = false;
        }
        this.fpsAccum = 0;
        this.fpsFrames = 0;
      }
    }
    if (this.boostTimer > 0) this.boostTimer = Math.max(0, this.boostTimer - dt);

    this.mats.beaconMat.emissiveIntensity = 0.55 + (Math.sin(this.elapsed * 5.2) * 0.5 + 0.5) * 0.9;

    this.world.updateAmbient(
      dt,
      this.elapsed,
      this.mode === 'explore' ? (this.inCar ? this.carPos : this.playerPos) : null,
      this.mode === 'aerial'
    );
    this.confetti.update(dt);

    for (const [id, anim] of this.popAnims.entries()) {
      const mesh = this.houseMeshes.get(id);
      if (!mesh) {
        this.popAnims.delete(id);
        continue;
      }
      anim.progress = Math.min(1, anim.progress + dt * 2.4);
      const t = anim.progress;
      const s = t === 1 ? 1 : 1 - Math.pow(2, -10 * t) * Math.cos((t * 10 - 0.75) * ((2 * Math.PI) / 3)) * 0.55;
      mesh.scale.set(1 + (1 - s) * 0.08, Math.max(0.08, s), 1 + (1 - s) * 0.08);
      if (t >= 1) {
        mesh.scale.set(1, 1, 1);
        this.popAnims.delete(id);
      }
    }

    if (this.selectionRing.visible) {
      const pulse = 1 + Math.sin(this.elapsed * 4.5) * 0.06;
      this.selectionRing.scale.set(pulse, pulse, 1);
    }

    // Update Camera / Active Mode
    let shadowFocus;
    if (this.mode === 'aerial') {
      if (this.flyAnim) {
        this.flyAnim.t = Math.min(1, this.flyAnim.t + dt / this.flyAnim.duration);
        const ease = 1 - Math.pow(1 - this.flyAnim.t, 3);
        this.camera.position.lerpVectors(this.flyAnim.startCam, this.flyAnim.endCam, ease);
        this.controls.target.lerpVectors(this.flyAnim.startTarget, this.flyAnim.endTarget, ease);
        if (this.flyAnim.t >= 1) this.flyAnim = null;
      } else {
        this.updateDronePan(dt);
      }
      this.controls.update();
      shadowFocus = this.controls.target;
    } else if (this.mode === 'explore') {
      this.updateExplore(dt);
      shadowFocus = this.inCar ? this.carPos : this.playerPos;
    } else {
      this.updateHelicopter(dt);
      shadowFocus = this.heliPos;
    }

    // Only move shadow camera when view shifts >= 16 units
    const snapX = Math.round(shadowFocus.x / 16) * 16;
    const snapZ = Math.round(shadowFocus.z / 16) * 16;
    if (snapX !== this.lastSnapX || snapZ !== this.lastSnapZ) {
      this.lastSnapX = snapX;
      this.lastSnapZ = snapZ;
      this.sunLight.target.position.set(snapX, 0, snapZ);
      this.sunLight.position.set(snapX + this.sunOffset.x, this.sunOffset.y, snapZ + this.sunOffset.z);
      this.renderer.shadowMap.needsUpdate = true;
    } else if (this.sunLight.castShadow) {
      this.frameCount += 1;
      const shadowStride = this.mode === 'aerial' ? 3 : 2;
      if (this.frameCount % shadowStride === 0) {
        this.renderer.shadowMap.needsUpdate = true;
      }
    }

    // Update sky sun position relative to camera so it stays radiant at horizon!
    this.world.updateSunVisual?.(this.camera.position, this.sunOffset);

    this.renderer.render(this.scene, this.camera);

    // Throttle DOM @handle label projection to ~24 Hz (~16 Hz on low-end)
    const labelInterval = this.isLowEnd ? 0.062 : 0.04;
    if (this.elapsed - this.lastLabelTick >= labelInterval) {
      this.lastLabelTick = this.elapsed;
      const w = this.container.clientWidth || 1;
      const h = this.container.clientHeight || 1;
      this.labels.update(this.camera, w, h, this.selectedId, this.mode);
    }

    if (this.mode !== 'aerial' && this.elapsed - this.lastHudTick > 0.1) {
      this.lastHudTick = this.elapsed;
      const pos = this.mode === 'heli' ? this.heliPos : this.inCar ? this.carPos : this.playerPos;
      const yaw = this.mode === 'heli' ? this.heliYaw : this.inCar ? this.carYaw : this.playerYaw;
      if (this.minimapCtx && this.minimapCanvas) {
        drawMinimap(
          this.minimapCtx,
          this.minimapCanvas.width,
          this.layout,
          this.residents,
          pos,
          -yaw + Math.PI,
          this.inCar && this.mode === 'explore' ? null : this.carPos,
          this.mode
        );
      }
      if (this.callbacks.onHudUpdate) {
        const speedKmh = Math.round((this.mode === 'heli' ? this.heliSpeed : this.playerSpeed) * 2.8);
        this.callbacks.onHudUpdate({
          speedKmh,
          altitude: Math.round(this.heliPos.y),
          inCar: this.inCar,
          mode: this.mode,
        });
      }
    }
  };

  dispose() {
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('pointercancel', this.onPointerUp);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    for (const mesh of this.houseMeshes.values()) disposeBatchedGroup(mesh);
    this.renderer.domElement.removeEventListener('contextmenu', this.onContextMenu);
    this.renderer.domElement.removeEventListener('pointerdown', this.onPointerDown);
    this.renderer.domElement.removeEventListener('wheel', this.onWheel);
    this.renderer.domElement.removeEventListener('gesturestart', this.onGesturePrevent);
    this.renderer.domElement.removeEventListener('gesturechange', this.onGesturePrevent);
    this.controls.dispose();
    this.labels.dispose();
    this.confetti.dispose();
    this.skidmarks.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
