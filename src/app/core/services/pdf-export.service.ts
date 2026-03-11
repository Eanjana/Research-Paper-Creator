import { DOCUMENT } from '@angular/common';
import { inject, Injectable, signal } from '@angular/core';

import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';

import { ResearchPaper } from '../../features/paper/models/research-paper.interface';

/**
 * @description Export ResearchPaper to a print-ready PDF using jsPDF + html2canvas.
 * @author Anjana E
 * @date 11-03-2026
 */
@Injectable({ providedIn: 'root' })
export class PdfExportService {
  private readonly document = inject(DOCUMENT);

  private readonly _isExporting = signal<boolean>(false);
  private readonly _exportError = signal<string | null>(null);

  /**
   * @description Export in-progress state (readonly).
   */
  readonly isExporting = this._isExporting.asReadonly();

  /**
   * @description Latest export error message (readonly).
   */
  readonly exportError = this._exportError.asReadonly();

  /**
   * @description Export a paper to PDF (A4), auto-paginated, with page numbers.
   * @author Anjana E
   * @date 11-03-2026
   */
  async exportToPdf(paper: ResearchPaper): Promise<void> {
    this._isExporting.set(true);
    this._exportError.set(null);

    let container: HTMLDivElement | null = null;

    try {
      container = this.buildHiddenPaperContainer(paper);
      this.document.body.appendChild(container);

      const canvas = await html2canvas(container, {
        scale: Math.max(2, window.devicePixelRatio || 1),
        backgroundColor: '#ffffff',
        useCORS: true,
      });

      const pdf = new jsPDF({ orientation: 'p', unit: 'mm', format: 'a4' });

      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const margin = 12;

      const imgData = canvas.toDataURL('image/png');
      const imgWidth = pageWidth - margin * 2;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;

      const printableHeight = pageHeight - margin * 2;
      const totalPages = Math.max(1, Math.ceil(imgHeight / printableHeight));

      for (let pageIndex = 0; pageIndex < totalPages; pageIndex += 1) {
        if (pageIndex > 0) {
          pdf.addPage();
        }

        const offsetY = margin - pageIndex * printableHeight;
        pdf.addImage(imgData, 'PNG', margin, offsetY, imgWidth, imgHeight);
      }

      this.addPageNumbers(pdf, totalPages, margin);

      const filename = this.buildFileName(paper.title);
      pdf.save(filename);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'PDF export failed';
      this._exportError.set(message);
      throw err;
    } finally {
      if (container) {
        try {
          container.remove();
        } catch {
          // ignore DOM cleanup failures
        }
      }
      this._isExporting.set(false);
    }
  }

  /**
   * @description Create a hidden DOM container with formatted paper HTML.
   * @author Anjana E
   * @date 11-03-2026
   */
  private buildHiddenPaperContainer(paper: ResearchPaper): HTMLDivElement {
    const container = this.document.createElement('div');
    container.setAttribute('aria-hidden', 'true');

    container.style.position = 'fixed';
    container.style.left = '-10000px';
    container.style.top = '0';
    container.style.width = '794px'; // ~A4 width at 96dpi (for consistent layout)
    container.style.padding = '48px';
    container.style.background = '#ffffff';
    container.style.color = '#111111';

    container.innerHTML = this.buildPaperHtml(paper);
    return container;
  }

  /**
   * @description Build the printable HTML structure for the PDF.
   * @author Anjana E
   * @date 11-03-2026
   */
  private buildPaperHtml(paper: ResearchPaper): string {
    const safeTitle = this.escapeHtml(paper.title);
    const safeInstitution = this.escapeHtml(paper.institution);
    const authors = paper.authors.map((a) => this.escapeHtml(a)).join(', ');

    const section = (heading: string, body: string): string => {
      const safeHeading = this.escapeHtml(heading);
      const safeBody = this.escapeHtml(body).replace(/\n/g, '<br />');
      return `
        <section style="margin-top: 18px;">
          <h2 style="font-size: 16px; margin: 0 0 8px 0; font-weight: 700;">${safeHeading}</h2>
          <div style="font-size: 13.5px; line-height: 1.7; font-weight: 400;">${safeBody}</div>
        </section>
      `;
    };

    const refs =
      paper.references.length === 0
        ? `<div style="font-size: 13.5px; line-height: 1.7;">No references added.</div>`
        : `<ol style="margin: 0; padding-left: 22px; font-size: 13.5px; line-height: 1.7;">
            ${paper.references
              .map((r) => `<li style="margin: 0 0 6px 0;">${this.escapeHtml(r.citationText)}</li>`)
              .join('')}
          </ol>`;

    return `
      <div style="font-family: Georgia, 'Times New Roman', Times, serif;">
        <header>
          <h1 style="text-align: center; font-size: 22px; margin: 0; font-weight: 700;">${safeTitle}</h1>
          <div style="text-align: center; margin-top: 10px; font-size: 13.5px;">${authors}</div>
          <div style="text-align: center; margin-top: 4px; font-size: 13.5px;">${safeInstitution}</div>
          <hr style="margin: 16px 0; border: 0; border-top: 1px solid #d0d7de;" />
        </header>

        ${section('Abstract', paper.abstract)}
        ${section('Introduction', paper.introduction)}
        ${section('Literature Review', paper.literatureReview)}
        ${section('Methodology', paper.methodology)}
        ${section('Results', paper.results)}
        ${section('Conclusion', paper.conclusion)}

        <section style="margin-top: 18px;">
          <h2 style="font-size: 16px; margin: 0 0 8px 0; font-weight: 700;">References</h2>
          ${refs}
        </section>
      </div>
    `;
  }

  /**
   * @description Add page numbers to the PDF (bottom-right).
   * @author Anjana E
   * @date 11-03-2026
   */
  private addPageNumbers(pdf: jsPDF, totalPages: number, margin: number): void {
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();

    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(10);

    for (let i = 1; i <= totalPages; i += 1) {
      pdf.setPage(i);
      const label = `${i} / ${totalPages}`;
      pdf.text(label, pageWidth - margin, pageHeight - 8, { align: 'right' });
    }
  }

  /**
   * @description Build a safe filename using paper title + yyyy-mm-dd.
   * @author Anjana E
   * @date 11-03-2026
   */
  private buildFileName(title: string): string {
    const date = new Date();
    const yyyy = String(date.getFullYear());
    const mm = String(date.getMonth() + 1).padStart(2, '0');
    const dd = String(date.getDate()).padStart(2, '0');

    const safeTitle = title
      .trim()
      .replace(/[<>:"/\\|?*\u0000-\u001F]/g, '')
      .replace(/\s+/g, '-')
      .slice(0, 80);

    const finalTitle = safeTitle.length > 0 ? safeTitle : 'paper';
    return `${finalTitle}-${yyyy}-${mm}-${dd}.pdf`;
  }

  /**
   * @description Escape HTML to safely render user content in the export DOM.
   * @author Anjana E
   * @date 11-03-2026
   */
  private escapeHtml(value: string): string {
    return value
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }
}

