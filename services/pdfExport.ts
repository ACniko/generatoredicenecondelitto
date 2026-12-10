export interface PdfBlock {
  type: 'title' | 'heading' | 'text';
  text: string;
  breakBefore?: boolean;
}

export function textForPdf(value: string): string {
  return value.normalize('NFC').replace(/\\r?\\n/g, '\n').replace(/\u00a0/g, ' ')
    .replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, '-').replace(/…/g, '...');
}

export function documentBlocks(element: HTMLElement, selection?: number | 'all'): PdfBlock[] {
  const blocks: PdfBlock[] = [];
  let documentTitle: string | undefined;
  const pages = Array.from(element.querySelectorAll<HTMLElement>('.pdf-page'))
    .filter(page => selection === 'all' ||
      (selection === undefined ? !page.dataset.round : Number(page.dataset.round) === selection));
  for (const page of pages) {
    for (const node of page.querySelectorAll<HTMLElement>('h1, h2, h3, p, li')) {
      const text = textForPdf((node.textContent ?? '').trim());
      if (!text) continue;
      if (node.tagName === 'H1') {
        if (documentTitle === undefined) {
          documentTitle = text;
          blocks.push({ type: 'title', text });
        } else if (text !== documentTitle) {
          const startsRound = selection === 'all' && Boolean(page.dataset.round);
          blocks.push({ type: startsRound ? 'title' : 'heading', text, breakBefore: startsRound });
        }
      } else if (node.tagName === 'H2' || node.tagName === 'H3') {
        blocks.push({ type: 'heading', text });
      } else {
        blocks.push({ type: 'text', text: node.tagName === 'LI' ? '- ' + text : text });
      }
    }
  }
  return blocks;
}

export async function makeTextPdf(blocks: PdfBlock[]) {
  const { jsPDF } = await import('jspdf');
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true });
  const left = 20, width = 170, top = 23, bottom = 273;
  const style = {
    title: { size: 19, step: 9, before: 0, after: 6 },
    heading: { size: 13, step: 6.5, before: 4, after: 3 },
    text: { size: 11, step: 5.2, before: 0, after: 3.2 },
  };
  let y = top;
  for (const { type, text, breakBefore } of blocks) {
    if (breakBefore && y !== top) { pdf.addPage(); y = top; }
    const { size, step, before, after } = style[type];
    pdf.setFont('helvetica', type === 'text' ? 'normal' : 'bold');
    pdf.setFontSize(size);
    pdf.setTextColor(type === 'text' ? '#18202a' : '#20384f');
    const lines: string[] = pdf.splitTextToSize(text, width);
    const protectedLines = type === 'text' ? Math.min(lines.length, 2) : lines.length;
    const reserve = type === 'text' ? 0 : after + style.text.step * 2;
    if (y + before + protectedLines * step + reserve > bottom) { pdf.addPage(); y = top; }
    if (y !== top) y += before;
    for (const line of lines) {
      if (y > bottom) { pdf.addPage(); y = top; }
      pdf.text(line, left, y);
      y += step;
    }
    y += after;
  }
  const pages = pdf.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    pdf.setPage(i);
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(9);
    pdf.setTextColor('#54606d');
    pdf.text(i + ' / ' + pages, 105, 289, { align: 'center' });
  }
  return pdf;
}
