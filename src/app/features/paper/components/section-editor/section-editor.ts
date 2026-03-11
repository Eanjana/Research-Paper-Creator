import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  input,
  output,
  viewChild,
} from '@angular/core';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-section-editor',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './section-editor.html',
  styleUrl: './section-editor.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SectionEditorComponent {
  readonly sectionTitle = input<string>('');
  readonly sectionDescription = input<string>('');
  readonly minWords = input<number>(0);
  readonly maxWords = input<number>(0);
  readonly value = input<string>('');

  readonly valueChange = output<string>();

  readonly textareaEl = viewChild<ElementRef<HTMLTextAreaElement>>('textarea');

  readonly wordCount = computed<number>(() => this.countWords(this.value()));

  readonly nearLimit = computed<boolean>(() => {
    const max = this.maxWords();
    if (max <= 0) {
      return false;
    }
    return this.wordCount() >= Math.floor(max * 0.9) && this.wordCount() <= max;
  });

  readonly overLimit = computed<boolean>(() => {
    const max = this.maxWords();
    if (max <= 0) {
      return false;
    }
    return this.wordCount() > max;
  });

  readonly belowMin = computed<boolean>(() => {
    const min = this.minWords();
    if (min <= 0) {
      return false;
    }
    return this.wordCount() < min;
  });

  readonly countTone = computed<'ok' | 'near' | 'over'>(() => {
    if (this.overLimit()) {
      return 'over';
    }
    if (this.nearLimit()) {
      return 'near';
    }
    return 'ok';
  });

  constructor() {
    effect(() => {
      // Re-run when value changes; safely auto-resize.
      this.value();
      this.resizeTextarea();
    });
  }

  onValueChange(next: string): void {
    this.valueChange.emit(next);
  }

  private resizeTextarea(): void {
    const ref = this.textareaEl();
    const el = ref?.nativeElement;
    if (!el) {
      return;
    }
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }

  private countWords(text: string): number {
    const cleaned = text.replace(/\s+/g, ' ').trim();
    if (!cleaned) {
      return 0;
    }
    return cleaned.split(' ').length;
  }
}

