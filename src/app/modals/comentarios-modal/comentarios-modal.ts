import { Component, HostListener, output } from '@angular/core';

@Component({
  selector: 'app-comentarios-modal',
  imports: [],
  templateUrl: './comentarios-modal.html',
  styleUrl: './comentarios-modal.scss'
})
export class ComentariosModal {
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
