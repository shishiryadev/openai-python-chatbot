/** One line per paragraph; very long paragraphs are split at sentence ends. */
export function toLines(text: string) {
  return text.split(/\n+/).map(x => x.replace(/\s+/g, ' ').trim()).filter(Boolean)
    .flatMap(x => x.length > 500 ? x.match(/.{1,500}(?:[.!?](?=\s|$)|$)|.{1,500}/g)!.map(s => s.trim()).filter(Boolean) : [x]).slice(0, 600);
}

/** Files are read in the browser; only their text is saved. */
export async function readFile(file: File): Promise<string> {
  if (file.size > 5_000_000) throw new Error('Choose a file under 5 MB.');
  const ext = file.name.split('.').pop()?.toLowerCase();
  let text = '';
  if (ext === 'txt' || ext === 'md') text = await file.text();
  else if (ext === 'docx') {
    const mammoth = await import('mammoth');
    text = (await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() })).value;
  } else if (ext === 'pdf') {
    const pdf = await import('pdfjs-dist');
    pdf.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).toString();
    const doc = await pdf.getDocument({ data: await file.arrayBuffer() }).promise;
    for (let i = 1; i <= Math.min(doc.numPages, 40) && text.length < 100000; i++) {
      const page = await (await doc.getPage(i)).getTextContent();
      text += page.items.map((x: any) => x.str + (x.hasEOL ? '\n' : '')).join('') + '\n';
    }
    // PDF rows break mid-sentence, so rows are joined until a sentence ends
    text = text.replace(/([^.!?:\n])\n(?=\S)/g, '$1 ');
  } else throw new Error('Use a PDF, Word (.docx) or text file.');
  if (!text.trim()) throw new Error('No text was found in that file. Scanned pages are not supported.');
  return text;
}
