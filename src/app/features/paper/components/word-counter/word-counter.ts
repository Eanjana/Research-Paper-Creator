import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

@Component({
  selector: 'app-word-counter',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './word-counter.html',
  styleUrl: './word-counter.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WordCounterComponent {
  readonly text = input<string>('');
  readonly min = input<number>(0);
  readonly max = input<number>(0);

  readonly wordCount = computed<number>(() => this.countWords(this.text()));
  readonly charCount = computed<number>(() => this.text().length);

  readonly status = computed<'good' | 'too-short' | 'over-limit'>(() => {
    const words = this.wordCount();
    const min = Math.max(0, this.min());
    const max = Math.max(0, this.max());

    if (max > 0 && words > max) {
      return 'over-limit';
    }
    if (min > 0 && words < min) {
      return 'too-short';
    }
    return 'good';
  });

  readonly statusLabel = computed<string>(() => {
    const s = this.status();
    if (s === 'too-short') {
      return 'Too short';
    }
    if (s === 'over-limit') {
      return 'Over limit';
    }
    return 'Good';
  });

  private countWords(text: string): number {
    const cleaned = text.replace(/\s+/g, ' ').trim();
    if (!cleaned) {
      return 0;
    }
    return cleaned.split(' ').length;
  }
}

