import { Component, HostListener, inject, output } from '@angular/core';
import { MetricsService } from '../../core/metrics/metrics.service';

interface Question {
  key: 'ease' | 'clarity' | 'fun';
  text: string;
  low: string;
  high: string;
}

/** Cuestionario breve de satisfacción (variable "Satisfacción" de la Tabla 2 del plan de evaluación). */
@Component({
  selector: 'app-encuesta-modal',
  imports: [],
  templateUrl: './encuesta-modal.html',
  styleUrl: './encuesta-modal.scss'
})
export class EncuestaModal {
  private readonly metrics = inject(MetricsService);

  closed = output<void>();

  readonly faces = ['😣', '🙁', '😐', '🙂', '🤩'];

  readonly questions: Question[] = [
    { key: 'ease', text: '¿Qué tan fácil fue usarlo sin ayuda?', low: 'Muy difícil', high: 'Muy fácil' },
    { key: 'clarity', text: '¿Qué tan claras fueron las instrucciones?', low: 'Confusas', high: 'Muy claras' },
    { key: 'fun', text: '¿Qué tan divertido te pareció?', low: 'Nada', high: 'Muchísimo' }
  ];

  answers: Record<Question['key'], number> = { ease: 0, clarity: 0, fun: 0 };
  comment = '';
  sent = false;

  get canSend(): boolean {
    return this.answers.ease > 0 && this.answers.clarity > 0 && this.answers.fun > 0;
  }

  rate(key: Question['key'], value: number): void {
    this.answers = { ...this.answers, [key]: value };
  }

  onComment(event: Event): void {
    this.comment = (event.target as HTMLTextAreaElement).value;
  }

  send(): void {
    if (!this.canSend) return;
    this.metrics.saveSurvey({ ...this.answers, comment: this.comment });
    this.sent = true;
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.closeModal();
  }

  onBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.closeModal();
    }
  }

  closeModal(): void {
    this.closed.emit();
  }
}
