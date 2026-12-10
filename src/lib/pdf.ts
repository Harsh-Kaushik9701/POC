function pdfEscape(text: string): string {
  return text.replace(/[^\x20-\x7e]/g, "?").replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
}

export type EmployeePdfRow = {
  code: string;
  name: string;
  department: string;
  type: string;
  status: string;
  rate: string;
};

/**
 * Generates a clean, standards-compliant multi-page PDF 1.4 document with zero external dependencies.
 */
export function buildEmployeePdf(title: string, subtitle: string, rows: EmployeePdfRow[]): Buffer {
  const pageWidth = 842; // A4 landscape
  const pageHeight = 595;
  const margin = 40;
  const rowHeight = 16;
  const rowsPerPage = 27;

  const chunks: EmployeePdfRow[][] = [];
  for (let i = 0; i < Math.max(rows.length, 1); i += rowsPerPage) {
    chunks.push(rows.slice(i, i + rowsPerPage));
  }

  const objects: string[] = [];
  const addObj = (body: string) => {
    objects.push(body);
    return objects.length;
  };

  const catalogId = addObj("");
  const pagesId = addObj("");
  const fontRegularId = addObj("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>");
  const fontBoldId = addObj("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>");

  const pageIds: number[] = [];

  for (let p = 0; p < chunks.length; p++) {
    const slice = chunks[p];
    const lines: string[] = [];

    // Header
    lines.push("BT");
    lines.push(`/F2 16 Tf ${margin} ${pageHeight - 44} Td (${pdfEscape(title)}) Tj`);
    lines.push("ET");
    lines.push("BT");
    lines.push(`/F1 9 Tf ${margin} ${pageHeight - 60} Td (${pdfEscape(`${subtitle} · Page ${p + 1} of ${chunks.length}`)}) Tj`);
    lines.push("ET");

    // Table header
    const headerY = pageHeight - 88;
    lines.push(`0.85 w ${margin} ${headerY - 4} m ${pageWidth - margin} ${headerY - 4} l S`);
    const cols = [
      { x: margin, label: "ID", w: 60 },
      { x: margin + 65, label: "Name", w: 190 },
      { x: margin + 260, label: "Department", w: 160 },
      { x: margin + 425, label: "Type", w: 110 },
      { x: margin + 540, label: "Status", w: 90 },
      { x: margin + 640, label: "Normal rate", w: 110 },
    ];
    for (const c of cols) {
      lines.push(`BT /F2 9 Tf ${c.x} ${headerY} Td (${pdfEscape(c.label)}) Tj ET`);
    }

    // Rows
    slice.forEach((r, idx) => {
      const y = headerY - 20 - idx * rowHeight;
      const vals = [r.code, r.name.slice(0, 32), r.department.slice(0, 26), r.type.slice(0, 18), r.status, r.rate];
      vals.forEach((val, ci) => {
        lines.push(`BT /F1 9 Tf ${cols[ci].x} ${y} Td (${pdfEscape(val)}) Tj ET`);
      });
    });

    const stream = lines.join("\n");
    const contentId = addObj(`<< /Length ${Buffer.byteLength(stream, "latin1")} >>\nstream\n${stream}\nendstream`);
    const pageId = addObj(
      `<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] /Resources << /Font << /F1 ${fontRegularId} 0 R /F2 ${fontBoldId} 0 R >> >> /Contents ${contentId} 0 R >>`,
    );
    pageIds.push(pageId);
  }

  objects[catalogId - 1] = `<< /Type /Catalog /Pages ${pagesId} 0 R >>`;
  objects[pagesId - 1] = `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pageIds.length} >>`;

  let out = "%PDF-1.4\n";
  const offsets: number[] = [0];
  for (let i = 0; i < objects.length; i++) {
    offsets.push(Buffer.byteLength(out, "latin1"));
    out += `${i + 1} 0 obj\n${objects[i]}\nendobj\n`;
  }
  const xrefOffset = Buffer.byteLength(out, "latin1");
  out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i++) {
    out += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  out += `trailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  return Buffer.from(out, "latin1");
}
