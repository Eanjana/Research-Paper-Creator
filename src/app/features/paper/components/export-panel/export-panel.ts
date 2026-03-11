import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';

import { PdfExportService } from '../../../../core/services/pdf-export.service';
import { ResearchPaper } from '../../models/research-paper.interface';

@Component({
  selector: 'app-export-panel',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './export-panel.html',
  styleUrl: './export-panel.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ExportPanelComponent {
  readonly paper = input.required<ResearchPaper>();

  readonly pdfExportService = inject(PdfExportService);

  readonly isBusy = computed<boolean>(() => this.pdfExportService.isExporting());

  async downloadPdf(): Promise<void> {
    await this.pdfExportService.exportToPdf(this.paper());
  }
}
