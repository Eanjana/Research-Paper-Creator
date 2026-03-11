import { CommonModule, DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';

import { PaperStorageService } from '../../../../core/services/paper-storage.service';
import { ResearchPaper } from '../../models/research-paper.interface';

@Component({
  selector: 'app-home-page',
  standalone: true,
  imports: [CommonModule, DatePipe],
  templateUrl: './home.html',
  styleUrl: './home.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HomePage {
  private readonly router = inject(Router);
  readonly paperStorage = inject(PaperStorageService);

  readonly papers = this.paperStorage.papers;

  readonly pendingDeleteId = signal<string | null>(null);

  readonly pendingDeletePaper = computed<ResearchPaper | null>(() => {
    const id = this.pendingDeleteId();
    if (!id) {
      return null;
    }
    return this.papers().find((p) => p.id === id) ?? null;
  });

  readonly hasPapers = computed<boolean>(() => this.papers().length > 0);

  readonly wordCounts = computed<Map<string, number>>(() => {
    const map = new Map<string, number>();
    for (const paper of this.papers()) {
      const text = [
        paper.title,
        paper.authors.join(' '),
        paper.institution,
        paper.abstract,
        paper.introduction,
        paper.literatureReview,
        paper.methodology,
        paper.results,
        paper.conclusion,
        paper.references.map((r) => r.citationText).join(' '),
      ].join(' ');

      map.set(paper.id, this.countWords(text));
    }
    return map;
  });

  createNewPaper(): void {
    void this.router.navigateByUrl('/editor');
  }

  editPaper(id: string): void {
    void this.router.navigate(['/editor', id]);
  }

  requestDelete(id: string): void {
    this.pendingDeleteId.set(id);
  }

  cancelDelete(): void {
    this.pendingDeleteId.set(null);
  }

  confirmDelete(): void {
    const id = this.pendingDeleteId();
    if (!id) {
      return;
    }
    this.paperStorage.deletePaper(id);
    this.pendingDeleteId.set(null);
  }

  private countWords(text: string): number {
    const cleaned = text.replace(/\s+/g, ' ').trim();
    if (!cleaned) {
      return 0;
    }
    return cleaned.split(' ').length;
  }
}

