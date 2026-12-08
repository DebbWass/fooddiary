/**
 * Page layout for the PDF export (FR-009): line wrapping and page breaks.
 * Pure functions; the text width comes from a `measure` callback, so the browser
 * canvas does the real measuring and the tests can use a fake one.
 */

export type Direction = 'ltr' | 'rtl';

export type StyleName = 'title' | 'text' | 'strong' | 'muted' | 'day' | 'time' | 'meal';

export interface TextStyle {
  /** Font size in points. */
  size: number;
  bold: boolean;
  color: string;
}

export const STYLES: Record<StyleName, TextStyle> = {
  title: { size: 18, bold: true, color: '#000000' },
  text: { size: 11, bold: false, color: '#000000' },
  strong: { size: 11, bold: true, color: '#000000' },
  muted: { size: 10, bold: false, color: '#555555' },
  day: { size: 13, bold: true, color: '#4a6c52' },
  time: { size: 10, bold: true, color: '#000000' },
  meal: { size: 10, bold: false, color: '#4a6c52' },
};

const LINE_HEIGHT = 1.45;
const HEAD_GAP = 8;
/** Space between a coloured label's text and the edge of its background. */
const PILL_PADDING = 5;
export const PHOTO_SIZE = 85; // 30 mm
const PHOTO_GAP = 10;
const RULES = {
  thin: { thickness: 0.5, color: '#dddddd' },
  accent: { thickness: 1.5, color: '#5e8366' },
};

export interface Paragraph {
  text: string;
  style: StyleName;
  /** Paragraph direction; defaults to the document direction. */
  dir?: Direction;
}

/** A unit of content, kept on one page when it fits (like CSS break-inside: avoid). */
/** A short part of a block's head line, optionally drawn as a coloured label. */
export interface HeadPart {
  text: string;
  style: StyleName;
  /** Overrides the style's text colour. */
  color?: string;
  /** A rounded background behind the text, like the meal tag in the app. */
  background?: string;
}

export interface Block {
  /** One line of short parts placed side by side, e.g. time and meal type. */
  head?: HeadPart[];
  paragraphs: Paragraph[];
  /** A square photo at the inline end of the block. */
  photoId?: string;
  /** Space inside the block, above and below its content. */
  padding?: number;
  /** Space above the block; dropped at the top of a page. */
  spaceBefore?: number;
  spaceAfter?: number;
  /** A line under the block. */
  rule?: keyof typeof RULES;
  /** Do not leave this block alone at the bottom of a page (headings). */
  keepWithNext?: boolean;
}

export type DrawOp =
  | {
      kind: 'text';
      text: string;
      style: StyleName;
      /** The x of the aligned edge, and the y of the middle of the line, in points. */
      x: number;
      y: number;
      dir: Direction;
      align: 'left' | 'right';
      /** Overrides the style's colour. */
      color?: string;
    }
  | { kind: 'box'; x: number; y: number; width: number; height: number; color: string }
  | { kind: 'photo'; id: string; x: number; y: number; size: number }
  | { kind: 'rule'; x: number; y: number; width: number; thickness: number; color: string };

export interface PageSpec {
  width: number;
  height: number;
  margin: number;
}

/** A4 in points, with 15 mm margins. */
export const A4: PageSpec = { width: 595.28, height: 841.89, margin: 42.52 };

export type Measure = (text: string, style: StyleName) => number;

const RTL_CHAR = /[֐-ࣿיִ-﷿ﹰ-﻿]/;
const LETTER = /\p{L}/u;

/** The direction of the first strong character, like dir="auto". */
export function textDirection(text: string, fallback: Direction): Direction {
  for (const char of text) {
    if (RTL_CHAR.test(char)) return 'rtl';
    if (LETTER.test(char)) return 'ltr';
  }
  return fallback;
}

function graphemes(text: string): string[] {
  if (typeof Intl !== 'undefined' && 'Segmenter' in Intl) {
    const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
    return Array.from(segmenter.segment(text), (s) => s.segment);
  }
  return Array.from(text);
}

/**
 * Splits text into lines no wider than maxWidth: at line breaks in the text, then
 * between words, and inside a word only when the word alone is too wide.
 */
export function wrapText(
  text: string,
  maxWidth: number,
  style: StyleName,
  measure: Measure,
): string[] {
  const lines: string[] = [];
  for (const paragraph of text.split(/\r?\n/)) {
    let line = '';
    for (const token of paragraph.match(/\s+|\S+/g) ?? []) {
      if (/^\s/.test(token)) {
        if (line) line += token;
        continue;
      }
      const candidate = line + token;
      if (measure(candidate, style) <= maxWidth) {
        line = candidate;
        continue;
      }
      if (line) lines.push(line.trimEnd());
      line = '';
      if (measure(token, style) <= maxWidth) {
        line = token;
        continue;
      }
      for (const part of graphemes(token)) {
        if (line && measure(line + part, style) > maxWidth) {
          lines.push(line);
          line = '';
        }
        line += part;
      }
    }
    lines.push(line.trimEnd());
  }
  return lines;
}

function lineHeight(style: StyleName): number {
  return STYLES[style].size * LINE_HEIGHT;
}

/** A horizontal slice of a block; a page break may fall between rows. */
interface Row {
  height: number;
  /** Ops with y relative to the top of the row. */
  ops: DrawOp[];
}

interface BlockLayout {
  rows: Row[];
  height: number;
  spaceBefore: number;
  spaceAfter: number;
  keepWithNext: boolean;
}

function layoutBlock(block: Block, page: PageSpec, dir: Direction, measure: Measure): BlockLayout {
  const left = page.margin;
  const right = page.width - page.margin;
  const rows: Row[] = [];
  const padding = block.padding ?? 0;
  if (padding) rows.push({ height: padding, ops: [] });

  // The photo sits at the inline end (left in Hebrew), the text beside it.
  let textLeft = left;
  let textRight = right;
  let photoOp: DrawOp | undefined;
  if (block.photoId) {
    const photoX = dir === 'rtl' ? left : right - PHOTO_SIZE;
    photoOp = { kind: 'photo', id: block.photoId, x: photoX, y: 0, size: PHOTO_SIZE };
    if (dir === 'rtl') textLeft += PHOTO_SIZE + PHOTO_GAP;
    else textRight -= PHOTO_SIZE + PHOTO_GAP;
  }
  const textWidth = textRight - textLeft;
  const firstContentRow = rows.length;

  if (block.head?.length) {
    const height = Math.max(...block.head.map((part) => lineHeight(part.style)));
    const ops: DrawOp[] = [];
    let x = dir === 'rtl' ? textRight : textLeft;
    const forward = dir === 'rtl' ? -1 : 1;
    for (const part of block.head) {
      const textWidth = measure(part.text, part.style);
      const inset = part.background ? PILL_PADDING : 0;
      const width = textWidth + 2 * inset;
      if (part.background) {
        const boxHeight = STYLES[part.style].size + 2 * 2;
        ops.push({
          kind: 'box',
          x: dir === 'rtl' ? x - width : x,
          y: (height - boxHeight) / 2,
          width,
          height: boxHeight,
          color: part.background,
        });
      }
      ops.push({
        kind: 'text',
        text: part.text,
        style: part.style,
        x: x + forward * inset,
        y: height / 2,
        dir,
        align: dir === 'rtl' ? 'right' : 'left',
        ...(part.color ? { color: part.color } : {}),
      });
      x += forward * (width + HEAD_GAP);
    }
    rows.push({ height, ops });
  }

  for (const paragraph of block.paragraphs) {
    const pDir = paragraph.dir ?? dir;
    const height = lineHeight(paragraph.style);
    for (const line of wrapText(paragraph.text, textWidth, paragraph.style, measure)) {
      rows.push({
        height,
        ops: line
          ? [
              {
                kind: 'text',
                text: line,
                style: paragraph.style,
                x: pDir === 'rtl' ? textRight : textLeft,
                y: height / 2,
                dir: pDir,
                align: pDir === 'rtl' ? 'right' : 'left',
              },
            ]
          : [],
      });
    }
  }

  if (photoOp) {
    const first = rows[firstContentRow];
    if (first) first.ops.push(photoOp);
    else rows.push({ height: 0, ops: [photoOp] });
    const textHeight = rows.slice(firstContentRow).reduce((sum, row) => sum + row.height, 0);
    if (textHeight < PHOTO_SIZE) rows.push({ height: PHOTO_SIZE - textHeight, ops: [] });
  }

  if (padding) rows.push({ height: padding, ops: [] });
  if (block.rule) {
    const rule = RULES[block.rule];
    rows.push({
      height: rule.thickness,
      ops: [{ kind: 'rule', x: left, y: 0, width: right - left, ...rule }],
    });
  }

  return {
    rows,
    height: rows.reduce((sum, row) => sum + row.height, 0),
    spaceBefore: block.spaceBefore ?? 0,
    spaceAfter: block.spaceAfter ?? 0,
    keepWithNext: block.keepWithNext ?? false,
  };
}

/** Lays the blocks out on pages; returns the draw operations of each page. */
export function paginate(
  blocks: Block[],
  page: PageSpec,
  dir: Direction,
  measure: Measure,
): DrawOp[][] {
  const top = page.margin;
  const bottom = page.height - page.margin;
  const available = bottom - top;
  const layouts = blocks.map((block) => layoutBlock(block, page, dir, measure));

  const pages: DrawOp[][] = [[]];
  let y = top;
  const newPage = () => {
    pages.push([]);
    y = top;
  };
  const place = (row: Row) => {
    const current = pages[pages.length - 1]!;
    for (const op of row.ops) current.push({ ...op, y: op.y + y });
    y += row.height;
  };

  layouts.forEach((layout, i) => {
    const next = layouts[i + 1];
    // A heading needs room for (the start of) the block after it.
    const extra =
      layout.keepWithNext && next ? next.spaceBefore + Math.min(next.height, available / 3) : 0;
    const fitsOnPage = layout.height <= available;
    if (y > top) {
      const needed = layout.spaceBefore + layout.height + extra;
      // A block taller than a page starts on a new page and is split between rows.
      if (y + needed > bottom || !fitsOnPage) newPage();
      else y += layout.spaceBefore;
    }
    for (const row of layout.rows) {
      if (!fitsOnPage && y > top && y + row.height > bottom) newPage();
      place(row);
    }
    y += layout.spaceAfter;
  });
  return pages;
}
