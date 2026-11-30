export type SpriteKey = 'samy' | 'knight' | 'alchemist' | 'fox' | 'boar';

export const ARENA_BG_URL = '/src/assets/images/arena_sunset_ruins_1796039927813.jpg';

export const SPRITE_URLS: Record<SpriteKey, string> = {
  samy: '/src/assets/images/sprite_samy_1796039929233.jpg',
  knight: '/src/assets/images/sprite_ally_knight_1796039930053.jpg',
  alchemist: '/src/assets/images/sprite_ally_alchemist_1796039933099.jpg',
  fox: '/src/assets/images/sprite_enemy_fox_1796039934285.jpg',
  boar: '/src/assets/images/sprite_enemy_boar_1796039934108.jpg',
};

export interface ProcessedSprite {
  canvas: HTMLCanvasElement;
  w: number;
  h: number;
  portraitUrl: string;
}

export interface SpriteBank {
  arenaBg: HTMLImageElement | null;
  arenaBgReady: boolean;
  sprites: Partial<Record<SpriteKey, ProcessedSprite>>;
  portraits: Partial<Record<SpriteKey, string>>;
  version: number;
}

const bank: SpriteBank = {
  arenaBg: null,
  arenaBgReady: false,
  sprites: {},
  portraits: {},
  version: 0,
};

let initialized = false;
const listeners = new Set<() => void>();

function notifyListeners(): void {
  bank.version += 1;
  listeners.forEach((cb) => cb());
}

/**
 * Removes uniform #00FF00 chroma-key background via border-connected flood fill +
 * interior neon-green gap removal + 2px edge green-spill suppression, then tightly
 * crops to the opaque character bounds so feet sit flush on ground shadows/rings.
 */
function processChromaSprite(img: HTMLImageElement, key: SpriteKey): ProcessedSprite | null {
  if (typeof document === 'undefined') return null;

  const size = 512;
  const work = document.createElement('canvas');
  work.width = size;
  work.height = size;
  const ctx = work.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;

  ctx.drawImage(img, 0, 0, size, size);
  const imageData = ctx.getImageData(0, 0, size, size);
  const data = imageData.data;

  const total = size * size;
  const isBg = new Uint8Array(total);
  const queue = new Int32Array(total);
  let qHead = 0;
  let qTail = 0;

  const isChromaGreen = (idx4: number): boolean => {
    const r = data[idx4];
    const g = data[idx4 + 1];
    const b = data[idx4 + 2];
    const maxRB = r > b ? r : b;
    return g > 105 && g - maxRB > 36 && g > maxRB * 1.24;
  };

  // Seed BFS from all 4 border edges
  for (let x = 0; x < size; x++) {
    const topIdx = x;
    if (isChromaGreen(topIdx * 4) && !isBg[topIdx]) {
      isBg[topIdx] = 1;
      queue[qTail++] = topIdx;
    }
    const botIdx = (size - 1) * size + x;
    if (isChromaGreen(botIdx * 4) && !isBg[botIdx]) {
      isBg[botIdx] = 1;
      queue[qTail++] = botIdx;
    }
  }
  for (let y = 1; y < size - 1; y++) {
    const leftIdx = y * size;
    if (isChromaGreen(leftIdx * 4) && !isBg[leftIdx]) {
      isBg[leftIdx] = 1;
      queue[qTail++] = leftIdx;
    }
    const rightIdx = y * size + (size - 1);
    if (isChromaGreen(rightIdx * 4) && !isBg[rightIdx]) {
      isBg[rightIdx] = 1;
      queue[qTail++] = rightIdx;
    }
  }

  // Pass 1: Border-connected flood fill
  while (qHead < qTail) {
    const cur = queue[qHead++];
    const cx = cur % size;
    const cy = (cur - cx) / size;

    if (cx > 0) {
      const n = cur - 1;
      if (!isBg[n] && isChromaGreen(n * 4)) {
        isBg[n] = 1;
        queue[qTail++] = n;
      }
    }
    if (cx < size - 1) {
      const n = cur + 1;
      if (!isBg[n] && isChromaGreen(n * 4)) {
        isBg[n] = 1;
        queue[qTail++] = n;
      }
    }
    if (cy > 0) {
      const n = cur - size;
      if (!isBg[n] && isChromaGreen(n * 4)) {
        isBg[n] = 1;
        queue[qTail++] = n;
      }
    }
    if (cy < size - 1) {
      const n = cur + size;
      if (!isBg[n] && isChromaGreen(n * 4)) {
        isBg[n] = 1;
        queue[qTail++] = n;
      }
    }
  }

  // Pass 2: Enclosed pure neon-green gaps (between legs, cape, tail, hammer handle)
  for (let i = 0; i < total; i++) {
    if (isBg[i]) continue;
    const idx4 = i * 4;
    const r = data[idx4];
    const g = data[idx4 + 1];
    const b = data[idx4 + 2];
    const maxRB = r > b ? r : b;
    if (g > 155 && maxRB < 98 && g - maxRB > 78) {
      isBg[i] = 1;
    }
  }

  // Apply transparency to keyed pixels
  for (let i = 0; i < total; i++) {
    if (isBg[i]) {
      data[i * 4 + 3] = 0;
    }
  }

  // Pass 3: Edge green-spill suppression & soft feathering for anti-aliased fringe pixels
  for (let y = 1; y < size - 1; y++) {
    for (let x = 1; x < size - 1; x++) {
      const i = y * size + x;
      if (isBg[i]) continue;
      const nearBg =
        isBg[i - 1] ||
        isBg[i + 1] ||
        isBg[i - size] ||
        isBg[i + size] ||
        isBg[i - size - 1] ||
        isBg[i - size + 1] ||
        isBg[i + size - 1] ||
        isBg[i + size + 1];

      const idx4 = i * 4;
      const r = data[idx4];
      const g = data[idx4 + 1];
      const b = data[idx4 + 2];
      const maxRB = r > b ? r : b;

      if (nearBg && g > maxRB + 12) {
        const excess = g - maxRB;
        // Despill green channel to match natural warm sunset edge
        data[idx4 + 1] = Math.max(0, Math.round(maxRB + excess * 0.15));
        if (excess > 42) {
          data[idx4 + 3] = Math.max(0, Math.round(255 * (1 - (excess - 42) / 90)));
        }
      } else if (g > maxRB + 48 && g > 130) {
        // Soft despill on semi-translucent areas like Samy's glass crown glow
        data[idx4 + 1] = Math.round(maxRB + (g - maxRB) * 0.25);
        if (key === 'samy' && y < size * 0.28) {
          data[idx4 + 3] = Math.round(data[idx4 + 3] * 0.65);
        }
      }
    }
  }

  ctx.putImageData(imageData, 0, 0);

  // Pass 4: Compute tight bounding box of non-transparent pixels
  let minX = size;
  let minY = size;
  let maxX = 0;
  let maxY = 0;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (data[(y * size + x) * 4 + 3] > 28) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX <= minX || maxY <= minY) return null;

  const pad = 4;
  minX = Math.max(0, minX - pad);
  minY = Math.max(0, minY - pad);
  maxX = Math.min(size - 1, maxX + pad);
  maxY = Math.min(size - 1, maxY + pad);

  const cropW = maxX - minX + 1;
  const cropH = maxY - minY + 1;
  const cropped = document.createElement('canvas');
  cropped.width = cropW;
  cropped.height = cropH;
  const cctx = cropped.getContext('2d');
  if (!cctx) return null;
  cctx.drawImage(work, minX, minY, cropW, cropH, 0, 0, cropW, cropH);

  // Pass 5: Generate crisp 96x96 HUD bust portrait on warm dusk gradient
  const port = document.createElement('canvas');
  port.width = 96;
  port.height = 96;
  const pctx = port.getContext('2d');
  let portraitUrl = '';
  if (pctx) {
    const bgGrad = pctx.createLinearGradient(0, 0, 0, 96);
    if (key === 'samy' || key === 'knight' || key === 'alchemist') {
      bgGrad.addColorStop(0, '#30243C');
      bgGrad.addColorStop(1, '#1A1320');
    } else {
      bgGrad.addColorStop(0, '#451E24');
      bgGrad.addColorStop(1, '#1F1116');
    }
    pctx.fillStyle = bgGrad;
    pctx.fillRect(0, 0, 96, 96);

    // Focus slightly toward the head/upper torso for clear MOBA portrait framing
    const focusRatio = key === 'samy' ? 0.78 : key === 'fox' ? 0.62 : 0.68;
    const srcSize = Math.min(cropW, cropH) * focusRatio;
    const sx =
      key === 'knight'
        ? cropW * 0.34
        : key === 'fox'
          ? cropW * 0.34
          : (cropW - srcSize) * 0.5;
    const sy = key === 'samy' ? cropH * 0.02 : cropH * 0.03;
    pctx.drawImage(cropped, sx, sy, srcSize, srcSize, 0, 0, 96, 96);
    portraitUrl = port.toDataURL('image/png');
  }

  return {
    canvas: cropped,
    w: cropW,
    h: cropH,
    portraitUrl,
  };
}

export function initGameSprites(): SpriteBank {
  if (initialized || typeof window === 'undefined') {
    return bank;
  }
  initialized = true;

  // Load 2.5D Isometric Sunset Ruins Arena background
  const bgImg = new Image();
  bgImg.onload = () => {
    bank.arenaBg = bgImg;
    bank.arenaBgReady = true;
    notifyListeners();
  };
  bgImg.src = ARENA_BG_URL;

  // Load and chroma-key all 5 comic cel-shaded character sprites
  (Object.keys(SPRITE_URLS) as SpriteKey[]).forEach((key) => {
    const img = new Image();
    img.onload = () => {
      const processed = processChromaSprite(img, key);
      if (processed) {
        bank.sprites[key] = processed;
        bank.portraits[key] = processed.portraitUrl;
        notifyListeners();
      }
    };
    img.src = SPRITE_URLS[key];
  });

  return bank;
}

export function getGameSprites(): SpriteBank {
  return bank;
}

export function subscribeSprites(cb: () => void): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}
