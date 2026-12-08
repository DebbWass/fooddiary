/** One PDF page, given as a JPEG image that covers the whole page. */
export interface PdfImagePage {
  jpeg: Uint8Array;
  pixelWidth: number;
  pixelHeight: number;
}

export interface PdfOptions {
  /** Page size in points (1/72 inch). */
  pageWidth: number;
  pageHeight: number;
  /** Document title (ASCII; other characters are dropped). */
  title?: string;
}

const encoder = new TextEncoder();

function num(value: number): string {
  return String(Math.round(value * 100) / 100);
}

function pdfString(text: string): string {
  const ascii = text.replace(/[^\x20-\x7e]/g, '');
  return `(${ascii.replace(/[\\()]/g, (c) => `\\${c}`)})`;
}

/**
 * Builds a PDF file in which every page is one full-page JPEG image (FR-009, BUG-011).
 * The images are embedded as they are (DCTDecode), so no compression library is needed.
 */
export function buildImagePdf(pages: PdfImagePage[], options: PdfOptions): Uint8Array<ArrayBuffer> {
  const chunks: Uint8Array[] = [];
  let length = 0;
  const offsets: number[] = [];
  const write = (part: string | Uint8Array) => {
    const bytes = typeof part === 'string' ? encoder.encode(part) : part;
    chunks.push(bytes);
    length += bytes.length;
  };
  const object = (id: number, body: string) => {
    offsets[id] = length;
    write(`${id} 0 obj\n${body}\nendobj\n`);
  };
  const streamObject = (id: number, dictionary: string, data: Uint8Array) => {
    offsets[id] = length;
    write(`${id} 0 obj\n<< ${dictionary} /Length ${data.length} >>\nstream\n`);
    write(data);
    write('\nendstream\nendobj\n');
  };

  // The second line holds bytes above 127, so tools treat the file as binary.
  write('%PDF-1.4\n');
  write(new Uint8Array([0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]));

  const width = num(options.pageWidth);
  const height = num(options.pageHeight);
  const pageIds = pages.map((_, i) => 4 + i * 3);

  object(1, '<< /Type /Catalog /Pages 2 0 R >>');
  object(
    2,
    `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pages.length} >>`,
  );
  object(3, `<< /Title ${pdfString(options.title ?? '')} /Producer (Food Diary) >>`);

  pages.forEach((page, i) => {
    const pageId = pageIds[i]!;
    const contentId = pageId + 1;
    const imageId = pageId + 2;
    object(
      pageId,
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${width} ${height}] ` +
        `/Resources << /XObject << /Im0 ${imageId} 0 R >> >> /Contents ${contentId} 0 R >>`,
    );
    streamObject(contentId, '', encoder.encode(`q ${width} 0 0 ${height} 0 0 cm /Im0 Do Q`));
    streamObject(
      imageId,
      `/Type /XObject /Subtype /Image /Width ${page.pixelWidth} /Height ${page.pixelHeight} ` +
        '/ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode',
      page.jpeg,
    );
  });

  const size = 4 + pages.length * 3;
  const xrefOffset = length;
  let xref = `xref\n0 ${size}\n0000000000 65535 f \n`;
  for (let id = 1; id < size; id++) xref += `${String(offsets[id]).padStart(10, '0')} 00000 n \n`;
  write(xref);
  write(`trailer\n<< /Size ${size} /Root 1 0 R /Info 3 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`);

  const out = new Uint8Array(length);
  let position = 0;
  for (const chunk of chunks) {
    out.set(chunk, position);
    position += chunk.length;
  }
  return out;
}
