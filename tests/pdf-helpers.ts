import { vi } from 'vitest';
import { renderBlocksToPdf } from '../src/utils/pdfRender';

/** All text of the blocks passed to the (mocked, see setup.ts) PDF renderer in its last call. */
export function lastPdfText(): string {
  const calls = vi.mocked(renderBlocksToPdf).mock.calls;
  const blocks = calls.at(-1)?.[0] ?? [];
  return blocks
    .flatMap((b) => [...(b.head ?? []).map((p) => p.text), ...b.paragraphs.map((p) => p.text)])
    .join('\n');
}
