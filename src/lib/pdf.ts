import QRCode from "qrcode";

function pdfEscape(text: string): string {
  return text.replace(/[^\x20-\x7e]/g, "?").replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
}

export type IdCardFormat = "letter" | "a4" | "a3" | "cr80";

export type IdCardData = {
  uuid: string;
  code: string;
  name: string;
  department: string;
};

const CARD_LAYOUTS: Record<IdCardFormat, { width: number; height: number; cols: number; rows: number; margin: number; gap: number }> = {
  letter: { width: 612, height: 792, cols: 2, rows: 4, margin: 36, gap: 14 },
  a4: { width: 595.28, height: 841.89, cols: 2, rows: 4, margin: 32, gap: 14 },
  a3: { width: 841.89, height: 1190.55, cols: 3, rows: 6, margin: 32, gap: 12 },
  cr80: { width: 242.65, height: 153, cols: 1, rows: 1, margin: 6, gap: 0 },
};

/**
 * Generates a print-ready ID Cards PDF with crisp vector QR codes for each employee UUID.
 */
export function buildIdCardsPdf(format: IdCardFormat, companyName: string, cards: IdCardData[]): Buffer {
  const layout = CARD_LAYOUTS[format];
  const perPage = layout.cols * layout.rows;
  const cardW = (layout.width - layout.margin * 2 - layout.gap * (layout.cols - 1)) / layout.cols;
  const cardH = (layout.height - layout.margin * 2 - layout.gap * (layout.rows - 1)) / layout.rows;

  const chunks: IdCardData[][] = [];
  for (let i = 0; i < Math.max(cards.length, 1); i += perPage) {
    chunks.push(cards.slice(i, i + perPage));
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

  for (const slice of chunks) {
    const lines: string[] = [];

    slice.forEach((card, idx) => {
      const col = idx % layout.cols;
      const row = Math.floor(idx / layout.cols);
      const x = layout.margin + col * (cardW + layout.gap);
      const y = layout.height - layout.margin - (row + 1) * cardH - row * layout.gap;

      // Dashed cut-guide card border
      lines.push("q [3 3] 0 d 0.6 w 0.72 0.72 0.74 RG");
      lines.push(`${x.toFixed(2)} ${y.toFixed(2)} ${cardW.toFixed(2)} ${cardH.toFixed(2)} re S Q`);

      // Top dark header + gold accent stripe
      const headerH = 24;
      lines.push(`0.07 0.07 0.08 rg ${x.toFixed(2)} ${(y + cardH - headerH).toFixed(2)} ${cardW.toFixed(2)} ${headerH} re f`);
      lines.push(`0.79 0.64 0.15 rg ${x.toFixed(2)} ${(y + cardH - headerH - 2.5).toFixed(2)} ${cardW.toFixed(2)} 2.5 re f`);
      lines.push(`0.95 0.94 0.91 rg BT /F2 9 Tf ${(x + 10).toFixed(2)} ${(y + cardH - 16).toFixed(2)} Td (${pdfEscape(companyName.slice(0, 32))}) Tj ET`);

      // Vector QR code of employee UUID on the right
      const qr = QRCode.create(card.uuid, { errorCorrectionLevel: "M" });
      const count = qr.modules.size;
      const qrBox = Math.min(cardH - headerH - 22, cardW * 0.4, 84);
      const cell = qrBox / count;
      const qrX = x + cardW - qrBox - 12;
      const qrY = y + (cardH - headerH - 2.5 - qrBox) / 2;

      lines.push(`1 1 1 rg ${(qrX - 3).toFixed(2)} ${(qrY - 3).toFixed(2)} ${(qrBox + 6).toFixed(2)} ${(qrBox + 6).toFixed(2)} re f`);
      lines.push(`0.5 w 0.85 0.85 0.87 RG ${(qrX - 3).toFixed(2)} ${(qrY - 3).toFixed(2)} ${(qrBox + 6).toFixed(2)} ${(qrBox + 6).toFixed(2)} re S`);
      lines.push("0 0 0 rg");
      for (let r = 0; r < count; r++) {
        for (let c = 0; c < count; c++) {
          if (qr.modules.get(r, c)) {
            const rx = qrX + c * cell;
            const ry = qrY + (count - 1 - r) * cell;
            lines.push(`${rx.toFixed(2)} ${ry.toFixed(2)} ${cell.toFixed(2)} ${cell.toFixed(2)} re f`);
          }
        }
      }

      // Employee details on the left
      const textMaxW = cardW - qrBox - 30;
      const maxChars = Math.max(12, Math.floor(textMaxW / 6.2));
      const words = card.name.split(/\s+/);
      let line1 = "";
      let line2 = "";
      for (const w of words) {
        if ((line1 + " " + w).trim().length <= maxChars) {
          line1 = (line1 + " " + w).trim();
        } else {
          line2 = (line2 + " " + w).trim();
        }
      }

      lines.push("0.09 0.09 0.1 rg");
      lines.push(`BT /F2 11.5 Tf ${(x + 10).toFixed(2)} ${(y + cardH - 46).toFixed(2)} Td (${pdfEscape(line1)}) Tj ET`);
      if (line2) {
        lines.push(`BT /F2 11.5 Tf ${(x + 10).toFixed(2)} ${(y + cardH - 60).toFixed(2)} Td (${pdfEscape(line2.slice(0, maxChars))}) Tj ET`);
      }

      const metaY = line2 ? y + cardH - 77 : y + cardH - 64;
      lines.push("0.36 0.36 0.4 rg");
      lines.push(`BT /F2 9 Tf ${(x + 10).toFixed(2)} ${metaY.toFixed(2)} Td (${pdfEscape(`ID: ${card.code}`)}) Tj ET`);
      if (card.department) {
        lines.push(`BT /F1 8.5 Tf ${(x + 10).toFixed(2)} ${(metaY - 13).toFixed(2)} Td (${pdfEscape(card.department.slice(0, maxChars + 4))}) Tj ET`);
      }

      // Subtle footer
      lines.push("0.55 0.55 0.58 rg");
      lines.push(`BT /F1 7 Tf ${(x + 10).toFixed(2)} ${(y + 8).toFixed(2)} Td (EMPLOYEE ID CARD) Tj ET`);
    });

    const stream = lines.join("\n");
    const contentId = addObj(`<< /Length ${Buffer.byteLength(stream, "latin1")} >>\nstream\n${stream}\nendstream`);
    const pageId = addObj(
      `<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${layout.width} ${layout.height}] /Resources << /Font << /F1 ${fontRegularId} 0 R /F2 ${fontBoldId} 0 R >> >> /Contents ${contentId} 0 R >>`,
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
