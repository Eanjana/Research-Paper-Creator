import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';

import { PaperStorageService } from '../../../../core/services/paper-storage.service';
import { ResearchPaper } from '../../models/research-paper.interface';
import { ExportPanelComponent } from '../../components/export-panel/export-panel';
import { PaperPreviewComponent } from '../../components/paper-preview/paper-preview';
import { PaperStepperComponent } from '../../components/paper-stepper/paper-stepper';
import { PaperTitleFormComponent } from '../../components/paper-title-form/paper-title-form';
import { ReferenceManagerComponent } from '../../components/reference-manager/reference-manager';
import { SectionEditorComponent } from '../../components/section-editor/section-editor';

@Component({
  selector: 'app-editor-page',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    PaperStepperComponent,
    SectionEditorComponent,
    ReferenceManagerComponent,
    PaperPreviewComponent,
    ExportPanelComponent,
    PaperTitleFormComponent,
  ],
  templateUrl: './editor.html',
  styleUrl: './editor.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EditorPage {
  private readonly paperStorage = inject(PaperStorageService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly totalSteps = 8;

  readonly stepLabels: string[] = [
    'Title & Authors',
    'Abstract',
    'Introduction',
    'Literature Review',
    'Methodology',
    'Results & Discussion',
    'Conclusion',
    'References / Preview / Export',
  ];

  readonly currentStep = signal<number>(0);
  readonly paper = signal<ResearchPaper>(this.createBlankPaper());

  private readonly routeId = toSignal(this.route.paramMap, { initialValue: null });

  readonly canGoBack = computed<boolean>(() => this.currentStep() > 0);
  readonly canGoNext = computed<boolean>(() => this.currentStep() < this.totalSteps - 1);

  constructor() {
    effect(() => {
      const map = this.routeId();
      const id = map?.get('id') ?? null;
      untracked(() => this.loadOrCreatePaper(id));
    });
  }

  private isNewPaper = false;

  onStepChange(step1Based: number): void {
    const next = Math.min(Math.max(1, step1Based), this.totalSteps) - 1;
    this.currentStep.set(next);
    this.autoSave();
  }

  back(): void {
    if (!this.canGoBack()) {
      return;
    }
    this.currentStep.update((s) => Math.max(0, s - 1));
    this.autoSave();
  }

  next(): void {
    if (!this.canGoNext()) {
      return;
    }
    this.currentStep.update((s) => Math.min(this.totalSteps - 1, s + 1));
    this.autoSave();
  }

  saveDraft(): void {
    if (this.isPaperEmpty()) {
      this.router.navigate(['/home']);
      return;
    }
    const updated: ResearchPaper = { ...this.paper(), status: 'draft', updatedAt: new Date().toISOString() };
    this.paper.set(updated);
    this.upsertPaper(updated);
    void this.router.navigate(['/home']);
  }

  cancelEditing(): void {
    const p = this.paper();
    // Only delete if it was a new paper in this session AND it hasn't been saved yet
    // BUT the user said "if we click cancel no draft will be stored"
    // So we'll respect that and delete the paper if it was a new session paper.
    if (this.isNewPaper) {
      this.paperStorage.deletePaper(p.id);
    }
    void this.router.navigate(['/home']);
  }

  goToHome(): void {
    void this.router.navigate(['/home']);
  }

  private isPaperEmpty(): boolean {
    const p = this.paper();
    const hasTitle = (p.title || '').trim().length > 0;
    const hasInstitution = (p.institution || '').trim().length > 0;
    const hasAbstract = (p.abstract || '').trim().length > 0;
    const hasIntro = (p.introduction || '').trim().length > 0;
    const hasLit = (p.literatureReview || '').trim().length > 0;
    const hasMethod = (p.methodology || '').trim().length > 0;
    const hasResults = (p.results || '').trim().length > 0;
    const hasConclusion = (p.conclusion || '').trim().length > 0;
    const hasAuthors = p.authors.some(a => (a || '').trim().length > 0);
    const hasRefs = p.references.length > 0;

    return !(hasTitle || hasInstitution || hasAbstract || hasIntro || hasLit || hasMethod || hasResults || hasConclusion || hasAuthors || hasRefs);
  }

  headerChanged(change: Partial<ResearchPaper>): void {
    this.patchPaper(change);
  }

  updateTitle(title: string): void {
    this.patchPaper({ title });
  }

  updateInstitution(institution: string): void {
    this.patchPaper({ institution });
  }

  updateAuthor(index: number, value: string): void {
    const authors = this.paper().authors;
    const next = authors.map((a, i) => (i === index ? value : a));
    this.patchPaper({ authors: next });
  }

  addAuthor(): void {
    const next = [...this.paper().authors, ''];
    this.patchPaper({ authors: next });
  }

  removeAuthor(index: number): void {
    const authors = this.paper().authors;
    const next = authors.filter((_, i) => i !== index);
    this.patchPaper({ authors: next.length > 0 ? next : [''] });
  }

  updateAbstract(value: string): void {
    this.patchPaper({ abstract: value });
  }

  updateIntroduction(value: string): void {
    this.patchPaper({ introduction: value });
  }

  updateLiteratureReview(value: string): void {
    this.patchPaper({ literatureReview: value });
  }

  updateMethodology(value: string): void {
    this.patchPaper({ methodology: value });
  }

  updateResults(value: string): void {
    this.patchPaper({ results: value });
  }

  updateConclusion(value: string): void {
    this.patchPaper({ conclusion: value });
  }

  updateReferences(references: ResearchPaper['references']): void {
    this.patchPaper({ references });
  }

  private loadOrCreatePaper(id: string | null): void {
    const current = this.paper();

    if (id) {
      // 1. Check if it exists in storage
      const found = this.paperStorage.papers().find((p) => p.id === id) ?? null;
      if (found) {
        // Only update signal if it's different to avoid cycles
        if (current.id !== id) {
          this.paper.set(found);
          this.isNewPaper = false;
        }
        this.paperStorage.setCurrentPaper(id);
        return;
      }

      // 2. If not in storage, but matches current in-memory paper ID
      if (current.id === id) {
        this.paperStorage.setCurrentPaper(id);
        return;
      }

      // 3. New paper with a specific ID (e.g. from page refresh)
      const created = { ...this.createBlankPaper(), id };
      this.paper.set(created);
      this.isNewPaper = true;
      this.paperStorage.setCurrentPaper(id);
      return;
    }

    // 4. No ID from route: Create new and redirect
    const created = this.createBlankPaper();
    this.paper.set(created);
    this.isNewPaper = true;
    this.paperStorage.setCurrentPaper(created.id);
    void this.router.navigate(['/editor', created.id], { replaceUrl: true });
  }

  private patchPaper(partial: Partial<ResearchPaper>): void {
    const next: ResearchPaper = {
      ...this.paper(),
      ...partial,
      updatedAt: new Date().toISOString(),
    };
    this.paper.set(next);
  }

  private autoSave(): void {
    if (this.isPaperEmpty()) {
      return;
    }
    const current = this.paper();
    this.upsertPaper(current);
  }

  private upsertPaper(paper: ResearchPaper): void {
    const exists = this.paperStorage.papers().some((p) => p.id === paper.id);
    if (exists) {
      this.paperStorage.updatePaper(paper);
    } else {
      this.paperStorage.addPaper(paper);
    }
  }

  private createBlankPaper(): ResearchPaper {
    const now = new Date().toISOString();
    return {
      id: this.newId(),
      title: '',
      authors: [''],
      institution: '',
      abstract: '',
      introduction: '',
      literatureReview: '',
      methodology: '',
      results: '',
      conclusion: '',
      references: [],
      createdAt: now,
      updatedAt: now,
      status: 'draft',
    };
  }

  private newId(): string {
    try {
      return crypto.randomUUID();
    } catch {
      return `paper_${Date.now()}_${Math.random().toString(16).slice(2)}`;
    }
  }
}

