import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { PaperAudioEngine } from '../papercraft/audio.ts';
import {
  PaperMaterialLibrary,
  addEdgeLines,
  createScallopedRimFence,
} from '../papercraft/geometry.ts';
import { evaluatePageTurn, pageLeafArcPoint, Spring } from '../papercraft/motion.ts';
import { createPaperTextureBundle, PaperTextureBundle } from '../papercraft/textures.ts';
import { damp, PAPER_PALETTE } from '../papercraft/utils.ts';
import {
  CAMERA_PRESETS,
  CHAPTERS,
  CameraPresetId,
  STORY_DURATION_SEC,
  findChapterAtTime,
} from './chapters.ts';
import { SpreadController, buildAllSpreads } from './scenes.ts';

export interface BookEngineState {
  chapterIndex: number;
  timeSec: number;
  isPlaying: boolean;
  isTurning: boolean;
  manualFold: number; // 0 = folded flat, 1 = fully unfolded
  muted: boolean;
  cameraPreset: CameraPresetId;
  isSoftwareGl: boolean;
}

export interface BookEngineCallbacks {
  onStateChange: (state: BookEngineState) => void;
}

declare global {
  interface Window {
    __popupBook?: {
      getState: () => BookEngineState;
      goToChapter: (index: number, instant?: boolean) => void;
      setFold: (fold: number) => void;
      setPlaying: (playing: boolean) => void;
      setCameraPreset: (id: CameraPresetId) => void;
      setTurnPreview: (progress: number, fromIdx?: number, toIdx?: number) => void;
      setPreviewTime: (localSec: number) => void;
    };
  }
}

const BOOK_RADIUS = 5.65;
const TURN_DURATION_SEC = 1.65;
const LEAF_SEGMENTS_U = 18;
const LEAF_SEGMENTS_V = 12;

export class PopUpBookEngine {
  private readonly container: HTMLElement;
  private readonly callbacks: BookEngineCallbacks;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly controls: OrbitControls;
  private readonly isSoftwareGl: boolean;
  private readonly texBundle: PaperTextureBundle;
  private readonly mats: PaperMaterialLibrary;
  private readonly audio: PaperAudioEngine;

  // Lights
  private readonly keyLight: THREE.DirectionalLight;
  private readonly fillLight: THREE.DirectionalLight;
  private readonly rimLight: THREE.DirectionalLight;
  private readonly hemiLight: THREE.HemisphereLight;
  private readonly spotPool: THREE.SpotLight;
  private readonly envRT: THREE.WebGLRenderTarget;

  // Physical pop-up book base & curved turning leaf
  private readonly bookRoot: THREE.Group;
  private readonly turningLeafMesh: THREE.Mesh;
  private readonly turningLeafBaseZ: Float32Array;
  private readonly turningLeafBaseR: Float32Array;
  private readonly spreads: SpreadController[];

  // State & playback
  private state: BookEngineState = {
    chapterIndex: 0,
    timeSec: 0,
    isPlaying: false,
    isTurning: false,
    manualFold: 1,
    muted: false,
    cameraPreset: 'hero',
    isSoftwareGl: false,
  };

  private turnProgress = 0;
  private turnDirection: 1 | -1 = 1;
  private pendingChapterIndex = 0;
  private outgoingChapterIndex = 0;
  private foldSpring = new Spring(1, 70, 14);
  private lastEmitTime = 0;
  private rafId: number | null = null;
  private softwareTimeoutId: number | null = null;
  private disposed = false;
  private clockPrev = performance.now();
  private globalTime = 0;
  private userCameraOverride = false;
  private cameraTargetGoal = new THREE.Vector3(0, 1.95, -0.15);
  private cameraPosGoal = new THREE.Vector3(0.55, 5.15, 19.2);
  private readonly onResizeBound: () => void;
  private readonly onContextLostBound: (e: Event) => void;
  private readonly onContextRestoredBound: () => void;

  constructor(container: HTMLElement, callbacks: BookEngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
      alpha: false,
      preserveDrawingBuffer: true,
    });

    // Detect software WebGL strictly from renderer info (never UA sniffing)
    const gl = this.renderer.getContext();
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererStr = dbg
      ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL))
      : String(gl.getParameter(gl.RENDERER));
    this.isSoftwareGl = /swiftshader|llvmpipe|software/i.test(rendererStr);
    this.state.isSoftwareGl = this.isSoftwareGl;

    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.16;
    this.renderer.setClearColor(new THREE.Color(PAPER_PALETTE.voidBg), 1);
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const w = Math.max(1, container.clientWidth);
    const h = Math.max(1, container.clientHeight);
    this.renderer.setSize(w, h);
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(PAPER_PALETTE.voidBg);
    this.scene.fog = new THREE.FogExp2(PAPER_PALETTE.voidBg, 0.02);

    this.camera = new THREE.PerspectiveCamera(35, w / h, 0.2, 85);
    this.camera.position.set(0.55, 5.15, 19.2);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.06;
    this.controls.minDistance = 6.2;
    this.controls.maxDistance = 28.0;
    this.controls.maxPolarAngle = Math.PI * 0.48;
    this.controls.minPolarAngle = 0.14;
    this.controls.target.set(0, 1.95, -0.15);
    this.controls.addEventListener('start', () => {
      this.userCameraOverride = true;
    });
    this.controls.addEventListener('change', () => {
      if (this.isSoftwareGl) this.requestSingleRender();
    });

    const maxAniso = this.isSoftwareGl ? 1 : Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
    this.texBundle = createPaperTextureBundle(maxAniso);
    this.mats = new PaperMaterialLibrary(this.texBundle);
    this.audio = new PaperAudioEngine();

    // Procedural museum studio softbox environment map (warm left softbox + cool right bounce)
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color('#0B0704');
    const softbox = new THREE.Mesh(
      new THREE.PlaneGeometry(14, 10),
      new THREE.MeshBasicMaterial({ color: '#FFF4D8', side: THREE.DoubleSide }),
    );
    softbox.position.set(-10, 8, 5);
    softbox.lookAt(0, 0, 0);
    const coolBounce = new THREE.Mesh(
      new THREE.PlaneGeometry(12, 8),
      new THREE.MeshBasicMaterial({ color: '#4E6E82', side: THREE.DoubleSide }),
    );
    coolBounce.position.set(11, 3, 2);
    coolBounce.lookAt(0, 0, 0);
    const rimCard = new THREE.Mesh(
      new THREE.PlaneGeometry(14, 6),
      new THREE.MeshBasicMaterial({ color: '#F5E3C2', side: THREE.DoubleSide }),
    );
    rimCard.position.set(-2, 7, -11);
    rimCard.lookAt(0, 0, 0);
    envScene.add(softbox, coolBounce, rimCard);
    this.envRT = pmrem.fromScene(envScene, 0.04);
    this.scene.environment = this.envRT.texture;
    this.scene.environmentIntensity = 0.36;
    softbox.geometry.dispose();
    (softbox.material as THREE.Material).dispose();
    coolBounce.geometry.dispose();
    (coolBounce.material as THREE.Material).dispose();
    rimCard.geometry.dispose();
    (rimCard.material as THREE.Material).dispose();
    pmrem.dispose();

    // Museum theatrical raking chiaroscuro spotlighting (luminous alabaster highlights + velvety mahogany shadows!)
    this.hemiLight = new THREE.HemisphereLight('#FFF0D6', '#180E08', 0.28);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight('#FFF4DE', 4.25);
    this.keyLight.position.set(-12.5, 9.4, 5.8);
    this.keyLight.castShadow = !this.isSoftwareGl;
    if (!this.isSoftwareGl) {
      this.keyLight.shadow.mapSize.set(2048, 2048);
      this.keyLight.shadow.camera.near = 2;
      this.keyLight.shadow.camera.far = 34;
      const d = 8.8;
      this.keyLight.shadow.camera.left = -d;
      this.keyLight.shadow.camera.right = d;
      this.keyLight.shadow.camera.top = d;
      this.keyLight.shadow.camera.bottom = -d;
      this.keyLight.shadow.bias = -0.0004;
      this.keyLight.shadow.normalBias = 0.024;
      this.keyLight.shadow.radius = 2.6;
    }
    this.scene.add(this.keyLight);

    this.fillLight = new THREE.DirectionalLight('#6A96B0', 0.62);
    this.fillLight.position.set(11.0, 4.4, 3.6);
    this.scene.add(this.fillLight);

    this.rimLight = new THREE.DirectionalLight('#FFF8EC', 1.85);
    this.rimLight.position.set(-2.2, 8.2, -11.5);
    this.scene.add(this.rimLight);

    this.spotPool = new THREE.SpotLight('#FFF2D2', 44, 34, Math.PI * 0.25, 0.88, 1.3);
    this.spotPool.position.set(-2.8, 13.0, 4.6);
    this.spotPool.target.position.set(-0.3, 0.9, -0.2);
    this.scene.add(this.spotPool, this.spotPool.target);

    // Subtle dark-void pedestal surface fading seamlessly to black
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(46, 46),
      new THREE.MeshBasicMaterial({ map: this.texBundle.voidFloor }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.56;
    this.scene.add(floor);

    // Physical circular/oval ivory pop-up book base platter + stacked deckle leaves
    this.bookRoot = new THREE.Group();
    this.scene.add(this.bookRoot);
    this.buildPhysicalBookShell();

    // Curved deformable cardstock turning page leaf for seamless transitions
    const { mesh, baseR, baseZ } = this.buildTurningLeaf();
    this.turningLeafMesh = mesh;
    this.turningLeafBaseR = baseR;
    this.turningLeafBaseZ = baseZ;
    this.turningLeafMesh.visible = false;
    this.bookRoot.add(this.turningLeafMesh);

    // Build all 11 chapter spreads
    this.spreads = buildAllSpreads(this.mats);
    for (const sp of this.spreads) {
      sp.group.visible = false;
      this.bookRoot.add(sp.group);
    }

    // Check URL `?autostart=1` or `?chapter=N`
    const params = new URLSearchParams(window.location.search);
    const startChapParam = params.get('chapter');
    if (startChapParam !== null) {
      const idx = Math.max(0, Math.min(CHAPTERS.length - 1, parseInt(startChapParam, 10) - 1));
      if (!Number.isNaN(idx)) {
        this.state.chapterIndex = idx;
        this.state.timeSec = CHAPTERS[idx].start;
      }
    }
    this.spreads[this.state.chapterIndex].group.visible = true;
    this.spreads[this.state.chapterIndex].update(1, 0, 0);
    this.applyChapterLighting(this.state.chapterIndex, true);

    if (params.get('autostart') === '1') {
      this.state.isPlaying = true;
    }

    // Bind resize & WebGL context recovery
    this.onResizeBound = () => this.handleResize();
    this.onContextLostBound = (e) => {
      e.preventDefault();
      if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    };
    this.onContextRestoredBound = () => {
      this.requestSingleRender();
    };
    window.addEventListener('resize', this.onResizeBound);
    this.renderer.domElement.addEventListener('webglcontextlost', this.onContextLostBound);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.onContextRestoredBound);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.exposeDebugHook();
    this.syncBodyAttributes();
    this.emitState(true);
    this.requestSingleRender();
    this.scheduleNextFrame();
  }

  private buildPhysicalBookShell(): void {
    // 1. Clean wide ivory outer display plate extending smoothly past the scalloped rim (matching reference.jpeg!)
    const outerRim = new THREE.Mesh(
      new THREE.CylinderGeometry(BOOK_RADIUS + 0.56, BOOK_RADIUS + 0.58, 0.08, 64),
      this.mats.paper('#E7D9BD', { roughness: 0.93 }),
    );
    outerRim.scale.set(1.13, 1, 0.89);
    outerRim.position.y = -0.45;
    outerRim.receiveShadow = true;
    this.bookRoot.add(outerRim);

    const cover = new THREE.Mesh(
      new THREE.CylinderGeometry(BOOK_RADIUS + 0.34, BOOK_RADIUS + 0.38, 0.14, 64),
      new THREE.MeshStandardMaterial({
        map: this.texBundle.clothCover,
        color: 0xffffff,
        roughness: 0.92,
        metalness: 0.04,
      }),
    );
    cover.scale.set(1.12, 1, 0.88);
    cover.position.y = -0.52;
    cover.receiveShadow = true;
    this.bookRoot.add(cover);

    // 2. Thick stacked cream deckle-edged book page block (cylinder with layered page lines)
    const sideMat = new THREE.MeshStandardMaterial({
      map: this.texBundle.stackedPages,
      color: 0xffffff,
      roughness: 0.94,
      metalness: 0,
    });
    const topMat = new THREE.MeshStandardMaterial({
      map: this.texBundle.baseFloor,
      bumpMap: this.texBundle.paperBump,
      bumpScale: 0.015,
      color: 0xffffff,
      roughness: 0.94,
      metalness: 0,
    });
    const pageBlock = new THREE.Mesh(
      new THREE.CylinderGeometry(BOOK_RADIUS, BOOK_RADIUS + 0.04, 0.42, 64),
      [sideMat, topMat, sideMat],
    );
    pageBlock.scale.set(1.1, 1, 0.86);
    pageBlock.position.y = -0.21;
    pageBlock.receiveShadow = true;
    this.bookRoot.add(pageBlock);

    // 3. Flush delicate antique-gold spine seam markers tucked softly on the stacked rim (no protruding square block!)
    for (const zSign of [-1, 1]) {
      const clasp = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.38, 0.03),
        this.mats.paper(PAPER_PALETTE.goldRibbon, { roughness: 0.65 }),
      );
      clasp.position.set(0, -0.22, zSign * (BOOK_RADIUS * 0.86 + 0.015));
      this.bookRoot.add(clasp);
    }

    // 4. Subtle scored spine crease seam strip bisecting the circular folio
    const creaseStrip = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.016, BOOK_RADIUS * 1.7),
      this.mats.paper(PAPER_PALETTE.deepCrease, { roughness: 0.96 }),
    );
    creaseStrip.position.set(0, 0.008, 0);
    creaseStrip.receiveShadow = true;
    this.bookRoot.add(creaseStrip);

    // 5. Iconic curved scalloped die-cut paper apron fence hugging the front/side rim!
    const fence = createScallopedRimFence(BOOK_RADIUS * 0.95, 0.42, this.mats);
    fence.scale.set(1.1, 1, 0.86);
    fence.position.y = 0.005;
    this.bookRoot.add(fence);

    // 6. Delicate raised inner cream lip frame anchoring the pop-up base
    const innerStep = new THREE.Mesh(
      new THREE.CylinderGeometry(BOOK_RADIUS * 0.89, BOOK_RADIUS * 0.91, 0.04, 56),
      this.mats.paper(PAPER_PALETTE.ivoryBright),
    );
    innerStep.scale.set(1.08, 1, 0.84);
    innerStep.position.y = 0.012;
    innerStep.receiveShadow = true;
    this.bookRoot.add(innerStep);
  }

  private buildTurningLeaf(): { mesh: THREE.Mesh; baseR: Float32Array; baseZ: Float32Array } {
    const geom = new THREE.BufferGeometry();
    const cols = LEAF_SEGMENTS_U + 1;
    const rows = LEAF_SEGMENTS_V + 1;
    const count = cols * rows;
    const positions = new Float32Array(count * 3);
    const uvs = new Float32Array(count * 2);
    const baseR = new Float32Array(count);
    const baseZ = new Float32Array(count);

    for (let iv = 0; iv < rows; iv++) {
      const v = iv / LEAF_SEGMENTS_V; // 0..1 front-to-back
      const nz = (v - 0.5) * 2; // -1..1
      const z = nz * (BOOK_RADIUS * 0.83);
      // Elliptical outer deckle edge profile matching the circular folio base!
      const maxX = BOOK_RADIUS * 1.08 * Math.sqrt(Math.max(0.02, 1 - nz * nz * 0.96));

      for (let iu = 0; iu < cols; iu++) {
        const u = iu / LEAF_SEGMENTS_U;
        const idx = iv * cols + iu;
        baseR[idx] = u * maxX;
        baseZ[idx] = z;
        positions[idx * 3] = u * maxX;
        positions[idx * 3 + 1] = 0.06;
        positions[idx * 3 + 2] = z;
        uvs[idx * 2] = u;
        uvs[idx * 2 + 1] = v;
      }
    }

    const indices: number[] = [];
    for (let iv = 0; iv < LEAF_SEGMENTS_V; iv++) {
      for (let iu = 0; iu < LEAF_SEGMENTS_U; iu++) {
        const a = iv * cols + iu;
        const b = a + 1;
        const c = (iv + 1) * cols + iu;
        const d = c + 1;
        indices.push(a, c, b, b, c, d);
      }
    }

    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geom.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geom.setIndex(indices);
    geom.computeVertexNormals();

    const mat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#EFE2C6'),
      map: this.texBundle.paperAlbedo,
      bumpMap: this.texBundle.paperBump,
      bumpScale: 0.018,
      roughness: 0.93,
      metalness: 0,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.94,
    });

    const mesh = new THREE.Mesh(geom, mat);
    mesh.castShadow = !this.isSoftwareGl;
    mesh.receiveShadow = true;
    return { mesh, baseR, baseZ };
  }

  private updateTurningLeafGeometry(angleRad: number, curl: number, opacity: number): void {
    const pos = this.turningLeafMesh.geometry.attributes.position as THREE.BufferAttribute;
    const cols = LEAF_SEGMENTS_U + 1;
    const rows = LEAF_SEGMENTS_V + 1;

    for (let iv = 0; iv < rows; iv++) {
      for (let iu = 0; iu < cols; iu++) {
        const u = iu / LEAF_SEGMENTS_U;
        const idx = iv * cols + iu;
        const radius = this.turningLeafBaseR[idx];
        const pt = pageLeafArcPoint(u, Math.max(0.01, radius), angleRad, curl * 1.45);
        // Slightly lower elliptical arc so mid-turn feels like a lush sweeping storybook page
        const gentleY = Math.max(0, pt.y) * 0.62;
        pos.setXYZ(idx, pt.x, 0.06 + gentleY, this.turningLeafBaseZ[idx]);
      }
    }
    pos.needsUpdate = true;
    this.turningLeafMesh.geometry.computeVertexNormals();
    (this.turningLeafMesh.material as THREE.MeshStandardMaterial).opacity = opacity * 0.92;
    this.turningLeafMesh.visible = opacity > 0.02;
  }

  private applyChapterLighting(index: number, instant = false): void {
    const ch = CHAPTERS[index];
    const targetKey = new THREE.Color(ch.keyColor);
    const targetFill = new THREE.Color(ch.fillColor);

    if (instant) {
      this.keyLight.color.copy(targetKey);
      this.keyLight.intensity = ch.keyIntensity * 1.48;
      this.fillLight.color.copy(targetFill);
      this.spotPool.intensity = 34 * ch.spotWarmth;
    } else {
      this.keyLight.color.lerp(targetKey, 0.08);
      this.keyLight.intensity = damp(this.keyLight.intensity, ch.keyIntensity * 1.48, 4, 0.016);
      this.fillLight.color.lerp(targetFill, 0.08);
      this.spotPool.intensity = damp(this.spotPool.intensity, 34 * ch.spotWarmth, 4, 0.016);
    }
  }

  private exposeDebugHook(): void {
    window.__popupBook = {
      getState: () => ({ ...this.state }),
      goToChapter: (idx: number, instant = false) => this.goToChapter(idx, instant),
      setFold: (f: number) => this.setManualFold(f),
      setPlaying: (p: boolean) => this.setPlaying(p),
      setCameraPreset: (id: CameraPresetId) => this.setCameraPreset(id),
      setTurnPreview: (progress: number, fromIdx = 0, toIdx = 1) => {
        const evalState = evaluatePageTurn(progress, toIdx >= fromIdx ? 1 : -1);
        this.spreads.forEach((sp) => (sp.group.visible = false));
        const activeIdx = evalState.showIncoming ? toIdx : fromIdx;
        const activeFold = evalState.showIncoming ? evalState.incomingFold : evalState.outgoingFold;
        const sp = this.spreads[activeIdx];
        sp.group.visible = true;
        sp.update(activeFold, 0, this.globalTime);
        this.updateTurningLeafGeometry(evalState.leafAngle, evalState.leafCurl, evalState.leafVisible);
        this.requestSingleRender();
      },
      setPreviewTime: (localSec: number) => {
        const ch = CHAPTERS[this.state.chapterIndex];
        const safeT = Math.max(0, localSec);
        this.globalTime = safeT;
        this.state.timeSec = ch.start + safeT;
        const sp = this.spreads[this.state.chapterIndex];
        sp.group.visible = true;
        sp.update(this.state.manualFold, safeT, safeT);
        this.emitState(true);
        this.requestSingleRender();
      },
    };
  }

  private syncBodyAttributes(): void {
    document.body.dataset.chapter = String(this.state.chapterIndex + 1);
    document.body.dataset.chapterId = CHAPTERS[this.state.chapterIndex].id;
    document.body.dataset.playing = String(this.state.isPlaying);
    document.body.dataset.turning = String(this.state.isTurning);
    document.body.dataset.fold = this.state.manualFold.toFixed(2);
  }

  private emitState(force = false): void {
    const now = performance.now();
    if (!force && now - this.lastEmitTime < 110) return;
    this.lastEmitTime = now;
    this.syncBodyAttributes();
    this.callbacks.onStateChange({ ...this.state });
  }

  private handleResize(): void {
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    if (this.isSoftwareGl) this.requestSingleRender();
  }

  private requestSingleRender(): void {
    if (this.disposed) return;
    this.renderer.render(this.scene, this.camera);
  }

  private ensureLoopRunning(): void {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      if (this.softwareTimeoutId === null && (this.state.isPlaying || this.state.isTurning)) {
        this.softwareTimeoutId = window.setTimeout(() => {
          this.softwareTimeoutId = null;
          if (!this.disposed) this.tick();
        }, 90);
      }
      return;
    }
    if (this.rafId === null) {
      this.rafId = requestAnimationFrame(() => {
        this.rafId = null;
        if (!this.disposed) this.tick();
      });
    }
  }

  private scheduleNextFrame(): void {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      if (this.state.isPlaying || this.state.isTurning) {
        this.softwareTimeoutId = window.setTimeout(() => {
          this.softwareTimeoutId = null;
          if (!this.disposed) this.tick();
        }, 90);
      }
    } else {
      this.rafId = requestAnimationFrame(() => {
        this.rafId = null;
        if (!this.disposed) this.tick();
      });
    }
  }

  private tick(): void {
    if (this.disposed) return;
    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - this.clockPrev) / 1000));
    this.clockPrev = now;
    this.globalTime += dt;

    // Smooth camera preset transitions unless user grabbed OrbitControls
    if (!this.userCameraOverride) {
      this.camera.position.x = damp(this.camera.position.x, this.cameraPosGoal.x, 4.5, dt);
      this.camera.position.y = damp(this.camera.position.y, this.cameraPosGoal.y, 4.5, dt);
      this.camera.position.z = damp(this.camera.position.z, this.cameraPosGoal.z, 4.5, dt);
      this.controls.target.x = damp(this.controls.target.x, this.cameraTargetGoal.x, 4.5, dt);
      this.controls.target.y = damp(this.controls.target.y, this.cameraTargetGoal.y, 4.5, dt);
      this.controls.target.z = damp(this.controls.target.z, this.cameraTargetGoal.z, 4.5, dt);
    }
    this.controls.update();

    // Storyboard playback advance
    if (this.state.isPlaying && !this.state.isTurning) {
      this.state.timeSec += dt;
      if (this.state.timeSec >= STORY_DURATION_SEC) {
        this.state.timeSec = STORY_DURATION_SEC;
        this.state.isPlaying = false;
        this.audio.stopScore();
      } else {
        const { chapter } = findChapterAtTime(this.state.timeSec);
        if (chapter.index !== this.state.chapterIndex) {
          this.beginTurn(chapter.index);
        }
      }
      this.emitState(false);
    }

    // Active seamless page-turn transition
    const manualF = this.foldSpring.step(this.state.manualFold, dt);
    if (this.state.isTurning) {
      this.turnProgress += this.isSoftwareGl ? 0.14 : dt / TURN_DURATION_SEC;
      const evalState = evaluatePageTurn(this.turnProgress, this.turnDirection);

      for (const sp of this.spreads) sp.group.visible = false;

      if (!evalState.showIncoming) {
        const outSp = this.spreads[this.outgoingChapterIndex];
        outSp.group.visible = true;
        outSp.update(evalState.outgoingFold * manualF, 0, this.globalTime);
      } else {
        const inSp = this.spreads[this.pendingChapterIndex];
        inSp.group.visible = true;
        inSp.update(evalState.incomingFold * manualF, 0, this.globalTime);
        this.applyChapterLighting(this.pendingChapterIndex);
      }

      this.updateTurningLeafGeometry(evalState.leafAngle, evalState.leafCurl, evalState.leafVisible);

      if (this.turnProgress >= 1) {
        this.state.isTurning = false;
        this.state.chapterIndex = this.pendingChapterIndex;
        this.turnProgress = 0;
        this.turningLeafMesh.visible = false;
        this.audio.playTabSnap();
        this.emitState(true);
      }
    } else {
      const ch = CHAPTERS[this.state.chapterIndex];
      const localTime = Math.max(0, this.state.timeSec - ch.start);
      for (let i = 0; i < this.spreads.length; i++) {
        const sp = this.spreads[i];
        if (i === this.state.chapterIndex) {
          sp.group.visible = true;
          sp.update(manualF, localTime, this.globalTime);
        } else {
          sp.group.visible = false;
        }
      }
      this.applyChapterLighting(this.state.chapterIndex);
    }

    // Subtle museum breathing sway of the book base only during active playback
    if (this.state.isPlaying && !this.userCameraOverride) {
      this.bookRoot.rotation.y = Math.sin(this.globalTime * 0.14) * 0.045;
    }

    this.renderer.render(this.scene, this.camera);
    this.scheduleNextFrame();
  }

  private beginTurn(targetIndex: number): void {
    const clamped = Math.max(0, Math.min(CHAPTERS.length - 1, targetIndex));
    if (clamped === this.state.chapterIndex && !this.state.isTurning) return;
    this.outgoingChapterIndex = this.state.chapterIndex;
    this.pendingChapterIndex = clamped;
    this.turnDirection = clamped > this.outgoingChapterIndex ? 1 : -1;
    this.turnProgress = 0;
    this.state.isTurning = true;
    this.audio.playPageTurn();
    this.emitState(true);
    this.ensureLoopRunning();
  }

  // ---- Public API ----

  togglePlay(): void {
    this.setPlaying(!this.state.isPlaying);
  }

  setPlaying(playing: boolean): void {
    this.state.isPlaying = playing;
    if (playing) {
      if (this.state.timeSec >= STORY_DURATION_SEC - 0.5) {
        this.state.timeSec = 0;
        this.goToChapter(0, true);
      }
      this.state.manualFold = 1;
      this.audio.startScore();
      this.ensureLoopRunning();
    } else {
      this.audio.stopScore();
    }
    this.emitState(true);
  }

  goToChapter(index: number, instant = false): void {
    const clamped = Math.max(0, Math.min(CHAPTERS.length - 1, index));
    this.state.timeSec = CHAPTERS[clamped].start;
    this.state.manualFold = 1;
    if (instant) {
      this.state.isTurning = false;
      this.turningLeafMesh.visible = false;
      this.state.chapterIndex = clamped;
      this.foldSpring.snap(1);
      this.spreads.forEach((sp, i) => {
        sp.group.visible = i === clamped;
        if (i === clamped) sp.update(1, 0, this.globalTime);
      });
      this.applyChapterLighting(clamped, true);
      this.emitState(true);
      this.requestSingleRender();
    } else {
      this.beginTurn(clamped);
    }
  }

  nextChapter(): void {
    if (this.state.chapterIndex < CHAPTERS.length - 1) {
      this.goToChapter(this.state.chapterIndex + 1);
    }
  }

  prevChapter(): void {
    if (this.state.chapterIndex > 0) {
      this.goToChapter(this.state.chapterIndex - 1);
    }
  }

  seekTo(timeSec: number): void {
    const clamped = Math.max(0, Math.min(STORY_DURATION_SEC, timeSec));
    this.state.timeSec = clamped;
    const { chapter } = findChapterAtTime(clamped);
    if (chapter.index !== this.state.chapterIndex) {
      this.goToChapter(chapter.index, true);
      this.state.timeSec = clamped;
    }
    this.emitState(true);
  }

  setManualFold(fold: number): void {
    this.state.manualFold = Math.max(0, Math.min(1, fold));
    if (this.isSoftwareGl) {
      this.foldSpring.snap(this.state.manualFold);
      const sp = this.spreads[this.state.chapterIndex];
      sp.update(this.state.manualFold, 0, this.globalTime);
      this.requestSingleRender();
    }
    this.emitState(true);
  }

  setCameraPreset(id: CameraPresetId): void {
    const preset = CAMERA_PRESETS.find((p) => p.id === id);
    if (!preset) return;
    this.state.cameraPreset = id;
    this.userCameraOverride = false;
    this.cameraPosGoal.set(...preset.position);
    this.cameraTargetGoal.set(...preset.target);
    if (this.isSoftwareGl) {
      this.camera.position.copy(this.cameraPosGoal);
      this.controls.target.copy(this.cameraTargetGoal);
      this.controls.update();
      this.requestSingleRender();
    }
    this.emitState(true);
  }

  toggleMute(): void {
    const next = !this.state.muted;
    this.state.muted = next;
    this.audio.setMuted(next);
    if (!next && this.state.isPlaying) {
      this.audio.startScore();
    }
    this.emitState(true);
  }

  dispose(): void {
    this.disposed = true;
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    if (this.softwareTimeoutId !== null) window.clearTimeout(this.softwareTimeoutId);
    window.removeEventListener('resize', this.onResizeBound);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onContextLostBound);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.onContextRestoredBound);

    this.audio.dispose();
    this.controls.dispose();
    for (const sp of this.spreads) sp.dispose();
    this.mats.dispose();
    this.texBundle.dispose();
    this.envRT.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
    delete window.__popupBook;
  }
}
