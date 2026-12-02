export interface MissionDef {
  id: number;
  title: string;
  mathTopic: string;
  pythonConcept: string;
  icon: string;
  xpReward: number;
  /** Ruta de Angular del reto. */
  route: string;
  /** Consejo del compañero cuando la misión está disponible. */
  tip: string;
  /** Insignia que se obtiene al completarla. */
  achievement: { title: string; icon: string };
}

/** XP necesaria para subir de nivel. */
export const XP_PER_LEVEL = 500;

export const PLAYER_RANKS: readonly string[] = [
  'Aprendiz de Geometría',
  'Mago de las Formas',
  'Maestro Geómetra',
  'Arquimago Matemático'
];

/** Catálogo fijo de misiones. El orden define la secuencia de desbloqueo. */
export const MISSIONS: readonly MissionDef[] = [
  {
    id: 1,
    title: 'Las variables arcanas',
    mathTopic: 'Área del Cuadrado (2D)',
    pythonConcept: 'Variables y print()',
    icon: '🟩',
    xpReward: 150,
    route: '/reto-uno',
    tip: 'Tu aventura empieza aquí. Guarda el lado del cuadrado en una variable y calcula su área para reparar el puente.',
    achievement: { title: 'Maestro de Variables', icon: '🧪' }
  },
  {
    id: 2,
    title: 'El escudo triangular',
    mathTopic: 'Área del Triángulo (2D)',
    pythonConcept: 'Operadores aritméticos',
    icon: '🔺',
    xpReward: 200,
    route: '/reto-dos',
    tip: 'Un enemigo ataca y tu escudo está roto. Calcula su área con (base * altura) / 2 para crearlo y defenderte.',
    achievement: { title: 'Guardián de Operadores', icon: '🛡️' }
  },
  {
    id: 3,
    title: 'El portal circular',
    mathTopic: 'Área del Círculo (2D)',
    pythonConcept: 'Constantes y potencias (**)',
    icon: '🌀',
    xpReward: 250,
    route: '/reto-tres',
    tip: 'Los portales necesitan energía: calcula el área del círculo con pi y el radio al cuadrado (** 2).',
    achievement: { title: 'Domador de Potencias', icon: '🌀' }
  },
  {
    id: 4,
    title: 'El cofre cúbico',
    mathTopic: 'Volumen de Prismas (3D)',
    pythonConcept: 'Funciones básicas (def)',
    icon: '📦',
    xpReward: 300,
    route: '/reto-cuatro',
    tip: 'El cofre está sellado. Completa tu función con return para poder leer el pergamino de sellado.',
    achievement: { title: 'Arquitecto de Funciones', icon: '🧩' }
  },
  {
    id: 5,
    title: 'La esfera de energía',
    mathTopic: 'Volumen de Esfera (3D)',
    pythonConcept: 'Reto integrador Python',
    icon: '🔮',
    xpReward: 400,
    route: '/reto-cinco',
    tip: 'Los bugs invaden el reino. Calcula el volumen de tu esfera de energía y lánzala contra ellos.',
    achievement: { title: 'Gran Maestro Geómetra', icon: '🔮' }
  }
];

export function missionById(id: number): MissionDef | undefined {
  return MISSIONS.find((m) => m.id === id);
}
