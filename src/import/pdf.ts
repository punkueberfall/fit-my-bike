import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'

/** Text of a PDF with table columns kept apart by tabs, one line per printed row. */
export async function pdfText(file: File): Promise<string> {
  const pdfjs = await import('pdfjs-dist')
  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl
  const task = pdfjs.getDocument({ data: await file.arrayBuffer() })
  const doc = await task.promise
  const lines: string[] = []
  for (let n = 1; n <= doc.numPages; n++) {
    const { items } = await (await doc.getPage(n)).getTextContent()
    const words = items
      .filter((i) => 'str' in i)
      .filter((i) => i.str.trim())
      .map((i) => ({ text: i.str.trim(), x: i.transform[4] as number, y: i.transform[5] as number, w: i.width, h: i.height || 8 }))
      .sort((a, b) => b.y - a.y || a.x - b.x)
    let row: typeof words = []
    const flush = () => {
      row.sort((a, b) => a.x - b.x)
      lines.push(row.reduce((s, w, i) => s + (i ? (w.x - (row[i - 1].x + row[i - 1].w) > w.h * 0.6 ? '\t' : ' ') : '') + w.text, ''))
      row = []
    }
    for (const w of words) {
      if (row.length && Math.abs(row[0].y - w.y) > w.h * 0.5) flush()
      row.push(w)
    }
    if (row.length) flush()
  }
  await task.destroy()
  return lines.join('\n')
}
