// Texturas del logo del menú principal: el orbe dorado agrietado (la «O» de GOD) y su corona de rayos.
// Pixel art en celdas de K px, como el icono de la app (scripts/icon-options.mjs). Se crean una sola vez.

export const LOGO_K = 3; // px por celda
const OUT = '#1a0e02', GOLD0 = '#7a4a08', GOLD1 = '#c88010', GOLD2 = '#ffc820', GOLD3 = '#fff4b0';
const TONES = [GOLD1, GOLD1, GOLD2, GOLD3]; // sombra → luz
export const ORB_R = 8;
const CRACK_R = 14; // radio exterior de la corona, en celdas

// Grieta del orbe (relativa al centro, con R = 8)
const CRACK = [[6, -9], [4.5, -6.5], [3.5, -5.5], [2.5, -4.5], [2.5, -3.5], [1.5, -2.5], [0.5, -1.5], [-0.5, -0.5], [-0.5, 0.5], [0.5, 1.5], [-0.5, 2.5], [-1.5, 3.5], [-2.5, 4.5], [-3.5, 5.5], [-3.5, 6.5], [-5, 9]];
function crackX(gy) {
  for (let i = 0; i < CRACK.length - 1; i++) {
    const [x0, y0] = CRACK[i], [x1, y1] = CRACK[i + 1];
    if (gy >= y0 && gy <= y1) return x0 + ((gy - y0) / (y1 - y0)) * (x1 - x0);
  }
  return gy < 0 ? CRACK[0][0] : CRACK[CRACK.length - 1][0];
}

/** Lienzo cuadrado de (2M+1) celdas; devuelve el lienzo y una función para pintar la celda (gx, gy) desde el centro. */
function gridCanvas(M) {
  const n = (2 * M + 1) * LOGO_K;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = n;
  const ctx = canvas.getContext('2d');
  return { canvas, put: (gx, gy, c) => { ctx.fillStyle = c; ctx.fillRect((gx + M) * LOGO_K, (gy + M) * LOGO_K, LOGO_K, LOGO_K); } };
}

/** Orbe dorado con contorno, cuatro tonos, brillo y grieta. */
export function orbTexture(scene, key) {
  if (scene.textures.exists(key)) return key;
  const R = ORB_R;
  const { canvas, put } = gridCanvas(R + 1);
  for (let gy = -R - 1; gy <= R + 1; gy++) {
    for (let gx = -R - 1; gx <= R + 1; gx++) {
      const d = Math.hypot(gx, gy);
      if (d > R + 1) continue;
      if (d > R) { put(gx, gy, OUT); continue; }
      const l = (-gx - gy) / R, cx = crackX(gy);
      let c = l > 0.55 ? TONES[3] : l > -0.1 ? TONES[2] : l > -0.55 ? TONES[1] : TONES[0];
      if (Math.abs(gx - cx) <= 0.5) c = OUT;
      else if (gx - cx > 0.5 && gx - cx <= 1.5) c = GOLD3;
      put(gx, gy, c);
    }
  }
  for (const [dx, dy] of [[0, 0], [1, 0], [0, 1]]) put(Math.round(-R * 0.4) + dx, Math.round(-R * 0.45) + dy, '#ffffff');
  scene.textures.addCanvas(key, canvas);
  return key;
}

/** Corona de 16 rayos en dos tonos, para girar alrededor del orbe. */
export function crownTexture(scene, key) {
  if (scene.textures.exists(key)) return key;
  const d0 = 9.5, d1 = CRACK_R, M = Math.ceil(d1);
  const { canvas, put } = gridCanvas(M);
  for (let gy = -M; gy <= M; gy++) {
    for (let gx = -M; gx <= M; gx++) {
      const d = Math.hypot(gx, gy);
      if (d <= d0 || d >= d1) continue;
      if (Math.abs(Math.sin(Math.atan2(gy, gx) * 8)) > 0.82) put(gx, gy, d < (d0 + d1) / 2 ? '#e0a820' : '#7a5a1c');
    }
  }
  scene.textures.addCanvas(key, canvas);
  return key;
}
