import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { BufferGeometry, Group, Material, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, type Object3D } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/** Put on any group whose contents move, so <Merge> leaves that subtree alone. */
export const DYNAMIC = { dynamic: true } as const;

type Plain = MeshStandardMaterial | MeshBasicMaterial;

/** Materials that look identical can share one draw call, even if they are separate objects. */
function signature(m: Plain): string {
  const parts: unknown[] = [m.type, m.color.getHex(), m.opacity, m.transparent, m.side, m.toneMapped, m.depthWrite, m.vertexColors];
  if (m instanceof MeshStandardMaterial)
    parts.push(m.emissive.getHex(), m.emissiveIntensity, m.roughness, m.metalness, m.flatShading);
  return parts.join('|');
}

function mergeable(o: Object3D): o is Mesh {
  if (!(o instanceof Mesh) || (o as { isInstancedMesh?: boolean }).isInstancedMesh || Array.isArray(o.material)) return false;
  const m = o.material as Material;
  // only plain, untextured materials: shader materials often animate in local space
  if (!(m instanceof MeshStandardMaterial || m instanceof MeshBasicMaterial) || m.type === 'MeshPhysicalMaterial') return false;
  const std = m as MeshStandardMaterial;
  if (m.map || m.alphaMap || std.emissiveMap || std.normalMap || m.onBeforeCompile !== Material.prototype.onBeforeCompile) return false;
  return !!o.geometry.getAttribute('position');
}

/**
 * Bakes the static meshes inside it into one mesh per material, cutting draw calls.
 * The originals stay in the scene graph, hidden, so React still owns them and pointer
 * events still hit them (three's raycaster ignores visibility); the merged meshes only draw.
 * Subtrees marked with userData DYNAMIC, or with matrixAutoUpdate off (drei Float), are skipped.
 */
export function Merge({ children }: { children: ReactNode }) {
  const root = useRef<Group>(null);

  useLayoutEffect(() => {
    const g = root.current;
    if (!g) return;
    g.updateWorldMatrix(true, true);
    const toLocal = new Matrix4().copy(g.matrixWorld).invert();
    const buckets = new Map<string, { material: Plain; sources: Mesh[] }>();

    const visit = (o: Object3D) => {
      if (o !== g && (o.userData.dynamic || !o.matrixAutoUpdate)) return;
      if (mergeable(o) && o.visible) {
        const material = o.material as Plain;
        const key = `${signature(material)}|${o.castShadow}|${o.receiveShadow}`;
        const bucket = buckets.get(key) ?? { material, sources: [] };
        bucket.sources.push(o);
        buckets.set(key, bucket);
      }
      o.children.forEach(visit);
    };
    visit(g);

    const made: Mesh[] = [];
    const hidden: Mesh[] = [];
    const m = new Matrix4();
    for (const { material, sources } of buckets.values()) {
      if (sources.length < 2) continue;
      const geos: BufferGeometry[] = [];
      const used: Mesh[] = [];
      for (const s of sources) {
        m.multiplyMatrices(toLocal, s.matrixWorld);
        if (m.determinant() < 0) continue; // a mirrored mesh would turn inside out
        const src = s.geometry.index ? s.geometry.toNonIndexed() : s.geometry.clone();
        const geo = new BufferGeometry();
        geo.setAttribute('position', src.getAttribute('position'));
        if (src.getAttribute('normal')) geo.setAttribute('normal', src.getAttribute('normal'));
        else geo.computeVertexNormals();
        geo.applyMatrix4(m);
        geos.push(geo);
        used.push(s);
        src.dispose();
      }
      if (geos.length < 2) continue;
      const merged = mergeGeometries(geos, false);
      geos.forEach((x) => x.dispose());
      if (!merged) continue;
      const mesh = new Mesh(merged, material);
      mesh.castShadow = used[0].castShadow;
      mesh.receiveShadow = used[0].receiveShadow;
      mesh.raycast = () => {};
      mesh.userData.merged = used.length;
      g.add(mesh);
      made.push(mesh);
      for (const s of used) {
        s.visible = false;
        hidden.push(s);
      }
    }

    return () => {
      for (const mesh of made) {
        g.remove(mesh);
        mesh.geometry.dispose();
      }
      for (const s of hidden) s.visible = true;
    };
  }, []);

  return <group ref={root}>{children}</group>;
}
