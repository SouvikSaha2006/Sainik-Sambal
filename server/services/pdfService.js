/**
 * @fileoverview Official A4 PDF dossier generator for SAINIK SAMBAL using PDFKit.
 * Renders a ReportLab-quality institutional brief with Regimental Olive & Brass
 * styling, vector verification stamp, document checklist, and clickable URLs.
 */

import crypto from 'node:crypto';
import PDFDocument from 'pdfkit';
import { DEFAULT_LANGUAGE, PDF_LAYOUT } from '../config/constants.js';

const { COLORS } = PDF_LAYOUT;

/**
 * Generates a unique brief reference identifier in `SS-BRIEF-YYYYMMDD-XXXX` format.
 * @param {Date} [now=new Date()] - Reference timestamp.
 * @returns {string} Unique reference ID.
 */
function generateReferenceId(now = new Date()) {
  const datePart = now.toISOString().slice(0, 10).replace(/-/g, '');
  const randomPart = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `SS-BRIEF-${datePart}-${randomPart}`;
}

/**
 * Creates a configured A4 PDFKit document instance.
 * @returns {PDFKit.PDFDocument} New PDFDocument instance.
 */
function createPdfDocument() {
  return new PDFDocument({
    size: PDF_LAYOUT.PAGE_SIZE,
    margins: { ...PDF_LAYOUT.MARGINS },
    bufferPages: true,
    info: {
      Title: 'SAINIK SAMBAL — Civilian Welfare Action Brief',
      Author: 'SAINIK SAMBAL',
      Subject: 'Indian Armed Forces Family Welfare Guidance',
    },
  });
}

/**
 * Attaches stream completion and error handlers to settle the PDF promise safely once.
 * @param {PDFKit.PDFDocument} doc - Active PDFKit document.
 * @param {import('node:stream').Writable} writableStream - Destination writable stream.
 * @param {() => void} resolve - Promise resolve callback.
 * @param {(err: Error) => void} reject - Promise reject callback.
 */
function attachStreamHandlers(doc, writableStream, resolve, reject) {
  let settled = false;
  const fail = (err) => {
    if (settled) return;
    settled = true;
    reject(err);
  };

  doc.on('error', fail);
  writableStream.on('error', fail);
  writableStream.on('finish', () => {
    if (settled) return;
    settled = true;
    resolve();
  });
}

/**
 * Draws a rotated double-bordered vector verification stamp.
 * @param {PDFKit.PDFDocument} doc - Active PDFKit document.
 * @param {number} centerX - Center X coordinate.
 * @param {number} centerY - Center Y coordinate.
 */
function drawVerificationStamp(doc, centerX, centerY) {
  doc.save();
  doc.translate(centerX, centerY);
  doc.rotate(-10);

  const width = 166;
  const height = 42;
  const x = -width / 2;
  const y = -height / 2;

  doc.rect(x, y, width, height).lineWidth(1.4).strokeOpacity(0.85).stroke(COLORS.brass);
  doc
    .rect(x + 3, y + 3, width - 6, height - 6)
    .lineWidth(0.7)
    .strokeOpacity(0.85)
    .stroke(COLORS.olive);

  doc
    .fillColor(COLORS.brass)
    .fillOpacity(0.9)
    .font('Helvetica-Bold')
    .fontSize(6.5)
    .text('VERIFIED OFFICIAL SOURCES', x + 6, y + 8, { width: width - 12, align: 'center' });

  doc
    .fillColor(COLORS.olive)
    .font('Helvetica-Bold')
    .fontSize(5.5)
    .text('CIVILIAN WELFARE GUIDANCE', x + 6, y + 18, { width: width - 12, align: 'center' })
    .text('NOT FOR CLASSIFIED USE', x + 6, y + 26, { width: width - 12, align: 'center' });

  doc.restore();
}

/**
 * Draws the top institutional Regimental Olive header banner with Muted Brass accent.
 * @param {PDFKit.PDFDocument} doc - Active PDFKit document.
 * @param {string} referenceId - Generated brief reference ID.
 * @param {string} timestampLabel - Formatted UTC timestamp.
 */
function drawHeaderBanner(doc, referenceId, timestampLabel) {
  const pageWidth = doc.page.width;
  const bannerHeight = PDF_LAYOUT.HEADER_BANNER_HEIGHT;

  doc.rect(0, 0, pageWidth, bannerHeight).fill(COLORS.olive);
  doc.rect(0, bannerHeight, pageWidth, PDF_LAYOUT.ACCENT_BAR_HEIGHT).fill(COLORS.brass);

  doc
    .fillColor(COLORS.alabaster)
    .font('Helvetica-Bold')
    .fontSize(14)
    .text('SAINIK SAMBAL — CIVILIAN WELFARE ACTION BRIEF', 48, 22, { width: 360 });

  doc
    .fillColor(COLORS.brass)
    .font('Helvetica')
    .fontSize(9.5)
    .text('AI-Powered Support for Military Families', 48, 43);

  doc
    .fillColor(COLORS.alabaster)
    .font('Helvetica-Bold')
    .fontSize(8)
    .text(`REF: ${referenceId}`, pageWidth - 210, 24, { width: 162, align: 'right' });

  doc
    .fillColor(COLORS.border)
    .font('Helvetica')
    .fontSize(7.5)
    .text(timestampLabel, pageWidth - 210, 38, { width: 162, align: 'right' });
}

/**
 * Draws the Soft Linen context metadata strip and verification stamp.
 * @param {PDFKit.PDFDocument} doc - Active PDFKit document.
 * @param {object} briefData - Normalized brief payload.
 */
function drawContextStrip(doc, briefData) {
  const { userContext = {}, language = DEFAULT_LANGUAGE } = briefData;
  const stripY = PDF_LAYOUT.CONTEXT_STRIP_Y;
  const stripWidth = doc.page.width - 96;
  const stripHeight = PDF_LAYOUT.CONTEXT_STRIP_HEIGHT;

  doc.roundedRect(48, stripY, stripWidth, stripHeight, 4).fillAndStroke(COLORS.linen, COLORS.border);

  doc
    .fillColor(COLORS.olive)
    .font('Helvetica-Bold')
    .fontSize(8)
    .text('APPLIED FAMILY CONTEXT', 60, stripY + 10);

  const contextSummary = [
    `Branch: ${userContext.branch || 'All'}`,
    `Status: ${userContext.status || 'All'}`,
    `Category: ${userContext.category || 'All'}`,
    `Language: ${String(language).toUpperCase()}`,
  ].join('   •   ');

  doc
    .fillColor(COLORS.ink)
    .font('Helvetica')
    .fontSize(8.5)
    .text(contextSummary, 60, stripY + 23, { width: 315 });

  doc
    .fillColor(COLORS.slate)
    .font('Helvetica-Bold')
    .fontSize(8)
    .text('OPSEC CHECK: PASSED / CIVILIAN ONLY', 60, stripY + 38);

  drawVerificationStamp(doc, doc.page.width - 138, stripY + 28);
  doc.y = stripY + stripHeight + 18;
}

/**
 * Draws a section heading with a Muted Brass underline, adding a page break if near bottom.
 * @param {PDFKit.PDFDocument} doc - Active PDFKit document.
 * @param {string} title - Section heading title.
 */
function drawSectionHeading(doc, title) {
  if (doc.y > doc.page.height - PDF_LAYOUT.PAGE_BREAK_HEADING) {
    doc.addPage();
  }

  doc.fillColor(COLORS.olive).font('Helvetica-Bold').fontSize(11).text(title, 48, doc.y);

  const lineY = doc.y + 3;
  doc.moveTo(48, lineY).lineTo(doc.page.width - 48, lineY).lineWidth(1).stroke(COLORS.brass);
  doc.y = lineY + 8;
}

/**
 * Draws Section 1: Executive Guidance text block.
 * @param {PDFKit.PDFDocument} doc - Active PDFKit document.
 * @param {string} answer - Sanitized guidance summary.
 */
function drawExecutiveGuidanceSection(doc, answer) {
  drawSectionHeading(doc, '1. EXECUTIVE GUIDANCE');
  doc
    .fillColor(COLORS.ink)
    .font('Helvetica')
    .fontSize(10)
    .text(answer.trim(), 48, doc.y, { width: doc.page.width - 96, lineGap: 3 });
  doc.moveDown(1.1);
}

/**
 * Draws Section 2: Sequenced Next Steps with brass indicator bars.
 * @param {PDFKit.PDFDocument} doc - Active PDFKit document.
 * @param {string[]} nextSteps - Ordered action steps.
 */
function drawNextStepsSection(doc, nextSteps) {
  if (!Array.isArray(nextSteps) || nextSteps.length === 0) return;

  drawSectionHeading(doc, '2. SEQUENCED NEXT STEPS');
  nextSteps.forEach((step, idx) => {
    if (doc.y > doc.page.height - PDF_LAYOUT.PAGE_BREAK_STEP) {
      doc.addPage();
    }

    const itemY = doc.y;
    const textWidth = doc.page.width - 114;
    const label = `${idx + 1}. ${step}`;
    const textHeight = doc.heightOfString(label, { width: textWidth, lineGap: 2 });

    doc.rect(52, itemY + 1, 3, Math.max(12, textHeight)).fill(COLORS.brass);
    doc
      .fillColor(COLORS.ink)
      .font('Helvetica')
      .fontSize(9.5)
      .text(label, 62, itemY, { width: textWidth, lineGap: 2 });

    doc.y = Math.max(doc.y, itemY + textHeight) + 6;
  });
  doc.moveDown(0.7);
}

/**
 * Draws Section 3: Required Documents Checklist with checkbox outlines.
 * @param {PDFKit.PDFDocument} doc - Active PDFKit document.
 * @param {string[]} docsNeeded - Required document labels.
 */
function drawDocumentsChecklistSection(doc, docsNeeded) {
  if (!Array.isArray(docsNeeded) || docsNeeded.length === 0) return;

  drawSectionHeading(doc, '3. REQUIRED DOCUMENTS CHECKLIST');
  docsNeeded.forEach((docLabel) => {
    if (doc.y > doc.page.height - PDF_LAYOUT.PAGE_BREAK_ITEM) {
      doc.addPage();
    }

    const itemY = doc.y;
    doc.rect(52, itemY + 1, 9, 9).lineWidth(1).stroke(COLORS.olive);
    doc
      .fillColor(COLORS.ink)
      .font('Helvetica')
      .fontSize(9.5)
      .text(docLabel, 68, itemY, { width: doc.page.width - 116 });

    doc.y += 5;
  });
  doc.moveDown(0.8);
}

/**
 * Draws Section 4: Verified Official Portals with clickable hyperlinks.
 * @param {PDFKit.PDFDocument} doc - Active PDFKit document.
 * @param {Array<{ title: string, officialSourceUrl?: string }>} citedSchemes - Grounded portals.
 */
function drawCitedSchemesSection(doc, citedSchemes) {
  if (!Array.isArray(citedSchemes) || citedSchemes.length === 0) return;

  drawSectionHeading(doc, '4. VERIFIED OFFICIAL PORTALS');
  citedSchemes.forEach((scheme) => {
    if (doc.y > doc.page.height - PDF_LAYOUT.PAGE_BREAK_ITEM) {
      doc.addPage();
    }

    doc
      .fillColor(COLORS.olive)
      .font('Helvetica-Bold')
      .fontSize(9.5)
      .text(`• ${scheme.title}`, 52, doc.y, { width: doc.page.width - 104 });

    if (scheme.officialSourceUrl) {
      doc
        .fillColor(COLORS.linkBlue)
        .font('Helvetica')
        .fontSize(8.5)
        .text(scheme.officialSourceUrl, 62, doc.y + 1, {
          link: scheme.officialSourceUrl,
          underline: true,
        });
    }
    doc.y += 6;
  });
}

/**
 * Stamps the Safety Red footer border, disclaimer, and page numbers across all buffered pages.
 * @param {PDFKit.PDFDocument} doc - Active PDFKit document with `bufferPages: true`.
 */
function drawFootersOnAllPages(doc) {
  const range = doc.bufferedPageRange();
  const totalPages = range.count;

  for (let i = 0; i < totalPages; i += 1) {
    doc.switchToPage(range.start + i);
    const footerY = doc.page.height - PDF_LAYOUT.FOOTER_OFFSET_Y;

    doc
      .moveTo(48, footerY)
      .lineTo(doc.page.width - 48, footerY)
      .lineWidth(1.2)
      .stroke(COLORS.safetyRed);

    doc
      .fillColor(COLORS.slate)
      .font('Helvetica')
      .fontSize(7.5)
      .text(PDF_LAYOUT.FOOTER_DISCLAIMER, 48, footerY + 8, { width: doc.page.width - 170 });

    doc
      .fillColor(COLORS.olive)
      .font('Helvetica-Bold')
      .fontSize(8)
      .text(`Page ${i + 1} of ${totalPages}`, doc.page.width - 118, footerY + 10, {
        width: 70,
        align: 'right',
      });
  }
}

/**
 * Renders a stamped, A4 institutional welfare brief PDF into the target writable stream.
 *
 * @param {object} briefData - Sanitized welfare brief data.
 * @param {string} briefData.answer - Executive guidance summary text.
 * @param {string[]} [briefData.nextSteps=[]] - Sequenced next steps.
 * @param {string[]} [briefData.documentsNeeded=[]] - Required documents checklist.
 * @param {Array<{ title: string, officialSourceUrl: string }>} [briefData.citedSchemes=[]] - Grounded portals.
 * @param {object} [briefData.userContext={}] - Family context `{ branch, status, category }`.
 * @param {string} [briefData.language='en'] - Requested language code.
 * @param {import('node:stream').Writable} writableStream - Destination writable stream.
 * @returns {Promise<void>} Resolves once the PDF stream has finished writing.
 */
export function generateWelfareBriefPdf(briefData, writableStream) {
  if (!briefData || typeof briefData.answer !== 'string' || !briefData.answer.trim()) {
    return Promise.reject(new Error('Valid briefData with a non-empty answer is required.'));
  }

  return new Promise((resolve, reject) => {
    const doc = createPdfDocument();
    attachStreamHandlers(doc, writableStream, resolve, reject);
    doc.pipe(writableStream);

    const now = new Date();
    const referenceId = generateReferenceId(now);
    const timestampLabel = `${now.toISOString().replace('T', ' ').slice(0, 19)} UTC`;

    drawHeaderBanner(doc, referenceId, timestampLabel);
    drawContextStrip(doc, briefData);
    drawExecutiveGuidanceSection(doc, briefData.answer);
    drawNextStepsSection(doc, briefData.nextSteps);
    drawDocumentsChecklistSection(doc, briefData.documentsNeeded);
    drawCitedSchemesSection(doc, briefData.citedSchemes);
    drawFootersOnAllPages(doc);

    doc.end();
  });
}
