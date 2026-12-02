import {
  ChangeDetectorRef,
  Component,
  ElementRef,
  OnDestroy,
  OnInit,
  PLATFORM_ID,
  inject
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { RouterLink } from '@angular/router';
import { SintaxisModal } from '../../modals/sintaxis-modal/sintaxis-modal';
import { ComentariosModal } from '../../modals/comentarios-modal/comentarios-modal';
import { DiccionarioModal } from '../../modals/diccionario-modal/diccionario-modal';

interface QuizOption {
  label: string;
  isCorrect: boolean;
  feedback: string;
}

interface ConceptQuiz {
  question: string;
  options: QuizOption[];
  selectedIndex: number | null;
}

interface PythonConcept {
  id: string;
  title: string;
  syntaxTag: string;
  description: string;
  code: string;
  output: string;
  tip: string;
  quiz: ConceptQuiz;
}

@Component({
  selector: 'app-progra-conceptos-screen',
  imports: [RouterLink, SintaxisModal, ComentariosModal, DiccionarioModal],
  templateUrl: './progra-conceptos-screen.html',
  styleUrl: './progra-conceptos-screen.scss'
})
export class PrograConceptosScreen implements OnInit, OnDestroy {
  private platformId = inject(PLATFORM_ID);
  private elRef = inject(ElementRef<HTMLElement>);
  private cdr = inject(ChangeDetectorRef);

  // Modales independientes que se insertan en la plantilla
  showSyntaxModal = false;
  showCommentsModal = false;
  showDictionaryModal = false;

  isAtBottomHalf = false;

  concepts: PythonConcept[] = [
    {
      id: 'variables',
      title: 'Variables (Guardar datos)',
      syntaxTag: 'nombre = valor',
      description: 'Una variable es como un cofre con etiqueta donde guardas un número o dato para usarlo en una fórmula.',
      code: 'energia = 100\nbase = 10\nprint(energia)',
      output: '100',
      tip: 'Los nombres de variables no llevan espacios ni acentos (usa guion_bajo si necesitas separar palabras).',
      quiz: {
        question: 'Selecciona la opción que represente correctamente una variable en Python:',
        selectedIndex: null,
        options: [
          {
            label: 'puntaje = 50',
            isCorrect: true,
            feedback: '¡Correcto! Primero va el nombre de la variable sin espacios, luego "=" y finalmente el valor.'
          },
          {
            label: '50 = puntaje',
            isCorrect: false,
            feedback: 'Incorrecto: el nombre de la variable siempre va del lado izquierdo del signo "=".'
          },
          {
            label: 'mi puntaje = 50',
            isCorrect: false,
            feedback: 'Incorrecto: los nombres de variables no pueden llevar espacios. Usa "mi_puntaje = 50".'
          }
        ]
      }
    },
    {
      id: 'print',
      title: 'Mostrar resultados',
      syntaxTag: 'print("...")',
      description: 'Envía el resultado de tu variable o cálculo a la consola. En este curso, todo texto dentro de print() debe ir únicamente entre comillas dobles ("...").',
      code: 'area = 25\nprint("El área es:", area)',
      output: 'El área es: 25',
      tip: 'Usa exclusivamente comillas dobles ("texto") para mostrar mensajes en print(). No uses comillas simples.',
      quiz: {
        question: 'Selecciona la instrucción correcta para mostrar texto en consola (usando solo comillas dobles):',
        selectedIndex: null,
        options: [
          {
            label: 'print("¡Nivel completado!")',
            isCorrect: true,
            feedback: '¡Correcto! Usa print() con paréntesis y comillas dobles ("...") alrededor del texto.'
          },
          {
            label: "print('¡Nivel completado!')",
            isCorrect: false,
            feedback: 'Incorrecto: para mantener consistencia en Python Quest, solo permitimos comillas dobles ("...") en print().'
          },
          {
            label: 'print(¡Nivel completado!)',
            isCorrect: false,
            feedback: 'Incorrecto: si el texto no lleva comillas dobles, Python creerá que es una variable y marcará error.'
          }
        ]
      }
    },
    {
      id: 'operadores',
      title: 'Operadores Aritméticos',
      syntaxTag: '+  -  *  /  //  %  ²  ³  √',
      description: 'Permiten expresar cualquier fórmula matemática directamente en Python, incluyendo potencias (² y ³), raíz cuadrada (√), división entera y residuo.',
      code: 'a = 16\nb = 3\nsuma = a + b          # 19\nresta = a - b         # 13\nmult = a * b          # 48\ndiv = a / b           # 5.33\ndiv_entera = a // b   # 5\nresiduo = a % b       # 1\ncuadrado = b ** 2     # 3² = 9\ncubo = b ** 3         # 3³ = 27\nraiz = a ** 0.5       # √16 = 4.0\nprint("√16 =", raiz, "| 3² =", cuadrado, "| 3³ =", cubo)',
      output: '√16 = 4.0 | 3² = 9 | 3³ = 27',
      tip: 'En Python: ** 2 expresa ² (al cuadrado), ** 3 expresa ³ (al cubo), ** 0.5 expresa √ (raíz cuadrada), // da la división entera y % el residuo.',
      quiz: {
        question: '¿Cómo expresarías correctamente radio² y √25 en Python?',
        selectedIndex: null,
        options: [
          {
            label: 'radio ** 2  y  25 ** 0.5',
            isCorrect: true,
            feedback: '¡Correcto! ** 2 calcula el cuadrado (²) y ** 0.5 calcula la raíz cuadrada (√).'
          },
          {
            label: 'radio * 2  y  25 / 2',
            isCorrect: false,
            feedback: 'Incorrecto: * 2 solo duplica el número y / 2 lo divide entre dos; no son potencias ni raíces.'
          },
          {
            label: 'radio ** 3  y  25 % 5',
            isCorrect: false,
            feedback: 'Incorrecto: ** 3 calcula el cubo (³) y % devuelve el residuo de una división.'
          }
        ]
      }
    },
    {
      id: 'funciones',
      title: 'Funciones (Tus propios hechizos)',
      syntaxTag: 'def ... return',
      description: 'Agrupa una fórmula dentro de un bloque reutilizable para llamarla cuando la necesites.',
      code: 'def area_cuadrado(lado):\n    return lado * lado\n\nprint(area_cuadrado(4))',
      output: '16',
      tip: 'Respeta los 4 espacios (sangría) debajo de "def" para que Python sepa qué código está dentro de la función.',
      quiz: {
        question: 'Selecciona la opción que define correctamente el encabezado de una función en Python:',
        selectedIndex: null,
        options: [
          {
            label: 'def area_cuadrado(lado):',
            isCorrect: true,
            feedback: '¡Correcto! Usa la palabra clave "def", un nombre sin espacios, parámetros entre paréntesis y dos puntos (:).'
          },
          {
            label: 'funcion area_cuadrado(lado):',
            isCorrect: false,
            feedback: 'Incorrecto: en Python el comando para definir una función es "def" (del inglés define).'
          },
          {
            label: 'def area_cuadrado(lado)',
            isCorrect: false,
            feedback: 'Incorrecto: faltan los dos puntos (:) al final de la línea para abrir el bloque de la función.'
          }
        ]
      }
    }
  ];

  private readonly handleScroll = (): void => {
    const el = this.getScrollContainer();
    if (!el) return;

    const maxScroll = el.scrollHeight - el.clientHeight;
    const nextState = maxScroll > 0 && el.scrollTop >= maxScroll / 2;

    if (this.isAtBottomHalf !== nextState) {
      this.isAtBottomHalf = nextState;
      this.cdr.markForCheck();
    }
  };

  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    document.addEventListener('scroll', this.handleScroll, true);
    window.addEventListener('resize', this.handleScroll);
  }

  ngOnDestroy(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    document.removeEventListener('scroll', this.handleScroll, true);
    window.removeEventListener('resize', this.handleScroll);
  }

  getCodeLines(code: string): string[] {
    return code.split('\n');
  }

  selectQuizOption(concept: PythonConcept, index: number): void {
    concept.quiz.selectedIndex = index;
  }

  private getScrollContainer(): HTMLElement | null {
    if (!isPlatformBrowser(this.platformId)) return null;

    const inner = this.elRef.nativeElement.querySelector('.study-container') as HTMLElement | null;
    if (inner && this.isScrollable(inner)) {
      return inner;
    }

    let current: HTMLElement | null = this.elRef.nativeElement;
    while (current && current !== document.body && current !== document.documentElement) {
      if (this.isScrollable(current)) {
        return current;
      }
      current = current.parentElement;
    }

    return (document.scrollingElement as HTMLElement) || document.documentElement;
  }

  private isScrollable(el: HTMLElement): boolean {
    const overflowY = window.getComputedStyle(el).overflowY;
    return /(auto|scroll|overlay)/.test(overflowY) && el.scrollHeight > el.clientHeight + 1;
  }

  toggleScroll(): void {
    const el = this.getScrollContainer();
    if (!el) return;

    const targetTop = this.isAtBottomHalf ? 0 : el.scrollHeight;
    el.scrollTo({
      top: targetTop,
      behavior: 'smooth'
    });

    if (el === document.documentElement || el === document.body) {
      window.scrollTo({
        top: targetTop,
        behavior: 'smooth'
      });
    }
  }
}