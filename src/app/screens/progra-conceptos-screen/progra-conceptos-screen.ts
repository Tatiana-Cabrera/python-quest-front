import {
  ChangeDetectorRef,
  Component,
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
  icon: string;
  shortLabel: string;
  title: string;
  syntaxTag: string;
  description: string;
  code: string;
  output: string;
  tip: string;
  quiz: ConceptQuiz;
}

interface SparkParticle {
  id: number;
  tx: string;
  ty: string;
  color: string;
  delay: string;
  size: string;
}

@Component({
  selector: 'app-progra-conceptos-screen',
  imports: [RouterLink, SintaxisModal, ComentariosModal, DiccionarioModal],
  templateUrl: './progra-conceptos-screen.html',
  styleUrl: './progra-conceptos-screen.scss'
})
export class PrograConceptosScreen implements OnInit, OnDestroy {
  private platformId = inject(PLATFORM_ID);
  private cdr = inject(ChangeDetectorRef);

  // Modales independientes que se insertan en la plantilla
  showSyntaxModal = false;
  showCommentsModal = false;
  showDictionaryModal = false;

  // Estado del carrusel
  currentIndex = 0;
  slideDirection: 'next' | 'prev' = 'next';
  private touchStartX = 0;

  // Estado de estímulos visuales al acertar
  celebrationActive = false;
  celebrationParticles: SparkParticle[] = [];
  private celebrationTimer: ReturnType<typeof setTimeout> | null = null;
  private particleSeed = 0;

  readonly optionLetters = ['A', 'B', 'C', 'D'];

  concepts: PythonConcept[] = [
    {
      id: 'variables',
      icon: '📦',
      shortLabel: 'Variables',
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
      icon: '🖥️',
      shortLabel: 'print()',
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
      icon: '⚡',
      shortLabel: 'Operadores',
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
      icon: '✨',
      shortLabel: 'Funciones',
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

  get currentConcept(): PythonConcept {
    return this.concepts[this.currentIndex];
  }

  get masteredCount(): number {
    return this.concepts.filter((c) => this.isConceptMastered(c)).length;
  }

  get progressPercent(): number {
    return Math.round((this.masteredCount / this.concepts.length) * 100);
  }

  get allMastered(): boolean {
    return this.masteredCount === this.concepts.length;
  }

  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    if (this.showSyntaxModal || this.showCommentsModal || this.showDictionaryModal) {
      return;
    }
    if (event.key === 'ArrowRight') {
      this.nextCard();
      this.cdr.markForCheck();
    } else if (event.key === 'ArrowLeft') {
      this.prevCard();
      this.cdr.markForCheck();
    }
  };

  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    window.addEventListener('keydown', this.handleKeyDown);
  }

  ngOnDestroy(): void {
    if (this.celebrationTimer) {
      clearTimeout(this.celebrationTimer);
    }
    if (!isPlatformBrowser(this.platformId)) return;
    window.removeEventListener('keydown', this.handleKeyDown);
  }

  getCodeLines(code: string): string[] {
    return code.split('\n');
  }

  isConceptMastered(concept: PythonConcept): boolean {
    const idx = concept.quiz.selectedIndex;
    return idx !== null && Boolean(concept.quiz.options[idx]?.isCorrect);
  }

  goToCard(index: number): void {
    if (index === this.currentIndex || index < 0 || index >= this.concepts.length) {
      return;
    }
    this.slideDirection = index > this.currentIndex ? 'next' : 'prev';
    this.currentIndex = index;
    this.resetCelebration();
  }

  nextCard(): void {
    this.slideDirection = 'next';
    this.currentIndex = (this.currentIndex + 1) % this.concepts.length;
    this.resetCelebration();
  }

  prevCard(): void {
    this.slideDirection = 'prev';
    this.currentIndex = (this.currentIndex - 1 + this.concepts.length) % this.concepts.length;
    this.resetCelebration();
  }

  onTouchStart(event: TouchEvent): void {
    this.touchStartX = event.changedTouches[0]?.clientX ?? 0;
  }

  onTouchEnd(event: TouchEvent): void {
    const touchEndX = event.changedTouches[0]?.clientX ?? 0;
    const diff = this.touchStartX - touchEndX;
    if (Math.abs(diff) > 48) {
      if (diff > 0) {
        this.nextCard();
      } else {
        this.prevCard();
      }
    }
  }

  selectQuizOption(concept: PythonConcept, index: number): void {
    concept.quiz.selectedIndex = index;
    const chosen = concept.quiz.options[index];

    if (chosen?.isCorrect) {
      this.triggerCelebration();
    } else {
      this.resetCelebration();
    }
  }

  private triggerCelebration(): void {
    this.resetCelebration();

    const palette = ['#00e676', '#00d2ff', '#fbbf24', '#a855f7', '#ffffff'];
    const particles: SparkParticle[] = [];
    const total = 18;

    for (let i = 0; i < total; i++) {
      const angle = (Math.PI * 2 * i) / total + (Math.random() * 0.25 - 0.125);
      const distance = 70 + Math.random() * 95;
      particles.push({
        id: ++this.particleSeed,
        tx: `${Math.round(Math.cos(angle) * distance)}px`,
        ty: `${Math.round(Math.sin(angle) * distance - 20)}px`,
        color: palette[i % palette.length],
        delay: `${Math.round(Math.random() * 90)}ms`,
        size: `${6 + Math.round(Math.random() * 5)}px`
      });
    }

    this.celebrationParticles = particles;
    this.celebrationActive = true;

    this.celebrationTimer = setTimeout(() => {
      this.celebrationActive = false;
      this.celebrationParticles = [];
      this.cdr.markForCheck();
    }, 1500);
  }

  private resetCelebration(): void {
    if (this.celebrationTimer) {
      clearTimeout(this.celebrationTimer);
      this.celebrationTimer = null;
    }
    this.celebrationActive = false;
    this.celebrationParticles = [];
  }
}