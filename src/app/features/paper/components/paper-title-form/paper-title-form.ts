import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  effect,
  inject,
  input,
  output,
} from '@angular/core';
import {
  FormArray,
  FormBuilder,
  FormControl,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { ResearchPaper } from '../../models/research-paper.interface';

@Component({
  selector: 'app-paper-title-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './paper-title-form.html',
  styleUrl: './paper-title-form.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PaperTitleFormComponent {
  readonly paper = input.required<ResearchPaper>();
  readonly paperChange = output<Partial<ResearchPaper>>();

  private readonly fb = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);

  readonly form = this.fb.nonNullable.group({
    title: this.fb.nonNullable.control('', [Validators.required, Validators.minLength(10)]),
    institution: this.fb.nonNullable.control('', [Validators.required]),
    authors: this.fb.nonNullable.array<FormControl<string>>([this.fb.nonNullable.control('')]),
  });

  get titleCtrl(): FormControl<string> {
    return this.form.controls.title;
  }

  get institutionCtrl(): FormControl<string> {
    return this.form.controls.institution;
  }

  get authorsArray(): FormArray<FormControl<string>> {
    return this.form.controls.authors;
  }

  get titleCharCount(): number {
    return this.titleCtrl.value.length;
  }

  constructor() {
    // Emit changes on every valid form change
    this.form.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
      const value = this.form.getRawValue();
      const authors = value.authors.filter((a) => a.trim().length > 0);

      this.paperChange.emit({
        title: value.title,
        institution: value.institution,
        authors: authors.length > 0 ? authors : [''],
      });
    });

    // Sync incoming paper into form whenever input changes
    effect(
      () => {
        const current = this.paper();

        this.form.setControl(
          'authors',
          this.fb.nonNullable.array<FormControl<string>>(
            (current.authors.length > 0 ? current.authors : ['']).map((a) =>
              this.fb.nonNullable.control(a),
            ),
          ),
        );

        this.form.patchValue(
          {
            title: current.title,
            institution: current.institution,
          },
          { emitEvent: false },
        );
      },
      { allowSignalWrites: true },
    );
  }

  addAuthor(): void {
    this.authorsArray.push(this.fb.nonNullable.control(''));
  }

  removeAuthor(index: number): void {
    if (this.authorsArray.length === 1) {
      this.authorsArray.at(0).setValue('');
      return;
    }
    this.authorsArray.removeAt(index);
  }
}

