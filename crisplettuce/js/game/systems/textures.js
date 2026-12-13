// Lazily turns painted canvases into Phaser textures, remembering each one's anchor.
const meta = new Map();

export function ensureTexture(scene, key, paint) {
  if (scene.textures.exists(key)) return meta.get(key);
  const result = paint();
  scene.textures.addCanvas(key, result.canvas);
  const m = { ...result, key, width: result.canvas.width, height: result.canvas.height };
  delete m.canvas;
  meta.set(key, m);
  return m;
}

export function textureMeta(key) {
  return meta.get(key);
}
