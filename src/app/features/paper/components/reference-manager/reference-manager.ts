import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import {
  FormBuilder,
  ReactiveFormsModule,
  Validators,
  type FormControl,
} from '@angular/forms';

import { Reference } from '../../models/research-paper.interface';

@Component({
  selector: 'app-reference-manager',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './reference-manager.html',
  styleUrl: './reference-manager.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReferenceManagerComponent {
  private readonly fb = inject(FormBuilder);

  readonly references = input<Reference[]>([]);
  readonly referencesChange = output<Reference[]>();

  readonly expandedId = signal<string | null>(null);

  readonly list = computed<ReadonlyArray<{ index: number; ref: Reference }>>(() =>
    this.references().map((ref, idx) => ({ index: idx + 1, ref })),
  );

  readonly addForm = this.fb.nonNullable.group({
    authors: this.fb.nonNullable.control('', [Validators.required]),
    title: this.fb.nonNullable.control('', [Validators.required]),
    journal: this.fb.nonNullable.control('', [Validators.required]),
    year: this.fb.nonNullable.control<number | null>(null, [
      Validators.required,
      Validators.min(0),
    ]),
    url: this.fb.nonNullable.control(''),
  });

  readonly editForm = this.fb.nonNullable.group({
    id: this.fb.nonNullable.control(''),
    authors: this.fb.nonNullable.control('', [Validators.required]),
    title: this.fb.nonNullable.control('', [Validators.required]),
    journal: this.fb.nonNullable.control('', [Validators.required]),
    year: this.fb.nonNullable.control<number | null>(null, [
      Validators.required,
      Validators.min(0),
    ]),
    url: this.fb.nonNullable.control(''),
  });

  get addAuthorsCtrl(): FormControl<string> {
    return this.addForm.controls.authors;
  }

  get addTitleCtrl(): FormControl<string> {
    return this.addForm.controls.title;
  }

  get addJournalCtrl(): FormControl<string> {
    return this.addForm.controls.journal;
  }

  get addYearCtrl(): FormControl<number | null> {
    return this.addForm.controls.year;
  }

  get addUrlCtrl(): FormControl<string> {
    return this.addForm.controls.url;
  }

  startEdit(ref: Reference): void {
    const nextId = this.expandedId() === ref.id ? null : ref.id;
    this.expandedId.set(nextId);

    if (!nextId) {
      return;
    }

    this.editForm.reset({
      id: ref.id,
      authors: ref.authors,
      title: ref.title,
      journal: ref.journal,
      year: ref.year,
      url: ref.url ?? '',
    });
  }

  cancelEdit(): void {
    this.expandedId.set(null);
  }

  addReference(): void {
    this.addForm.markAllAsTouched();
    if (this.addForm.invalid) {
      return;
    }

    const raw = this.addForm.getRawValue();
    const year = raw.year ?? 0;

    const next: Reference = {
      id: this.newId(),
      authors: raw.authors.trim(),
      title: raw.title.trim(),
      journal: raw.journal.trim(),
      year,
      url: raw.url.trim() || undefined,
      citationText: this.toApaCitation(raw.authors, year, raw.title, raw.journal),
    };

    this.referencesChange.emit([...this.references(), next]);
    this.addForm.reset({ authors: '', title: '', journal: '', year: null, url: '' });
  }

  deleteReference(id: string): void {
    const next = this.references().filter((r) => r.id !== id);
    this.referencesChange.emit(next);

    if (this.expandedId() === id) {
      this.expandedId.set(null);
    }
  }

  saveEdit(): void {
    this.editForm.markAllAsTouched();
    if (this.editForm.invalid) {
      return;
    }

    const raw = this.editForm.getRawValue();
    const year = raw.year ?? 0;

    const updated: Reference = {
      id: raw.id,
      authors: raw.authors.trim(),
      title: raw.title.trim(),
      journal: raw.journal.trim(),
      year,
      url: raw.url.trim() || undefined,
      citationText: this.toApaCitation(raw.authors, year, raw.title, raw.journal),
    };

    const next = this.references().map((r) => (r.id === raw.id ? updated : r));
    this.referencesChange.emit(next);
    this.expandedId.set(null);
  }

  private toApaCitation(authors: string, year: number, title: string, journal: string): string {
    const a = authors.trim();
    const t = title.trim();
    const j = journal.trim();
    const y = Number.isFinite(year) ? year : 0;
    return `${a} (${y}). ${t}. ${j}.`;
  }

  private newId(): string {
    try {
      return crypto.randomUUID();
    } catch {
      return `ref_${Date.now()}_${Math.random().toString(16).slice(2)}`;
    }
  }
}

