import { describe, expect, it } from 'vitest';
import { buildImagePdf } from '../src/utils/pdfWriter';
import {
  A4,
  paginate,
  PHOTO_SIZE,
  textDirection,
  wrapText,
  type Block,
  type DrawOp,
  type Measure,
} from '../src/utils/pdfLayout';
import { buildDiaryBlocks } from '../src/utils/pdfDiary';
import { createI18n } from '../src/i18n/i18n';

/** Every character is 5 points wide. */
const measure: Measure = (text) => Array.from(text).length * 5;

const latin1 = (bytes: Uint8Array) => Array.from(bytes, (b) => String.fromCharCode(b)).join('');

describe('pdf writer', () => {
  const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xd9]);
  const pdf = buildImagePdf(
    [
      { jpeg, pixelWidth: 10, pixelHeight: 14 },
      { jpeg, pixelWidth: 10, pixelHeight: 14 },
    ],
    { pageWidth: 595.28, pageHeight: 841.89, title: 'food-diary-(1)' },
  );
  const text = latin1(pdf);

  it('writes a PDF with one image per page', () => {
    expect(text.startsWith('%PDF-1.4\n')).toBe(true);
    expect(text.trimEnd().endsWith('%%EOF')).toBe(true);
    expect(text).toContain('/Count 2');
    expect(text.match(/\/Type \/Page /g)).toHaveLength(2);
    expect(text.match(/\/Filter \/DCTDecode/g)).toHaveLength(2);
    expect(text).toContain('/MediaBox [0 0 595.28 841.89]');
    expect(text).toContain('/Title (food-diary-\\(1\\))');
  });

  it('has a cross-reference table pointing at every object', () => {
    const startxref = Number(/startxref\n(\d+)/.exec(text)![1]);
    expect(text.slice(startxref, startxref + 4)).toBe('xref');
    const entries = text.slice(startxref).match(/^(\d{10}) 00000 n $/gm)!;
    expect(entries).toHaveLength(9);
    entries.forEach((entry, i) => {
      const offset = Number(entry.slice(0, 10));
      expect(text.slice(offset).startsWith(`${i + 1} 0 obj`)).toBe(true);
    });
  });

  it('gives each stream its exact length', () => {
    const stream = /\/Length (\d+) >>\nstream\n/g;
    let match: RegExpExecArray | null;
    while ((match = stream.exec(text))) {
      const start = match.index + match[0].length;
      const end = start + Number(match[1]);
      expect(text.slice(end, end + 10)).toBe('\nendstream');
    }
  });
});

describe('pdf layout', () => {
  it('detects the direction of user text', () => {
    expect(textDirection('שקשוקה with pita', 'ltr')).toBe('rtl');
    expect(textDirection('12:00 Pasta עם', 'rtl')).toBe('ltr');
    expect(textDirection('123 🙂', 'rtl')).toBe('rtl');
  });

  it('wraps between words, at line breaks and inside very long words', () => {
    expect(wrapText('aaa bbb ccc', 40, 'text', measure)).toEqual(['aaa bbb', 'ccc']);
    expect(wrapText('one\n\ntwo', 100, 'text', measure)).toEqual(['one', '', 'two']);
    expect(wrapText('abcdefghijkl', 25, 'text', measure)).toEqual(['abcde', 'fghij', 'kl']);
  });

  const texts = (ops: DrawOp[]) => ops.flatMap((op) => (op.kind === 'text' ? [op.text] : []));

  it('aligns Hebrew text to the right and English text to the left', () => {
    const [page] = paginate(
      [
        {
          paragraphs: [
            { text: 'עברית', style: 'text', dir: 'rtl' },
            { text: 'English', style: 'text', dir: 'ltr' },
          ],
        },
      ],
      A4,
      'rtl',
      measure,
    );
    const [hebrew, english] = page!;
    expect(hebrew).toMatchObject({ align: 'right', x: A4.width - A4.margin, dir: 'rtl' });
    expect(english).toMatchObject({ align: 'left', x: A4.margin, dir: 'ltr' });
  });

  it('puts the photo at the inline end and keeps the block at least as tall', () => {
    const [page] = paginate(
      [{ paragraphs: [{ text: 'x', style: 'text' }], photoId: 'p1', rule: 'thin' }],
      A4,
      'rtl',
      measure,
    );
    const photo = page!.find((op) => op.kind === 'photo')!;
    expect(photo).toMatchObject({ x: A4.margin, size: PHOTO_SIZE });
    const rule = page!.find((op) => op.kind === 'rule')!;
    expect(rule.y).toBeGreaterThanOrEqual(photo.y + PHOTO_SIZE - 0.001);
  });

  it('moves a block that does not fit to the next page, with its heading', () => {
    const entry = (i: number): Block => ({
      paragraphs: [{ text: `entry ${i}`, style: 'text' }],
      padding: 5,
    });
    const blocks: Block[] = [];
    for (let i = 0; i < 30; i++) blocks.push(entry(i));
    blocks.push({ paragraphs: [{ text: 'DAY', style: 'day' }], keepWithNext: true });
    blocks.push(entry(99));
    const pages = paginate(blocks, A4, 'ltr', measure);
    expect(pages.length).toBe(2);
    // The heading never stays alone at the bottom of a page: it moves with its entry.
    const pageOf = (text: string) => pages.findIndex((page) => texts(page).includes(text));
    expect(pageOf('DAY')).toBe(pageOf('entry 99'));
    expect(texts(pages[0]!).at(-1)).not.toBe('DAY');
    for (const page of pages)
      for (const op of page) expect(op.y).toBeLessThanOrEqual(A4.height - A4.margin);
  });

  it('splits a block taller than a page between pages', () => {
    const long = Array.from({ length: 80 }, (_, i) => `line ${i}`).join('\n');
    const pages = paginate([{ paragraphs: [{ text: long, style: 'text' }] }], A4, 'ltr', measure);
    expect(pages.length).toBe(2);
    expect([...texts(pages[0]!), ...texts(pages[1]!)]).toHaveLength(80);
  });
});

describe('pdf content', () => {
  it('builds the header, days and entries in the chosen language', () => {
    const at = (d: number, h: number) => new Date(2026, 11, d, h).getTime();
    const blocks = buildDiaryBlocks({
      entries: [
        {
          id: 'a',
          text: 'Pasta',
          eatenAt: at(5, 19),
          createdAt: 1,
          updatedAt: 1,
          mealTypeId: 'dinner',
        },
        {
          id: 'b',
          text: 'שקשוקה',
          eatenAt: at(3, 9),
          createdAt: 1,
          updatedAt: 1,
          fullnessAfter: 3,
        },
      ],
      activities: [],
      weights: [],
      mealTypes: [{ id: 'dinner', name: 'Dinner' }],
      i18n: createI18n('en'),
      range: null,
      now: at(6, 12),
    });
    expect(blocks[0]!.paragraphs.map((p) => p.text)).toEqual([
      'Food Diary',
      'Thursday, December 3, 2026 – Saturday, December 5, 2026',
      '2 entries · Created on Sunday, December 6, 2026',
    ]);
    const all = blocks.flatMap((b) => [
      ...(b.head ?? []).map((p) => p.text),
      ...b.paragraphs.map((p) => `${p.text}|${p.dir ?? ''}`),
    ]);
    expect(all.indexOf('שקשוקה|rtl')).toBeLessThan(all.indexOf('Pasta|ltr'));
  });
});
