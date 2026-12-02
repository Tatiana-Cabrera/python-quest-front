import { Component, HostListener, output } from '@angular/core';

interface BilingualTerm {
  keyword: string;
  spanish: string;
  usage: string;
}

@Component({
  selector: 'app-diccionario-modal',
  imports: [],
  templateUrl: './diccionario-modal.html',
  styleUrl: './diccionario-modal.scss'
})
export class DiccionarioModal {
  /** Se emite cuando el usuario cierra el modal (botón, fondo o tecla Esc). */
  closed = output<void>();

  bilingualGlossary: BilingualTerm[] = [
    { keyword: 'print("...")', spanish: 'Imprimir / Mostrar', usage: 'Muestra resultados en la consola usando comillas dobles para texto.' },
    { keyword: 'def', spanish: 'Definir', usage: 'Crea una función nueva con tu fórmula.' },
    { keyword: 'return', spanish: 'Devolver / Retornar', usage: 'Entrega el resultado final de una función.' },
    { keyword: 'if / else', spanish: 'Si / Si no', usage: 'Toma decisiones según una condición.' },
    { keyword: 'for / while', spanish: 'Para / Mientras', usage: 'Repite una instrucción varias veces (bucles).' },
    { keyword: '#', spanish: 'Comentario', usage: 'Escribe notas en español que Python ignora al ejecutar.' }
  ];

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
