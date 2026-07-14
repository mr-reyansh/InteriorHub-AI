/**
 * PDF Report Generation Service
 * Generates professional design recommendation reports using PDFKit.
 */

const PDFDocument = require('pdfkit');
const { uploadFile } = require('./blobService');
const logger = require('../utils/logger');

// Brand colors
const BRAND_BLUE = '#2563EB';
const BRAND_TEAL = '#0EA5E9';
const BRAND_GREEN = '#10B981';
const TEXT_DARK = '#1E293B';
const TEXT_GRAY = '#64748B';
const BG_LIGHT = '#F8FAFC';

/**
 * Generate a PDF design recommendation report.
 * @param {Object} recommendation - Recommendation data from DB/AI
 * @param {Object} appointment - Appointment details
 * @param {Object} designer - Designer info
 * @param {Object} user - User info
 * @returns {Buffer} PDF buffer
 */
const generateRecommendationPDF = (recommendation, appointment, designer, user) => {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'A4',
      margins: { top: 50, bottom: 50, left: 60, right: 60 },
      info: {
        Title: 'InteriorHub AI - Design Recommendation Report',
        Author: designer.name,
        Subject: `Room Design for ${user.name}`,
        Creator: 'InteriorHub AI Platform',
      },
    });

    const buffers = [];
    doc.on('data', (chunk) => buffers.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(buffers)));
    doc.on('error', reject);

    // ─── Header ────────────────────────────────────────────────────────────
    // Blue header bar
    doc.rect(0, 0, doc.page.width, 80).fill(BRAND_BLUE);

    // Logo text
    doc.font('Helvetica-Bold').fontSize(22).fillColor('#FFFFFF')
      .text('InteriorHub AI', 60, 25, { baseline: 'middle' });

    doc.font('Helvetica').fontSize(11).fillColor('#BFDBFE')
      .text('Design Recommendation Report', 60, 52);

    // Report date
    doc.font('Helvetica').fontSize(9).fillColor('#BFDBFE')
      .text(`Generated: ${new Date().toLocaleDateString('en-US', { dateStyle: 'long' })}`, 0, 52, { align: 'right', width: doc.page.width - 60 });

    doc.moveDown(3);

    // ─── Client Info Section ────────────────────────────────────────────────
    doc.rect(60, 95, doc.page.width - 120, 70).fillAndStroke('#EFF6FF', '#BFDBFE');

    doc.font('Helvetica-Bold').fontSize(10).fillColor(BRAND_BLUE)
      .text('CLIENT INFORMATION', 75, 105);

    doc.font('Helvetica').fontSize(10).fillColor(TEXT_DARK)
      .text(`Client: ${user.name}`, 75, 120)
      .text(`Designer: ${designer.name}`, 75, 134)
      .text(`Room: ${appointment.room_type || 'Not specified'}`, 300, 120)
      .text(`Date: ${new Date(appointment.appointment_date).toLocaleDateString()}`, 300, 134);

    doc.moveDown(5);

    // ─── Style Overview ─────────────────────────────────────────────────────
    const rec = recommendation;
    const aiData = typeof rec.ai_analysis === 'string'
      ? JSON.parse(rec.ai_analysis || '{}')
      : rec.ai_analysis || {};

    doc.font('Helvetica-Bold').fontSize(14).fillColor(BRAND_BLUE)
      .text('Design Style Recommendation', 60, 180);

    doc.moveTo(60, 197).lineTo(doc.page.width - 60, 197)
      .stroke(BRAND_TEAL);

    doc.font('Helvetica-Bold').fontSize(11).fillColor(TEXT_DARK)
      .text(aiData.styleName || 'Contemporary Design', 60, 207);

    doc.font('Helvetica').fontSize(10).fillColor(TEXT_GRAY)
      .text(aiData.styleDescription || rec.style_description || 'A thoughtfully curated design recommendation tailored to your space.', 60, 222, {
        width: doc.page.width - 120,
        lineGap: 3,
      });

    doc.moveDown(1.5);

    // ─── Color Palette ──────────────────────────────────────────────────────
    const palette = aiData.colorPalette || JSON.parse(rec.color_palette || '[]');
    if (palette.length > 0) {
      doc.font('Helvetica-Bold').fontSize(12).fillColor(BRAND_BLUE)
        .text('Color Palette', 60, doc.y + 5);
      doc.moveDown(0.5);

      const swatchSize = 35;
      const swatchGap = 15;
      let swatchX = 60;
      const swatchY = doc.y;

      palette.slice(0, 5).forEach((color) => {
        try {
          doc.rect(swatchX, swatchY, swatchSize, swatchSize).fill(color.hex || '#CCCCCC');
          doc.font('Helvetica').fontSize(7).fillColor(TEXT_GRAY)
            .text(color.name || color.hex, swatchX, swatchY + swatchSize + 3, { width: swatchSize + swatchGap, align: 'center' });
          swatchX += swatchSize + swatchGap;
        } catch (_) { /* skip invalid hex */ }
      });

      doc.moveDown(4);
    }

    // ─── Furniture Suggestions ──────────────────────────────────────────────
    const furniture = aiData.furnitureSuggestions || JSON.parse(rec.furniture_suggestions || '[]');
    if (furniture.length > 0) {
      doc.font('Helvetica-Bold').fontSize(12).fillColor(BRAND_BLUE)
        .text('Furniture Recommendations');
      doc.moveDown(0.3);

      furniture.slice(0, 8).forEach((item, i) => {
        const name = typeof item === 'string' ? item : item.name;
        const priority = item.priority || 'essential';
        const cost = item.estimatedCost ? `~$${item.estimatedCost.toLocaleString()}` : '';

        doc.circle(68, doc.y + 5, 3).fill(priority === 'essential' ? BRAND_BLUE : BRAND_GREEN);
        doc.font('Helvetica').fontSize(10).fillColor(TEXT_DARK)
          .text(`${name}${cost ? '  ' + cost : ''}`, 80, doc.y - 5, { lineGap: 2 });
        doc.moveDown(0.4);
      });
    }

    doc.moveDown(0.5);

    // ─── Budget Breakdown ───────────────────────────────────────────────────
    if (rec.estimated_budget || aiData.estimatedBudget) {
      const budget = rec.estimated_budget || aiData.estimatedBudget;
      const breakdown = aiData.budgetBreakdown || JSON.parse(rec.budget_breakdown || '{}');

      doc.font('Helvetica-Bold').fontSize(12).fillColor(BRAND_BLUE)
        .text('Budget Estimate');
      doc.moveDown(0.3);

      doc.rect(60, doc.y, doc.page.width - 120, 25).fill('#EFF6FF');
      doc.font('Helvetica-Bold').fontSize(11).fillColor(BRAND_BLUE)
        .text(`Total Estimated Budget: $${Number(budget).toLocaleString()}`, 70, doc.y - 20);

      doc.moveDown(1.5);

      const categories = Object.entries(breakdown).slice(0, 6);
      categories.forEach(([category, amount]) => {
        const pct = ((amount / budget) * 100).toFixed(0);
        const barWidth = Math.round((doc.page.width - 200) * (amount / budget));

        doc.font('Helvetica').fontSize(9).fillColor(TEXT_DARK)
          .text(category.charAt(0).toUpperCase() + category.slice(1), 60, doc.y, { continued: false });

        const barY = doc.y;
        doc.rect(140, barY - 10, barWidth, 10).fill(BRAND_TEAL);
        doc.font('Helvetica').fontSize(9).fillColor(TEXT_GRAY)
          .text(`$${Number(amount).toLocaleString()} (${pct}%)`, 140 + barWidth + 5, barY - 10);

        doc.moveDown(0.5);
      });
    }

    // ─── Timeline ───────────────────────────────────────────────────────────
    const weeks = rec.timeline_weeks || aiData.timelineWeeks || 4;
    doc.moveDown(0.5);
    doc.font('Helvetica-Bold').fontSize(12).fillColor(BRAND_BLUE).text('Timeline');
    doc.font('Helvetica').fontSize(10).fillColor(TEXT_DARK)
      .text(`Estimated project duration: ${weeks} weeks`, { lineGap: 3 });

    // ─── Footer ─────────────────────────────────────────────────────────────
    const footerY = doc.page.height - 60;
    doc.rect(0, footerY, doc.page.width, 60).fill(BRAND_BLUE);
    doc.font('Helvetica').fontSize(8).fillColor('#BFDBFE')
      .text('Generated by InteriorHub AI Platform  •  www.interiorrhub.ai  •  Confidential', 0, footerY + 22, {
        align: 'center',
        width: doc.page.width,
      });

    doc.end();
  });
};

/**
 * Generate PDF and upload to Azure Blob.
 * @returns {{ url, blobName }}
 */
const generateAndUploadReport = async (recommendation, appointment, designer, user) => {
  try {
    const pdfBuffer = await generateRecommendationPDF(recommendation, appointment, designer, user);
    const fileName = `report-${appointment.id}-${Date.now()}.pdf`;
    const result = await uploadFile(pdfBuffer, 'reports', fileName, 'application/pdf', false);
    logger.info(`PDF report generated and uploaded: ${result.blobName}`);
    return result;
  } catch (error) {
    logger.error('PDF generation failed:', error.message);
    throw error;
  }
};

module.exports = { generateRecommendationPDF, generateAndUploadReport };
