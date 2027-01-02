import { WebGLRenderer } from 'three';

export function sceneRenderer(canvas: HTMLCanvasElement, onFail: () => void): WebGLRenderer {
  const renderer = new WebGLRenderer({
    alpha: false,
    antialias: true,
    canvas,
    powerPreference: 'high-performance',
  });
  renderer.debug.onShaderError = onFail;
  return renderer;
}
