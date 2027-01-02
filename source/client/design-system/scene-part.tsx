import type { ReactNode } from 'react';
import type { BufferGeometry, Material } from 'three';
import { useEffect } from 'react';

export function SceneLights({ geometry, material, order }: ScenePartProps): ReactNode {
  useRelease(geometry, material);
  return (
    <points frustumCulled={false} renderOrder={order}>
      <primitive attach="geometry" object={geometry} />
      <primitive attach="material" object={material} />
    </points>
  );
}

export function SceneMesh({ geometry, material, order }: ScenePartProps): ReactNode {
  useRelease(geometry, material);
  return (
    <mesh frustumCulled={false} renderOrder={order}>
      <primitive attach="geometry" object={geometry} />
      <primitive attach="material" object={material} />
    </mesh>
  );
}

function useRelease(geometry: BufferGeometry, material: Material): void {
  useEffect(
    () => (): void => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );
}

type ScenePartProps = { geometry: BufferGeometry; material: Material; order: number };
