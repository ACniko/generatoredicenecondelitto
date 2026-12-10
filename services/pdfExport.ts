export interface PdfBlock {
  type: 'title' | 'heading' | 'text';
  text: string;
}

export function textForPdf(value: string): string {
  return value.normalize('NFC').replace(/\\r?\\n/g, '\n').replace(/\u00a0/g, ' ')
    .replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, '-').replace(/…/g, '...');
}

export function documentBlocks(element: HTMLElement, round?: number): PdfBlock[] {
  return Array.from(element.querySelectorAll<HTMLElement>('.pdf-page'))
    .filter(page => round === undefined ? !page.dataset.round : Number(page.dataset.round) === round)
    .flatMap(page => Array.from(page.querySelectorAll<HTMLElement>('h1, h2, p, li'))
      .map(node => ({
        type: node.tagName === 'H1' ? 'title' as const : node.tagName === 'H2' ? 'heading' as const : 'text' as const,
        text: textForPdf((node.tagName === 'LI' ? '- ' : '') + (node.textContent ?? '').trim()),
      }))
      .filter(block => block.text.trim()));
}

export async function makeTextPdf(blocks: PdfBlock[]) {
  const { jsPDF } = await import('jspdf');
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true });
  const left = 18, width = 174, bottom = 277;
  let y = 19;
  const newPage = () => { pdf.addPage(); y = 19; };
  for (const { type, text } of blocks) {
    const size = type === 'title' ? 19 : type === 'heading' ? 13 : 11;
    const lineHeight = size * 0.44;
    pdf.setFont('helvetica', type === 'text' ? 'normal' : 'bold');
    pdf.setFontSize(size);
    pdf.setTextColor(type === 'text' ? '#18202a' : '#20384f');
    const lines: string[] = pdf.splitTextToSize(text, width);
    if (y + Math.min(lines.length + (type === 'text' ? 0 : 2), 5) * lineHeight > bottom) newPage();
    for (const line of lines) {
      if (y > bottom) newPage();
      pdf.text(line, left, y);
      y += lineHeight;
    }
    y += type === 'title' ? 4 : 2.5;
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
