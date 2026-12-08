import {
  A4,
  paginate,
  STYLES,
  type Block,
  type Direction,
  type DrawOp,
  type StyleName,
} from './pdfLayout';
import { buildImagePdf, type PdfImagePage } from './pdfWriter';

/** Pixels per point: about 144 dpi, sharp enough for text and small photos. */
const SCALE = 2;
const JPEG_QUALITY = 0.85;
const FONT_FAMILY =
  "system-ui, -apple-system, 'Segoe UI', Roboto, Arial, 'Noto Sans Hebrew', sans-serif";

function fontOf(style: StyleName): string {
  const { size, bold } = STYLES[style];
  return `${bold ? '600' : '400'} ${size}px ${FONT_FAMILY}`;
}

function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Could not draw the page'))),
      'image/jpeg',
      JPEG_QUALITY,
    ),
  );
}

async function loadImage(blob: Blob): Promise<HTMLImageElement | null> {
  const url = URL.createObjectURL(blob);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    return image;
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function drawOp(ctx: CanvasRenderingContext2D, op: DrawOp, photos: Map<string, Blob>) {
  if (op.kind === 'text') {
    ctx.font = fontOf(op.style);
    ctx.fillStyle = op.color ?? STYLES[op.style].color;
    ctx.direction = op.dir;
    ctx.textAlign = op.align;
    ctx.textBaseline = 'middle';
    ctx.fillText(op.text, op.x, op.y);
  } else if (op.kind === 'box') {
    ctx.fillStyle = op.color;
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function')
      ctx.roundRect(op.x, op.y, op.width, op.height, op.height / 2);
    else ctx.rect(op.x, op.y, op.width, op.height);
    ctx.fill();
  } else if (op.kind === 'rule') {
    ctx.fillStyle = op.color;
    ctx.fillRect(op.x, op.y, op.width, op.thickness);
  } else {
    const blob = photos.get(op.id);
    const image = blob && (await loadImage(blob));
    if (!image) return;
    // Square crop from the middle, like object-fit: cover.
    const side = Math.min(image.naturalWidth, image.naturalHeight);
    const sx = (image.naturalWidth - side) / 2;
    const sy = (image.naturalHeight - side) / 2;
    ctx.save();
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') ctx.roundRect(op.x, op.y, op.size, op.size, 4);
    else ctx.rect(op.x, op.y, op.size, op.size);
    ctx.clip();
    ctx.drawImage(image, sx, sy, side, side, op.x, op.y, op.size, op.size);
    ctx.restore();
  }
}

/**
 * Draws the blocks on A4 pages with the browser's own text engine (so Hebrew, English,
 * mixed lines and emoji look as in the app) and packs the pages into a PDF file.
 * Everything happens on the device; no network.
 */
export async function renderBlocksToPdf(
  blocks: Block[],
  options: {
    dir: Direction;
    title: string;
    photos: Map<string, Blob>;
    /** Checked between pages, so an outdated document stops early. */
    isCancelled?: () => boolean;
  },
): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(A4.width * SCALE);
  canvas.height = Math.round(A4.height * SCALE);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas is not available');

  const measure = (text: string, style: StyleName) => {
    ctx.font = fontOf(style);
    return ctx.measureText(text).width;
  };
  const pages: PdfImagePage[] = [];
  try {
    for (const ops of paginate(blocks, A4, options.dir, measure)) {
      if (options.isCancelled?.()) throw new Error('Cancelled');
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
      for (const op of ops) await drawOp(ctx, op, options.photos);
      const jpeg = new Uint8Array(await (await canvasToBlob(canvas)).arrayBuffer());
      pages.push({ jpeg, pixelWidth: canvas.width, pixelHeight: canvas.height });
    }
  } finally {
    // Frees the canvas memory at once (matters on iPhone).
    canvas.width = 0;
    canvas.height = 0;
  }
  const pdf = buildImagePdf(pages, {
    pageWidth: A4.width,
    pageHeight: A4.height,
    title: options.title,
  });
  return new Blob([pdf], { type: 'application/pdf' });
}
