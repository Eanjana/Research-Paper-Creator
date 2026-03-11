import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import { ResearchPaper } from '../../models/research-paper.interface';

@Component({
  selector: 'app-paper-preview',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './paper-preview.html',
  styleUrl: './paper-preview.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PaperPreviewComponent {
  readonly paper = input.required<ResearchPaper>();
}

