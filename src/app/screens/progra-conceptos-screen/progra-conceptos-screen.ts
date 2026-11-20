import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

interface PythonConcept {
  id: string;
  category: string;
  title: string;
  syntaxTag: string;
  description: string;
  code: string;
  output: string;
  tip: string;
}

interface BilingualTerm {
  keyword: string;
  spanish: string;
  usage: string;
}

@Component({
  selector: 'app-progra-conceptos-screen',
  imports: [RouterLink],
  templateUrl: './progra-conceptos-screen.html',
  styleUrl: './progra-conceptos-screen.scss'
})
export class PrograConceptosScreen {
  concepts: PythonConcept[] = [
    {
      id: 'variables',
      category: 'Básico',
      title: 'Variables (Guardar datos)',
      syntaxTag: 'nombre = valor',
      description: 'Una variable es como un cofre con etiqueta donde guardas un número o dato para usarlo en una fórmula.',
      code: 'energia = 100\nbase = 10\nprint(energia)',
      output: '100',
      tip: 'Los nombres de variables no llevan espacios ni acentos (usa guion_bajo si necesitas separar palabras).'
    },
    {
      id: 'print',
      category: 'Salida',
      title: 'Mostrar resultados',
      syntaxTag: 'print()',
      description: 'Envía el resultado de tu variable o cálculo a la consola para comprobar que tu código funciona.',
      code: 'area = 25\nprint("El área es:", area)',
      output: 'El área es: 25',
      tip: 'Todo texto que quieras mostrar tal cual debe ir entre comillas simples o dobles.'
    },
    {
      id: 'operadores',
      category: 'Matemáticas',
      title: 'Operadores Aritméticos',
      syntaxTag: '+  -  *  /  **',
      description: 'Permiten traducir cualquier fórmula de áreas y volúmenes directamente a Python.',
      code: 'radio = 3\narea = 3.1416 * (radio ** 2)\nprint(area)',
      output: '28.2744',
      tip: 'El doble asterisco (**) eleva a una potencia: radio ** 2 es radio al cuadrado y radio ** 3 es al cubo.'
    },
    {
      id: 'funciones',
      category: 'Intermedio',
      title: 'Funciones (Tus propios hechizos)',
      syntaxTag: 'def ... return',
      description: 'Agrupa una fórmula dentro de un bloque reutilizable para llamarla cuando la necesites.',
      code: 'def area_cuadrado(lado):\n    return lado * lado\n\nprint(area_cuadrado(4))',
      output: '16',
      tip: 'Respeta los 4 espacios (sangría) debajo de "def" para que Python sepa qué código está dentro de la función.'
    }
  ];

  bilingualGlossary: BilingualTerm[] = [
    { keyword: 'print()', spanish: 'Imprimir / Mostrar', usage: 'Muestra resultados en la consola del juego.' },
    { keyword: 'def', spanish: 'Definir', usage: 'Crea una función nueva con tu fórmula.' },
    { keyword: 'return', spanish: 'Devolver / Retornar', usage: 'Entrega el resultado final de una función.' },
    { keyword: 'if / else', spanish: 'Si / Si no', usage: 'Toma decisiones según una condición.' },
    { keyword: 'for / while', spanish: 'Para / Mientras', usage: 'Repite una instrucción varias veces (bucles).' },
    { keyword: '#', spanish: 'Comentario', usage: 'Escribe notas en español que Python ignora al ejecutar.' }
  ];
}