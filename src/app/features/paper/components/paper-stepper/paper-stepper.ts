import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';

@Component({
  selector: 'app-paper-stepper',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './paper-stepper.html',
  styleUrl: './paper-stepper.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PaperStepperComponent {
  readonly currentStep = input<number>(1);
  readonly totalSteps = input<number>(1);
  readonly stepLabels = input<string[]>([]);

  readonly stepChange = output<number>();

  readonly steps = computed<ReadonlyArray<{ index: number; label: string }>>(() => {
    const total = Math.max(1, this.totalSteps());
    const labels = this.stepLabels();

    const items: Array<{ index: number; label: string }> = [];
    for (let i = 1; i <= total; i += 1) {
      items.push({ index: i, label: labels[i - 1] ?? `Step ${i}` });
    }
    return items;
  });

  readonly safeCurrentStep = computed<number>(() => {
    const total = Math.max(1, this.totalSteps());
    const raw = this.currentStep();
    const clamped = Math.min(Math.max(1, raw), total);
    return clamped;
  });

  readonly progressPercent = computed<number>(() => {
    const total = Math.max(1, this.totalSteps());
    const current = this.safeCurrentStep();
    if (total <= 1) {
      return 0;
    }
    return ((current - 1) / (total - 1)) * 100;
  });

  isCompleted(stepIndex: number): boolean {
    return stepIndex < this.safeCurrentStep();
  }

  isActive(stepIndex: number): boolean {
    return stepIndex === this.safeCurrentStep();
  }

  goToStep(stepIndex: number): void {
    if (!this.isCompleted(stepIndex)) {
      return;
    }
    this.stepChange.emit(stepIndex);
  }
}

