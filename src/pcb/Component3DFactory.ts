import * as THREE from 'three';
import type { PcbSceneData, ComponentRecord } from '../types/pcb';

const DEG2RAD = Math.PI / 180;

export interface ComponentMeshEntry {
  component: ComponentRecord;
  group: THREE.Group;
  hitMesh: THREE.Mesh;
  boundsSize: [number, number, number];
}

/**
 * Builds interactive 3D hit targets on the board surface for labeled campus landmarks.
 * Physical SMD component bodies and top pads are omitted to keep the campus map clean.
 */
export class Component3DFactory {
  private data: PcbSceneData;
  public readonly group = new THREE.Group();
  public readonly entries: ComponentMeshEntry[] = [];
  public readonly hitMeshes: THREE.Mesh[] = [];

  constructor(data: PcbSceneData) {
    this.data = data;
    this.buildLandmarkTargets();
  }

  private buildLandmarkTargets(): void {
    const surfaceY = (this.data.board.thickness - 0.06) * 0.5 + 0.048;

    for (const comp of this.data.components) {
      if (!comp.isBuildingLabel) continue;

      const isBottom = comp.layer === 2;
      const compGroup = new THREE.Group();
      compGroup.name = `LANDMARK_${comp.id}_${comp.displayName}`;
      compGroup.position.set(comp.x, isBottom ? -surfaceY : surfaceY, -comp.y);
      compGroup.rotation.y = comp.rot * DEG2RAD;

      const boundsSize: [number, number, number] = [2.4, 0.5, 2.4];
      const hitGeo = new THREE.BoxGeometry(boundsSize[0], boundsSize[1], boundsSize[2]);
      const hitMat = new THREE.MeshBasicMaterial({ visible: false });
      const hitMesh = new THREE.Mesh(hitGeo, hitMat);
      hitMesh.position.y = boundsSize[1] * 0.5;
      hitMesh.userData.componentId = comp.id;
      compGroup.add(hitMesh);

      this.group.add(compGroup);
      this.hitMeshes.push(hitMesh);
      this.entries.push({
        component: comp,
        group: compGroup,
        hitMesh,
        boundsSize,
      });
    }
  }
}
