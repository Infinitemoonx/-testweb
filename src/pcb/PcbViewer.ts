import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { CSS2DRenderer, CSS2DObject } from 'three/examples/jsm/renderers/CSS2DRenderer.js';
import type {
  PcbSceneData,
  ComponentRecord,
  SolderMaskThemeId,
  LayerVisibility,
  DeveloperProfile,
} from '../types/pcb';
import { PcbBoardBuilder } from './PcbBoardBuilder';
import { Component3DFactory, ComponentMeshEntry } from './Component3DFactory';

export type CameraPreset = 'iso' | 'top' | 'bottom' | 'detail';

export class PcbViewer {
  private container: HTMLElement;
  private data: PcbSceneData;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private renderer: THREE.WebGLRenderer;
  private labelRenderer: CSS2DRenderer;
  private controls: OrbitControls;
  private boardBuilder: PcbBoardBuilder;
  private compFactory: Component3DFactory;

  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2();
  private pointerDownPos = new THREE.Vector2();

  private selectHighlight: THREE.Mesh;
  private hoverHighlight: THREE.Mesh;
  private pinGroup = new THREE.Group();
  private pinElements = new Map<string, HTMLElement>();

  private entryById = new Map<string, ComponentMeshEntry>();
  private selectedId: string | null = null;
  private hoveredId: string | null = null;

  private animTargetPos: THREE.Vector3 | null = null;
  private animTargetLook: THREE.Vector3 | null = null;
  private rafId = 0;

  private selectListeners = new Set<(comp: ComponentRecord | null) => void>();
  private hoverListeners = new Set<(comp: ComponentRecord | null) => void>();

  private visibility: LayerVisibility = {
    topCopper: true,
    topMask: true,
    topSilk: true,
    bottomCopper: true,
    bottomMask: true,
    bottomSilk: true,
    buildingPins: false,
  };
  private themeId: SolderMaskThemeId = 'black-enig';

  constructor(container: HTMLElement, data: PcbSceneData) {
    this.container = container;
    this.data = data;

    // 1. Scene & Studio Environment
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#0b0e14');

    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;

    this.camera = new THREE.PerspectiveCamera(40, w / h, 0.2, 600);
    this.camera.position.set(24, 110, 102);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(this.renderer.domElement);

    // 2. CSS2D Label Layer for Campus Landmarks
    this.labelRenderer = new CSS2DRenderer();
    this.labelRenderer.setSize(w, h);
    this.labelRenderer.domElement.style.position = 'absolute';
    this.labelRenderer.domElement.style.top = '0';
    this.labelRenderer.domElement.style.left = '0';
    this.labelRenderer.domElement.style.zIndex = '5';
    this.labelRenderer.domElement.style.pointerEvents = 'none';
    container.appendChild(this.labelRenderer.domElement);

    // Studio IBL for metallic gold & aluminum reflections
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const roomEnv = new RoomEnvironment();
    this.scene.environment = pmrem.fromScene(roomEnv, 0.04).texture;
    this.scene.environmentIntensity = 0.72;
    roomEnv.dispose();
    pmrem.dispose();

    // 3. Key & Rim Lights
    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 0.45);
    this.scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfffbeb, 1.55);
    keyLight.position.set(42, 75, 46);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.near = 10;
    keyLight.shadow.camera.far = 200;
    keyLight.shadow.camera.left = -55;
    keyLight.shadow.camera.right = 55;
    keyLight.shadow.camera.top = 40;
    keyLight.shadow.camera.bottom = -40;
    keyLight.shadow.bias = -0.0005;
    this.scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.55);
    rimLight.position.set(-48, -55, -38);
    this.scene.add(rimLight);

    // Subtle technical desk reference grid underneath
    const grid = new THREE.GridHelper(160, 32, 0x1e293b, 0x111827);
    grid.position.y = -12;
    this.scene.add(grid);

    // 4. OrbitControls
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.075;
    this.controls.minDistance = 8;
    this.controls.maxDistance = 240;
    this.controls.target.set(0, 0, 0);

    // Cancel automatic camera fly when user manually grabs controls
    this.controls.addEventListener('start', () => {
      this.animTargetPos = null;
      this.animTargetLook = null;
    });

    // 5. Build PCB Board & 3D Components
    this.boardBuilder = new PcbBoardBuilder(data);
    this.boardBuilder.updateAppearance(this.themeId, this.visibility);
    this.scene.add(this.boardBuilder.group);

    this.compFactory = new Component3DFactory(data);
    this.scene.add(this.compFactory.group);

    for (const entry of this.compFactory.entries) {
      this.entryById.set(entry.component.id, entry);
    }

    // 6. Highlight Rings & Building Pins
    this.selectHighlight = this.createHighlightBox(0x38bdf8, 0.9);
    this.hoverHighlight = this.createHighlightBox(0xfacc15, 0.65);
    this.scene.add(this.selectHighlight);
    this.scene.add(this.hoverHighlight);

    this.buildBuildingPins();
    this.pinGroup.visible = this.visibility.buildingPins;
    this.scene.add(this.pinGroup);

    // 7. Events & Render Loop
    this.bindEvents();
    this.animate();
  }

  private createHighlightBox(color: number, opacity: number): THREE.Mesh {
    const geo = new THREE.RingGeometry(0.78, 1.0, 32);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.visible = false;
    return mesh;
  }

  private buildBuildingPins(): void {
    const surfaceY = this.data.board.thickness * 0.5;
    for (const entry of this.compFactory.entries) {
      const comp = entry.component;
      if (!comp.isBuildingLabel) continue;

      const el = document.createElement('button');
      el.type = 'button';
      el.className = 'pcb-building-pin';
      el.textContent = comp.displayName;
      el.style.pointerEvents = 'auto';
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        this.focusComponent(comp.id, true);
      });

      const obj = new CSS2DObject(el);
      const h = entry.boundsSize[1];
      obj.position.set(comp.x, surfaceY + h + 0.85, -comp.y);
      this.pinGroup.add(obj);
      this.pinElements.set(comp.id, el);
    }
  }

  private positionHighlight(mesh: THREE.Mesh, entry: ComponentMeshEntry | null): void {
    if (!entry) {
      mesh.visible = false;
      return;
    }
    const { component, boundsSize } = entry;
    const isBottom = component.layer === 2;
    const surfaceY = this.data.board.thickness * 0.5 + 0.06;
    const r = Math.max(1.25, Math.hypot(boundsSize[0], boundsSize[2]) * 0.72);
    mesh.scale.set(r, 1, r);
    mesh.position.set(component.x, isBottom ? -surfaceY : surfaceY, -component.y);
    mesh.visible = true;
  }

  private bindEvents(): void {
    const dom = this.renderer.domElement;

    const updatePointer = (e: PointerEvent) => {
      const rect = dom.getBoundingClientRect();
      this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerMove = (e: PointerEvent) => {
      updatePointer(e);
      this.raycaster.setFromCamera(this.pointer, this.camera);
      const hits = this.raycaster.intersectObjects(this.compFactory.hitMeshes, false);
      const hitId = hits.length > 0 ? (hits[0].object.userData.componentId as string) : null;

      if (hitId !== this.hoveredId) {
        this.hoveredId = hitId;
        const entry = hitId ? this.entryById.get(hitId) ?? null : null;
        this.positionHighlight(this.hoverHighlight, entry);
        dom.style.cursor = hitId ? 'pointer' : 'grab';
        this.notifyHover(entry ? entry.component : null);
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      this.pointerDownPos.set(e.clientX, e.clientY);
    };

    const onPointerUp = (e: PointerEvent) => {
      const moved = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
      if (moved > 5 || e.button !== 0) return;

      updatePointer(e);
      this.raycaster.setFromCamera(this.pointer, this.camera);
      const hits = this.raycaster.intersectObjects(this.compFactory.hitMeshes, false);
      if (hits.length > 0) {
        const hitId = hits[0].object.userData.componentId as string;
        this.focusComponent(hitId, false);
      } else {
        this.clearSelection();
      }
    };

    const onResize = () => {
      const w = this.container.clientWidth || window.innerWidth;
      const h = this.container.clientHeight || window.innerHeight;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
      this.labelRenderer.setSize(w, h);
    };

    dom.addEventListener('pointermove', onPointerMove);
    dom.addEventListener('pointerdown', onPointerDown);
    dom.addEventListener('pointerup', onPointerUp);
    window.addEventListener('resize', onResize);

    // Store cleanup reference
    this.cleanupEvents = () => {
      dom.removeEventListener('pointermove', onPointerMove);
      dom.removeEventListener('pointerdown', onPointerDown);
      dom.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('resize', onResize);
    };
  }

  private cleanupEvents: () => void = () => {};

  private animate = (): void => {
    this.rafId = requestAnimationFrame(this.animate);

    if (this.animTargetPos && this.animTargetLook) {
      this.camera.position.lerp(this.animTargetPos, 0.16);
      this.controls.target.lerp(this.animTargetLook, 0.16);
      if (
        this.camera.position.distanceTo(this.animTargetPos) < 0.08 &&
        this.controls.target.distanceTo(this.animTargetLook) < 0.08
      ) {
        this.camera.position.copy(this.animTargetPos);
        this.controls.target.copy(this.animTargetLook);
        this.animTargetPos = null;
        this.animTargetLook = null;
      }
    }

    this.controls.update();
    this.renderer.render(this.scene, this.camera);
    this.labelRenderer.render(this.scene, this.camera);
  };

  // --- Public API for UI & Future Website Extensions ---

  public getComponents(): ComponentRecord[] {
    return this.data.components.filter((c) => c.isBuildingLabel);
  }

  public setTheme(themeId: SolderMaskThemeId): void {
    this.themeId = themeId;
    this.boardBuilder.updateAppearance(this.themeId, this.visibility);
  }

  public async setDeveloperProfile(profile: DeveloperProfile | null): Promise<void> {
    await this.boardBuilder.applyDeveloperProfile(profile, this.themeId, this.visibility);
  }

  public setVisibility(partial: Partial<LayerVisibility>): void {
    const prev = this.visibility;
    this.visibility = { ...prev, ...partial };

    this.pinGroup.visible = this.visibility.buildingPins;

    const surfaceChanged =
      prev.topCopper !== this.visibility.topCopper ||
      prev.topMask !== this.visibility.topMask ||
      prev.topSilk !== this.visibility.topSilk ||
      prev.bottomCopper !== this.visibility.bottomCopper ||
      prev.bottomMask !== this.visibility.bottomMask ||
      prev.bottomSilk !== this.visibility.bottomSilk;

    if (surfaceChanged) {
      this.boardBuilder.updateAppearance(this.themeId, this.visibility);
    }
  }

  public setCameraPreset(preset: CameraPreset): void {
    this.animTargetLook = new THREE.Vector3(0, 0, 0);
    if (preset === 'top') {
      this.animTargetPos = new THREE.Vector3(0, 162, 0.02);
    } else if (preset === 'bottom') {
      // Negative Z ensures +y_pcb points UP and text reads left-to-right when viewed from below
      this.animTargetPos = new THREE.Vector3(0, -162, -0.02);
    } else if (preset === 'detail') {
      this.animTargetPos = new THREE.Vector3(-24, 34, 34);
    } else {
      this.animTargetPos = new THREE.Vector3(24, 110, 102);
    }
  }

  public focusComponent(componentId: string, flyCamera = true): void {
    const entry = this.entryById.get(componentId) ?? null;
    this.selectedId = entry ? componentId : null;
    this.positionHighlight(this.selectHighlight, entry);

    for (const [id, el] of this.pinElements.entries()) {
      el.classList.toggle('is-active', id === this.selectedId);
    }

    if (entry && flyCamera) {
      const c = entry.component;
      const isBottom = c.layer === 2;
      const yOffset = isBottom ? -18 : 20;
      const zOffset = isBottom ? -12 : 16;
      this.animTargetLook = new THREE.Vector3(c.x, 0, -c.y);
      this.animTargetPos = new THREE.Vector3(c.x + 6, yOffset, -c.y + zOffset);
    }

    this.notifySelect(entry ? entry.component : null);
  }

  public clearSelection(): void {
    this.selectedId = null;
    this.positionHighlight(this.selectHighlight, null);
    for (const el of this.pinElements.values()) {
      el.classList.remove('is-active');
    }
    this.notifySelect(null);
  }

  public onSelect(cb: (comp: ComponentRecord | null) => void): () => void {
    this.selectListeners.add(cb);
    return () => this.selectListeners.delete(cb);
  }

  public onHover(cb: (comp: ComponentRecord | null) => void): () => void {
    this.hoverListeners.add(cb);
    return () => this.hoverListeners.delete(cb);
  }

  private notifySelect(comp: ComponentRecord | null): void {
    for (const cb of this.selectListeners) cb(comp);
  }

  private notifyHover(comp: ComponentRecord | null): void {
    for (const cb of this.hoverListeners) cb(comp);
  }

  public dispose(): void {
    cancelAnimationFrame(this.rafId);
    this.cleanupEvents();
    this.controls.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
    this.labelRenderer.domElement.remove();
  }
}
