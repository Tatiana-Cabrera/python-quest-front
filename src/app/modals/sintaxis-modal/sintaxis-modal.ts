import { Component, HostListener, output } from '@angular/core';

@Component({
  selector: 'app-sintaxis-modal',
  imports: [],
  templateUrl: './sintaxis-modal.html',
  styleUrl: './sintaxis-modal.scss'
})
export class SintaxisModal {
  /** Se emite cuando el usuario cierra el modal (botón, fondo o tecla Esc). */
  closed = output<void>();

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
