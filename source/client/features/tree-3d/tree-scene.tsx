import type { ReactNode } from 'react';
import type { OpenTree } from '#source/client/scenes/tree-3d/open-tree';
import { SceneCanvas, SceneFrames } from '#source/client/design-system/scene-canvas';
import { SceneLights, SceneMesh } from '#source/client/design-system/scene-part';
import { useMotionReduced } from '#source/client/design-system/use-screen';
import { treeSharpness } from '#source/client/scenes/tree-3d/open-tree';
import { runTree } from '#source/client/scenes/tree-3d/tree-flight';

enum PartOrder {
  BACKGROUND = 3,
  FOLIAGE = 2,
  GLOWS = 4,
  GROUND = 0,
  WOOD = 1,
}

export function TreeScene({ onFail, opened }: TreeSceneProps): ReactNode {
  const { background, foliage, glows, ground, wood } = opened.parts;
  const isStill = useMotionReduced();
  return (
    <SceneCanvas
      frames={isStill ? SceneFrames.ON_DEMAND : SceneFrames.ALWAYS}
      onFail={onFail}
      onFrame={runTree}
      onReady={(redraw) => {
        Object.assign(opened, { redraw });
      }}
      sharpness={treeSharpness}
    >
      <SceneMesh geometry={ground.geometry} material={ground.material} order={PartOrder.GROUND} />
      <SceneMesh geometry={wood.geometry} material={wood.material} order={PartOrder.WOOD} />
      <SceneMesh
        geometry={foliage.geometry}
        material={foliage.material}
        order={PartOrder.FOLIAGE}
      />
      <SceneMesh
        geometry={background.geometry}
        material={background.material}
        order={PartOrder.BACKGROUND}
      />
      <SceneLights geometry={glows.geometry} material={glows.material} order={PartOrder.GLOWS} />
    </SceneCanvas>
  );
}

type TreeSceneProps = { onFail: () => void; opened: OpenTree };
