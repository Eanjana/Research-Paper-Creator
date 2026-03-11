import { computed, Injectable, signal } from '@angular/core';

import { ResearchPaper } from '../../features/paper/models/research-paper.interface';

/**
 * @description localStorage persistence for papers.
 * @author Anjana E
 * @date 11-03-2026
 */
@Injectable({ providedIn: 'root' })
export class PaperStorageService {
  private readonly storageKey = 'research-papers';
  private readonly nowIso: () => string = () => new Date().toISOString();

  /**
   * @description Internal writable papers list.
   * @author Anjana E
   * @date 11-03-2026
   */
  private readonly _papers = signal<ResearchPaper[]>([]);

  /**
   * @description Public readonly papers list.
   * @author Anjana E
   * @date 11-03-2026
   */
  readonly papers = this._papers.asReadonly();

  /**
   * @description Currently selected paper (or null).
   * @author Anjana E
   * @date 11-03-2026
   */
  private readonly _currentPaper = signal<ResearchPaper | null>(null);

  readonly currentPaper = this._currentPaper.asReadonly();

  /**
   * @description Count of all saved papers.
   * @author Anjana E
   * @date 11-03-2026
   */
  readonly paperCount = computed<number>(() => this._papers().length);

  /**
   * @description Count of papers still in draft status.
   * @author Anjana E
   * @date 11-03-2026
   */
  readonly draftCount = computed<number>(
    () => this._papers().filter((p) => p.status === 'draft').length,
  );

  constructor() {
    this.loadPapers();
  }

  /**
   * @description Load papers from localStorage into the signal.
   * @author Anjana E
   * @date 11-03-2026
   */
  loadPapers(): void {
    const loaded = this.safeReadPapers();
    this._papers.set(loaded);

    const current = this._currentPaper();
    if (current) {
      const refreshed = loaded.find((p) => p.id === current.id) ?? null;
      this._currentPaper.set(refreshed);
    }
  }

  /**
   * @description Add a new paper and persist.
   * @author Anjana E
   * @date 11-03-2026
   */
  addPaper(paper: ResearchPaper): void {
    const now = this.nowIso();
    const normalized: ResearchPaper = {
      ...paper,
      createdAt: paper.createdAt || now,
      updatedAt: now,
    };

    this._papers.update((list) => [...list, normalized]);
    this.savePapers();
  }

  /**
   * @description Update an existing paper (by id) and persist.
   * @author Anjana E
   * @date 11-03-2026
   */
  updatePaper(paper: ResearchPaper): void {
    const now = this.nowIso();
    this._papers.update((list) =>
      list.map((p) =>
        p.id === paper.id
          ? {
              ...p,
              ...paper,
              createdAt: paper.createdAt || p.createdAt,
              updatedAt: now,
            }
          : p,
      ),
    );

    const current = this._currentPaper();
    if (current?.id === paper.id) {
      const updated = this._papers().find((p) => p.id === paper.id) ?? null;
      this._currentPaper.set(updated);
    }

    this.savePapers();
  }

  /**
   * @description Delete a paper by id and persist.
   * @author Anjana E
   * @date 11-03-2026
   */
  deletePaper(id: string): void {
    this._papers.update((list) => list.filter((p) => p.id !== id));

    const current = this._currentPaper();
    if (current?.id === id) {
      this._currentPaper.set(null);
    }

    this.savePapers();
  }

  /**
   * @description Set the current paper by id (or null if not found).
   * @author Anjana E
   * @date 11-03-2026
   */
  setCurrentPaper(id: string): void {
    const found = this._papers().find((p) => p.id === id) ?? null;
    this._currentPaper.set(found);
  }

  /**
   * @description Persist papers to localStorage (safe no-throw).
   * @author Anjana E
   * @date 11-03-2026
   */
  private savePapers(): void {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(this._papers()));
    } catch {
      // ignore storage failures (private mode / blocked storage)
    }
  }

  /**
   * @description Read and validate papers from localStorage (safe no-throw).
   * @author Anjana E
   * @date 11-03-2026
   */
  private safeReadPapers(): ResearchPaper[] {
    try {
      const raw = localStorage.getItem(this.storageKey);
      if (!raw) {
        return [];
      }
      const parsed: unknown = JSON.parse(raw);
      if (!Array.isArray(parsed)) {
        return [];
      }
      return parsed.filter(this.isResearchPaper);
    } catch {
      return [];
    }
  }

  /**
   * @description Runtime type guard for ResearchPaper.
   * @author Anjana E
   * @date 11-03-2026
   */
  private isResearchPaper(value: unknown): value is ResearchPaper {
    if (!value || typeof value !== 'object') {
      return false;
    }

    const v = value as Record<string, unknown>;
    return (
      typeof v['id'] === 'string' &&
      typeof v['title'] === 'string' &&
      Array.isArray(v['authors']) &&
      typeof v['institution'] === 'string' &&
      typeof v['abstract'] === 'string' &&
      typeof v['introduction'] === 'string' &&
      typeof v['literatureReview'] === 'string' &&
      typeof v['methodology'] === 'string' &&
      typeof v['results'] === 'string' &&
      typeof v['conclusion'] === 'string' &&
      Array.isArray(v['references']) &&
      typeof v['createdAt'] === 'string' &&
      typeof v['updatedAt'] === 'string' &&
      (v['status'] === 'draft' || v['status'] === 'complete')
    );
  }
}

