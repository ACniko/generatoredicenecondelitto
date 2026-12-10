export interface PdfBlock {
  type: 'title' | 'heading' | 'text';
  text: string;
  breakBefore?: boolean;
  keepTogether?: boolean;
}

export function textForPdf(value: string): string {
  return value.normalize('NFC').replace(/\\r\\n|\\n|\r\n?/g, '\n').replace(/\u00a0/g, ' ')
    .replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/[–—‑]/g, '-').replace(/…/g, '...');
}

export function documentBlocks(element: HTMLElement, selection?: number | 'all'): PdfBlock[] {
  const blocks: PdfBlock[] = [];
  let documentTitle: string | undefined;
  const pages = Array.from(element.querySelectorAll<HTMLElement>('.pdf-page'))
    .filter(page => selection === 'all' ||
      (selection === undefined ? !page.dataset.round : Number(page.dataset.round) === selection));
  for (const page of pages) {
    for (const node of page.querySelectorAll<HTMLElement>('h1, h2, h3, p, li')) {
      if (node.hasAttribute('data-pdf-skip')) continue;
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
        const list = node.tagName === 'LI' ? node.parentElement : null;
        const prefix = list?.tagName === 'OL' ? `${Array.from(list.children).indexOf(node) + 1}. ` : list ? '- ' : '';
        blocks.push({ type: 'text', text: prefix + text, keepTogether: node.hasAttribute('data-pdf-keep-together') });
      }
    }
  }
  return blocks;
}

export async function makeTextPdf(blocks: PdfBlock[], options: { organizer?: boolean; compact?: boolean } = {}) {
  const { jsPDF } = await import('jspdf');
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true });
  const left = 20, width = 170, top = 23, bottom = 273;
  const styles = {
    title: { size: 19, step: 9, before: 0, after: 5 },
    heading: { size: 13, step: 6.5, before: 3.5, after: 2.5 },
    text: options.compact ? { size: 10.5, step: 4.7, before: 0, after: 2.8 } : { size: 11, step: 5.2, before: 0, after: 3.2 },
  };
  const measured = blocks.map(block => {
    const style = styles[block.type];
    pdf.setFont('helvetica', block.type === 'text' ? 'normal' : 'bold');
    pdf.setFontSize(style.size);
    const lines: string[] = pdf.splitTextToSize(block.text, width);
    return { ...block, ...style, lines };
  });
  const minimumLines = (length: number, keepTogether?: boolean) => length <= (keepTogether ? 14 : 5) ? length : 3;
  const continuedTitles = new Map<number, string>();
  let title = '';
  let y = top;
  const nextPage = (continuation = true) => {
    pdf.addPage();
    y = top;
    if (options.compact && continuation && title) continuedTitles.set(pdf.getNumberOfPages(), title);
  };

  for (const [index, block] of measured.entries()) {
    const { type, lines, breakBefore, keepTogether, size, step, before, after } = block;
    if (breakBefore && y !== top) nextPage(false);
    if (type === 'title') title = block.text;
    if (type !== 'text' && y !== top) {
      let required = 0;
      for (let following = index; following < measured.length; following += 1) {
        const entry = measured[following];
        if (following > index && entry.breakBefore) break;
        if (entry.type === 'text') {
          required += (minimumLines(entry.lines.length, entry.keepTogether) - 1) * entry.step;
          break;
        }
        required += entry.before + entry.lines.length * entry.step + entry.after;
      }
      if (y + required > bottom && required <= bottom - top) nextPage();
    }
    pdf.setFont('helvetica', type === 'text' ? 'normal' : 'bold');
    pdf.setFontSize(size);
    pdf.setTextColor(type === 'text' ? '#18202a' : '#20384f');
    if (y !== top) y += before;

    let start = 0;
    while (start < lines.length) {
      const remaining = lines.length - start;
      const capacity = Math.floor((bottom - y) / step) + 1;
      if (capacity < (type === 'text' ? minimumLines(remaining, keepTogether) : 1)) {
        nextPage();
        continue;
      }
      let count = Math.min(remaining, capacity);
      if (type === 'text' && count < remaining && remaining - count < 3) count = remaining - 3;
      for (const line of lines.slice(start, start + count)) {
        pdf.text(line, left, y);
        y += step;
      }
      start += count;
      if (start < lines.length) nextPage();
    }
    y += after;
  }
  const pages = pdf.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    pdf.setPage(i);
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(9);
    pdf.setTextColor('#54606d');
    const continuedTitle = continuedTitles.get(i);
    if (continuedTitle) pdf.text(pdf.splitTextToSize(continuedTitle, width)[0], left, 12);
    const number = i + ' / ' + pages;
    if (options.organizer) {
      pdf.text("SPOILER - Riservato all'organizzatore", left, 289);
      pdf.text(number, left + width, 289, { align: 'right' });
    } else {
      pdf.text(number, 105, 289, { align: 'center' });
    }
  }
  return pdf;
}
