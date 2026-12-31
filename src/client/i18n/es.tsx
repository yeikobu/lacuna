// Every word the app shows, in Spanish: the source the English catalogue (en.tsx) must match key for key.
// Copy rules (AGENTS.md): "tú", plain and specific; buttons are a verb and an object; an assistant's own UI is named
// with the labels the learner really sees.

import { READY, type LessonId, type LessonLevel, type ReadyLesson } from '../../shared/lessons';
import type { ReactNode } from 'react';
import { KIND_LABELS, STATUS_LABELS } from '../../shared/labels';
import type { Locale } from '../../shared/locale';
import type { Level, WordFilter } from '../../shared/types';
import { formats, startOfDay, DAY } from './format';

const p = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
const fmt = formats('es');

export const es = {
  locale: 'es' as Locale,
  fmt,
  number: (n: number) => n.toLocaleString('es'),
  percent: (n: number) => `${n} %`,

  /** "ahora", "en 10 min", "mañana", "en 4 días", "en 2 meses". */
  relative(now: number, at: number): string {
    const minutes = Math.round((at - now) / 60_000);
    if (minutes <= 0) return 'ahora';
    if (minutes < 60) return `en ${minutes} min`;
    const hours = Math.round(minutes / 60);
    if (hours < 24) return `en ${hours} h`;
    const days = Math.round(hours / 24);
    if (days < 60) return days === 1 ? 'mañana' : `en ${days} días`;
    const months = Math.round(days / 30);
    return `en ${p(months, 'mes', 'meses')}`;
  },
  /** "hoy", "ayer", "hace 3 días", or the date beyond a month. */
  ago(now: number, at: number): string {
    const days = Math.round((startOfDay(now) - startOfDay(at)) / DAY);
    if (days <= 0) return 'hoy';
    if (days === 1) return 'ayer';
    if (days < 31) return `hace ${days} días`;
    return fmt.short.format(at);
  },

  common: {
    cancel: 'Cancelar',
    saving: 'Guardando…',
    saveChanges: 'Guardar cambios',
    close: 'Cerrar',
    admin: 'Administrador',
    logout: 'Cerrar sesión',
    brandHome: 'Lacuna, inicio',
    darkMode: 'Modo oscuro',
    copy: 'Copiar',
    copied: 'Copiado',
  },

  routes: {
    inicio: 'Inicio',
    lecciones: 'Lecciones',
    palabras: 'Palabras',
    progreso: 'Progreso',
    conectar: 'Conectar asistente',
    ajustes: 'Ajustes',
    uso: 'Uso',
  },

  app: {
    loadFailed: 'No se pudieron cargar tus datos. Inténtalo de nuevo.',
    retry: 'Reintentar',
    welcomeTitle: 'Te damos la bienvenida a Lacuna',
    welcomeSub: 'Tres preguntas para que tu asistente de IA se adapte a ti. Puedes cambiarlas cuando quieras en Ajustes.',
    start: 'Empezar',
  },

  login: {
    sub: 'Entra para ver tu progreso.',
    cookieDropped: 'La contraseña es correcta, pero el navegador no guardó la sesión. Revisa que acepte cookies de este sitio.',
    wrongPassword: 'Contraseña incorrecta.',
    tooManyAttempts: 'Demasiados intentos. Espera un minuto y vuelve a intentarlo.',
    failed: 'No se pudo entrar. Inténtalo de nuevo.',
    google: 'Continuar con Google',
    passwordSummary: 'Entrar con la contraseña de administrador',
    password: 'Contraseña',
    signingIn: 'Entrando…',
    signIn: 'Entrar',
  },

  shell: {
    skip: 'Saltar al contenido',
    sections: 'Secciones',
    practiceToday: 'Práctica de hoy',
    due: (n: number) => `${p(n, 'palabra', 'palabras')} para repasar`,
    footer: (source: ReactNode, author: ReactNode): ReactNode => (
      <>
        Lacuna es software libre (AGPL-3.0) · {source} · Hecho con cariño por {author}
      </>
    ),
    sourceCode: 'Código fuente',
    /** Donations (task 6.3): one quiet link in the footer. */
    support: 'Apoyar en Ko-fi',
    supportUrl: 'https://ko-fi.com/yeikobu',
  },

  usage: {
    sub: 'Cifras de todo Lacuna, solo para ti como administrador. Sin datos de nadie: solo recuentos, por días en tu zona horaria.',
    loadFailed: 'No se pudieron cargar las cifras. Inténtalo de nuevo.',
    users: 'Usuarios',
    active7: 'Activos, 7 días',
    words: 'Palabras guardadas',
    reviews: 'Repasos',
    activeTitle: 'Usuarios activos por día',
    activeSub: 'Guardaron o repasaron alguna palabra. Últimos 30 días.',
    activeUnit: ['usuario', 'usuarios'] as [string, string],
    newUsers: 'Usuarios nuevos',
    wordsTitle: 'Palabras guardadas y repasos por día',
    wordsSeries: 'Guardadas',
    reviewsSeries: 'Repasos',
    settingsRow: 'Usuarios activos, palabras y repasos de todo Lacuna. Solo lo ves tú.',
    open: 'Ver el uso',
  },

  legal: {
    privacy: 'Privacidad',
    terms: 'Términos de uso',
    privacyPath: '/privacidad',
    termsPath: '/terminos',
    /** On the welcome page, before the account starts. */
    accept: (terms: ReactNode, privacy: ReactNode): ReactNode => (
      <>
        Al empezar aceptas los {terms} y la {privacy}.
      </>
    ),
    termsLink: 'términos de uso',
    privacyLink: 'política de privacidad',
  },

  copyPhrase: { idle: 'Copiar frase', copied: 'Frase copiada', failed: 'Cópiala a mano' },

  lessons: {
    sub: 'Situaciones para practicar hablando con tu asistente de IA, de A1 a B2. Repítelas con sorpresa y no saldrán igual.',
    connectTitle: 'Conecta Lacuna para guardar lo que no te salga',
    connectText:
      'Puedes practicar sin conectarla, pero entonces nada se guarda en Palabras ni vuelve en los repasos. Se conecta una sola vez.',
    connectButton: 'Ver cómo conectarla',
    all: 'Todas las lecciones',
    expressions: 'Expresiones que te van a servir',
    mistakes: 'Errores típicos si hablas español',
    dialogue: 'Así suena',
    exercises: 'Calienta antes de hablar',
    exercisesHint: 'Dilo en voz alta antes de abrir la respuesta. Hay más de una forma correcta.',
    grammar: 'Gramática',
    words: 'Palabras y expresiones',
    passedOf: (n: number, total: number) => `${n} de ${total}`,
    passedCount: (n: number) => p(n, 'aprobada', 'aprobadas'),
    level: 'Nivel',
    next: { label: 'Sigue por aquí', start: 'Empezar la lección', goOn: 'Seguir la lección', retry: 'Repetir la lección' },
    result: {
      passed: 'Lección aprobada',
      missing: (n: number) => (n === 1 ? 'Te faltó un objetivo para aprobarla' : `Te faltaron ${n} objetivos para aprobarla`),
      again: 'Repítela para aprobarla.',
      level: (n: number, total: number, level: LessonLevel) => `Llevas ${n} de ${total} lecciones de ${level}.`,
      next: (title: string) => `Siguiente: ${title}`,
      surprise: 'Repetir con sorpresa',
    },
    status: { todo: 'Sin empezar', studying: 'Estudiando', retry: 'Por repetir', passed: 'Aprobada', soon: 'En preparación' },
    levels: {
      A1: { name: 'Principiante', goal: 'Te presentas, pides lo que necesitas y sales del paso.' },
      A2: { name: 'Elemental', goal: 'Cuentas lo que hiciste, haces planes y resuelves gestiones del día a día.' },
      B1: { name: 'Intermedio', goal: 'Mantienes una conversación, cuentas historias y das tu opinión.' },
      B2: { name: 'Intermedio alto', goal: 'Argumentas, matizas y te mueves con soltura en el trabajo.' },
    } satisfies Record<LessonLevel, { name: string; goal: string }>,
    levelLine: (level: LessonLevel) => `Nivel ${level}.`,
    goalsMet: (n: number, lesson: ReadyLesson) => `${n} de ${READY[lesson].goals} objetivos`,
    howToPass: (goals: number) =>
      `Se aprueba cumpliendo los ${goals} objetivos en una misma práctica. Con Lacuna conectada, tu asistente lo anota al terminar.`,
    retryNote: (n: number, goals: number) => `Tu mejor práctica: ${n} de ${goals} objetivos. Repítela para aprobarla.`,
    passedNote: 'Puedes repetirla cuando quieras: seguirá aprobada.',
    markPassed: 'Marcar como aprobada',
    unmark: 'Volver a estudiarla',
    loadFailed: 'No se pudo cargar o guardar el estado de las lecciones. Inténtalo de nuevo.',
    list: {
      introduce: {
        title: 'Presentarte',
        goal: 'Di quién eres, de dónde vienes y a qué te dedicas.',
      },
      repair: {
        title: 'Pedir ayuda cuando no entiendes',
        goal: 'Pide que te repitan, que hablen más despacio o cómo se dice algo.',
      },
      numbers: {
        title: 'Entender números, precios y horas',
        goal: 'Pide cita por teléfono sin confundir ni una cifra.',
      },
      family: {
        title: 'Hablar de tu familia',
        goal: 'Di quién es quién, qué hace y dónde vive.',
      },
      routine: {
        title: 'Contar tu día a día',
        goal: 'Explica qué haces un día normal y a qué hora.',
      },
      cafe: {
        title: 'Pedir en una cafetería',
        goal: 'Pide algo de comer y de beber, pregunta el precio y paga.',
      },
      groceries: {
        title: 'Hacer la compra',
        goal: 'Pide cantidades, elige y pregunta los precios.',
      },
      home: {
        title: 'Describir tu casa',
        goal: 'Cuenta qué habitaciones hay, qué tienen y dónde está.',
      },
      directions: {
        title: 'Preguntar cómo llegar',
        goal: 'Pregunta dónde está un sitio y entiende las indicaciones.',
      },
      tastes: {
        title: 'Hablar de lo que te gusta',
        goal: 'Cuenta tus gustos y pregunta por los de otra persona.',
      },
      abilities: {
        title: 'Decir qué sabes hacer',
        goal: 'Cuenta lo que se te da bien, lo que no, y ofrécete a ayudar.',
      },
      now: {
        title: 'Contar qué estás haciendo',
        goal: 'Describe lo que pasa ahora mismo: dónde estás, qué llevas y qué ves.',
      },
      weekend: {
        title: 'Contar tu fin de semana',
        goal: 'Cuenta qué hiciste, con quién y cómo fue.',
      },
      restaurant: {
        title: 'Cenar en un restaurante',
        goal: 'Pregunta qué lleva un plato, pide y revisa la cuenta.',
      },
      shopping: {
        title: 'Comprar ropa',
        goal: 'Pide otra talla, compara y decide si te lo llevas.',
      },
      plans: {
        title: 'Quedar con alguien',
        goal: 'Propón un plan, busca un hueco y confirma la cita.',
      },
      phone: {
        title: 'Llamar por teléfono',
        goal: 'Cambia una cita y deja un recado.',
      },
      doctor: {
        title: 'Explicar qué te duele',
        goal: 'Describe tus síntomas y entiende qué tienes que hacer.',
      },
      childhood: {
        title: 'Contar cómo era tu infancia',
        goal: 'Cuenta dónde creciste, cómo eras y qué sabías hacer.',
      },
      trip: {
        title: 'Resolver un viaje en tren',
        goal: 'Compra un billete, pregunta por el andén y reacciona a un retraso.',
      },
      sightseeing: {
        title: 'Hacer turismo',
        goal: 'Pregunta por lo mejor de una ciudad y organiza tu día.',
      },
      lost: {
        title: 'Recuperar algo perdido',
        goal: 'Describe lo que perdiste y demuestra que es tuyo.',
      },
      people: {
        title: 'Describir a tu gente',
        goal: 'Explica cómo es alguien y qué relación tenéis.',
      },
      job: {
        title: 'Tu primer día de trabajo',
        goal: 'Pregunta qué tienes que hacer y qué puedes hacer.',
      },
      experiences: {
        title: 'Hablar de experiencias',
        goal: 'Cuenta qué has hecho en tu vida y da detalles cuando te pregunten.',
      },
      hotel: {
        title: 'Quejarte en un hotel',
        goal: 'Explica un problema, pide una solución y no te conformes con la primera respuesta.',
      },
      story: {
        title: 'Contar una anécdota',
        goal: 'Pon en situación, crea intriga y remata la historia.',
      },
      advice: {
        title: 'Dar consejos',
        goal: 'Escucha un problema, imagina opciones y recomienda una.',
      },
      opinion: {
        title: 'Dar tu opinión',
        goal: 'Di qué piensas, razónalo y responde a quien no está de acuerdo.',
      },
      interview: {
        title: 'Superar una entrevista de trabajo',
        goal: 'Habla de tu experiencia y demuestra con ejemplos lo que sabes hacer.',
      },
      negotiate: {
        title: 'Negociar un acuerdo',
        goal: 'Pon condiciones, cede en algo y cierra un trato.',
      },
      news: {
        title: 'Contar lo que te dijeron',
        goal: 'Transmite una conversación y deja claro quién dijo qué.',
      },
      guesses: {
        title: 'Hacer conjeturas',
        goal: 'Deduce qué está pasando, o qué pasó, y di lo seguro que estás.',
      },
      regrets: {
        title: 'Hablar de lo que harías distinto',
        goal: 'Cuenta una decisión que cambiarías y qué habría pasado.',
      },
      presentation: {
        title: 'Presentar una idea en el trabajo',
        goal: 'Estructura una presentación corta y responde a las preguntas.',
      },
      debate: {
        title: 'Defender una postura',
        goal: 'Argumenta, rebate con respeto y cede cuando toca.',
      },
    } satisfies Record<LessonId, { title: string; goal: string }>,
  },

  practice: {
    how: '¿Cómo la practicas?',
    asTaught: { title: 'Como en la lección', hint: 'La situación que acabas de leer.' },
    surprise: { title: 'Con sorpresa', hint: 'Algo cambia y no sabes qué. Para repetirla.' },
    open: 'Practica con tu asistente',
    which: '¿Con qué asistente practicas?',
    otherHint: 'Copia el texto y pégalo donde quieras',
    other: 'Otro',
    connected: 'Lacuna conectada',
    notConnected: 'Lacuna sin conectar',
    saves: (name: string) => `Lo que no te salga con ${name} se guardará en Palabras y volverá en tus repasos.`,
    savesNot: (name: string) => `Puedes practicar, pero Lacuna no está conectada a ${name}: no se guardará lo que no te salga.`,
    needs: 'No necesitas Lacuna para practicar, pero sí para guardar lo que no te salga: tiene que estar conectada a tu asistente.',
    howToConnect: 'Cómo conectarla',
    helpPath: '/ayuda#conectar',
    start: { Claude: 'Practicar con Claude', ChatGPT: 'Practicar con ChatGPT', other: 'Copiar el guion' },
    copied: {
      Claude: 'Guion copiado. Si Claude se abre vacío, pégalo y envíalo.',
      ChatGPT: 'Guion copiado. Pégalo en ChatGPT y envíalo.',
      other: 'Guion copiado. Pégalo en tu asistente y envíalo.',
    },
    copyFailed: 'No se pudo copiar. Abre «Ver el guion» y cópialo a mano.',
    seeScript: 'Ver el guion',
    words: {
      copied: {
        Claude: 'Frase copiada. Si Claude se abre vacío, pégala y envíala.',
        ChatGPT: 'Frase copiada. Pégala en ChatGPT y envíala.',
        other: 'Frase copiada. Pégala en tu asistente y envíala.',
      },
      copyFailed: (phrase: string) => `No se pudo copiar. Escríbela en tu asistente: ${phrase}`,
    },
    script: 'Guion de la práctica',
  },

  home: {
    summary: 'Resumen',
    hello: (name: string) => `Hola, ${name}.`,
    startTitle: 'Conecta Lacuna a tu asistente de IA',
    startText:
      'Es el primer paso y se hace una sola vez, en Claude, ChatGPT u otro asistente compatible con MCP. Después, cuando hables con él, guardará aquí las palabras que te falten.',
    startButton: 'Ver cómo conectarlo',
    blockedTitle: (name: string | null) =>
      `${name ?? 'Tu asistente'} está conectado, pero aún no ha guardado ninguna palabra`,
    blockedText:
      'Si se lo pediste y no aparece nada, lo más probable son los permisos: en modo voz hay que aprobarlos tocando el aviso en la pantalla, o dejar Lacuna aprobado para siempre (en Claude, «Always allow»).',
    blockedButton: 'Ver cómo dar el permiso',
    dueTitle: (n: number) => `${p(n, 'palabra', 'palabras')} para repasar hoy`,
    nothingDue: 'Nada que repasar ahora',
    dueList: 'Palabras para repasar',
    more: (n: number) => `y ${n} más`,
    nextDue: (when: string) => `El próximo repaso toca ${when}.`,
    noUpcoming: 'No hay repasos en los próximos días.',
    newWaiting: (n: number) => ` Tienes ${p(n, 'palabra nueva', 'palabras nuevas')} por estrenar.`,
    say: (phrase: string): ReactNode => (
      <>
        O díselo tú, mejor en modo voz: <q lang="en">{phrase}</q>
      </>
    ),
    latest: 'Últimas guardadas',
    seeAll: 'Ver todas',
  },

  words: {
    csv: 'Descargar CSV',
    search: 'Buscar',
    searchPlaceholder: 'Buscar en inglés o en tu idioma',
    statusFilter: 'Estado',
    filters: {
      '': 'Todas',
      due: 'Para repasar',
      new: 'Nuevas',
      learning: 'Aprendiendo',
      review: 'Consolidadas',
      suspended: 'Pausadas',
    } satisfies Record<WordFilter, string>,
    status: STATUS_LABELS.es,
    kinds: KIND_LABELS.es,
    loadFailed: 'No se pudo cargar la lista.',
    truncated: 'Se muestran las 300 más recientes. Usa la búsqueda para encontrar otras.',
    noMatch: 'Ninguna palabra coincide con el filtro.',
    empty: 'Todavía no hay palabras guardadas.',
    editTitle: 'Editar palabra',
    deleteTitle: '¿Borrar esta palabra?',
    changeFailed: 'No se pudo cambiar. Inténtalo de nuevo.',
    deleteText: (term: string, reps: number): ReactNode => (
      <>
        Se borrará <strong>{term}</strong>
        {reps > 0 ? ` con sus ${p(reps, 'repaso', 'repasos')}` : ''}. No se puede deshacer.
      </>
    ),
    deleteHint: 'Si solo quieres que deje de salir en las prácticas, mejor pausarla.',
    deleteFailed: 'No se pudo borrar. Inténtalo de nuevo.',
    deleting: 'Borrando…',
    deleteWord: 'Borrar palabra',
    unpractised: 'Sin practicar',
    others: 'Las demás',
    meaning: 'Significado',
    reviewWhen: (when: string) => `Repaso ${when}`,
    example: 'Ejemplo',
    context: 'Contexto',
    notes: 'Notas',
    reps: (n: number) => p(n, 'repaso', 'repasos'),
    lapses: (n: number) => p(n, 'fallo', 'fallos'),
    edit: 'Editar',
    pause: 'Pausar',
    resume: 'Reanudar',
    delete: 'Borrar',
  },

  editor: {
    fields: {
      term: { label: 'Término', hint: 'La palabra o expresión en inglés.' },
      meaning: { label: 'Significado', hint: 'Una definición corta, en inglés sencillo.' },
      translation: { label: 'Traducción', hint: 'En tu idioma.' },
      example: { label: 'Ejemplo', hint: 'Una frase natural que la use.' },
      context: { label: 'Contexto', hint: 'Lo que querías decir cuando te faltó.' },
      notes: { label: 'Notas', hint: 'Pronunciación, registro, falsos amigos…' },
    },
    kind: 'Tipo',
    noKind: 'Sin tipo',
    duplicate: 'Ya tienes guardada esa palabra.',
    gone: 'Esta palabra ya no existe: puede que la hayas borrado.',
    failed: 'No se pudieron guardar los cambios. Inténtalo de nuevo.',
  },

  progress: {
    standing: 'En qué punto están',
    standingIs: (n: number, total: number) => `Has consolidado ${n} de tus ${p(total, 'palabra', 'palabras')}`,
    rateIs: (rate: string) => `Aciertas el ${rate} de tus repasos`,
    soonIs: (n: number) => (n === 1 ? 'Te toca 1 palabra en 7 días' : `Te tocan ${n} palabras en 7 días`),
    hardestIs: (term: string) => `«${term}» se te resiste`,
    practiseThese: 'Practicar estas palabras',
    lessonsPassed: (n: number, total: number) => `${n} de ${total} lecciones aprobadas`,
    seeLessons: 'Ver lecciones',
    stages: { new: 'Nuevas', learning: 'Aprendiendo', review: 'Consolidadas' },
    paused: 'Pausadas',
    noWords: 'Aún no hay palabras. Aparecerán aquí cuando tu asistente las guarde durante tus conversaciones.',
    perDay: 'Repasos por día',
    last30: 'Últimos 30 días',
    right: 'Acertadas',
    wrong: 'Falladas',
    perDayLabel: 'Repasos por día, últimos 30 días',
    upcoming: 'Próximos repasos',
    upcomingSub: 'Palabras que tocan cada día, 14 días',
    words: 'Palabras',
    wordUnit: ['palabra', 'palabras'] as [string, string],
    upcomingLabel: 'Palabras que tocan cada uno de los próximos 14 días',
    todayOverdue: 'Hoy (incluye atrasadas)',
    hardest: 'Las que más se te resisten',
    asTable: 'Ver como tabla',
    day: 'Día',
  },

  activity: {
    title: 'Actividad',
    streak: (n: number) => `${p(n, 'día seguido', 'días seguidos')}`,
    noStreak: 'Practica hoy y empieza una racha',
    today: (reviews: number, lessons: number) =>
      `Hoy llevas ${[reviews > 0 && p(reviews, 'repaso', 'repasos'), lessons > 0 && p(lessons, 'lección', 'lecciones')].filter(Boolean).join(' y ')}.`,
    notToday: 'Hoy aún no has practicado.',
    seeProgress: 'Ver progreso',
    weekLabel: (n: number) => `Has practicado ${n} de los últimos 7 días.`,
    /** Sunday first, like Date.getDay(). */
    days: ['D', 'L', 'M', 'X', 'J', 'V', 'S'],
    totals: (saved: number, learned: number) =>
      `${p(saved, 'palabra guardada', 'palabras guardadas')} · ${p(learned, 'consolidada', 'consolidadas')}`,
    rate: (rate: string) => `${rate} de acierto en 30 días`,
    activeDays: (n: number) => `Has practicado ${p(n, 'día', 'días')} en el último año.`,
    empty: 'Aquí verás los días en que practicas con tu asistente.',
    label: (n: number) => `Calendario de actividad: ${p(n, 'día', 'días')} con práctica en el último año.`,
    /** Monday first; every other day is labelled. */
    weekdays: ['L', '', 'X', '', 'V', '', 'D'],
    reviewUnit: ['repaso', 'repasos'] as [string, string],
    lessonUnit: ['lección', 'lecciones'] as [string, string],
    less: 'Menos',
    more: 'Más',
  },

  settings: {
    claudeTitle: 'Cómo te habla tu asistente',
    saved: 'Guardado. Tu asistente lo tendrá en cuenta en la próxima conversación.',
    autosave: 'Los cambios se guardan solos.',
    appTitle: 'La app',
    accountTitle: 'Tu cuenta',
    claude: 'Asistente de IA',
    connected: (names: string) => `Conectado: ${names}. La guía sigue aquí por si conectas otro.`,
    notConnected: 'Aún no hay ningún asistente conectado.',
    seeGuide: 'Ver la guía',
    connect: 'Conectar asistente',
    language: 'Idioma de Lacuna',
    languageSub: 'El de los menús y los textos. No cambia el idioma en que te explica tu asistente.',
    appearance: 'Apariencia',
    appearanceSub: 'Por defecto sigue la de tu sistema. Lo que elijas se recuerda en este navegador.',
    yourWords: 'Tus palabras',
    yourWordsSub: 'Todas en un archivo CSV, para Excel, Numbers, Google Sheets o Anki.',
    session: 'Sesión',
    supportTitle: 'Apoya Lacuna',
    supportSub: 'Es gratis y sin anuncios. Las donaciones en Ko-fi ayudan a pagar el servidor.',
    supportButton: 'Apoyar en Ko-fi',
    allData: 'Todos tus datos',
    allDataSub: 'Tu cuenta, tus ajustes, tus palabras y sus repasos, en un archivo JSON.',
    downloadData: 'Descargar mis datos',
    deleteTitle: 'Borrar la cuenta',
    deleteSub: 'Se borran tu cuenta y todas tus palabras, y tu asistente deja de tener acceso. No se puede deshacer.',
    deleteButton: 'Borrar la cuenta',
  },

  deleteAccount: {
    title: '¿Borrar tu cuenta?',
    text: (words: number): ReactNode => (
      <>
        Se borrarán tu cuenta, tus ajustes{words > 0 ? ` y tus ${p(words, 'palabra', 'palabras')} con sus repasos` : ''}, y
        tu asistente dejará de tener acceso. No se puede deshacer.
      </>
    ),
    gentler: (download: string): ReactNode => (
      <>
        Antes puedes <a href={download} download>descargar tus datos</a>. Si solo quieres dejarlo un tiempo, basta con
        cerrar sesión: tus palabras te esperarán.
      </>
    ),
    confirm: 'Borrar la cuenta',
    deleting: 'Borrando…',
    failed: 'No se pudo borrar la cuenta. Inténtalo de nuevo.',
    doneTitle: 'Tu cuenta se ha borrado',
    doneText:
      'Tus palabras, tus repasos y el acceso de tu asistente ya no están en Lacuna. Si quieres, quita también Lacuna de sus conectores.',
    home: 'Ir a la portada',
  },

  form: {
    levels: {
      beginner: { title: 'Principiante', hint: 'A1–A2 · Entiendo frases sencillas, pero me cuesta mantener una conversación.' },
      intermediate: { title: 'Intermedio', hint: 'B1–B2 · Me defiendo hablando, pero me faltan palabras.' },
      advanced: { title: 'Avanzado', hint: 'C1–C2 · Hablo con soltura y quiero pulir matices y expresiones.' },
    } satisfies Record<Level, { title: string; hint: string }>,
    native: 'Tu idioma nativo',
    nativeHint: 'Tu asistente te dará traducciones y explicaciones en este idioma.',
    level: 'Tu nivel de inglés',
    newPerDay: (n: number): ReactNode => (
      <>
        Palabras nuevas al día: <strong>{n}</strong>
      </>
    ),
    newPerDayTitle: 'Palabras nuevas al día',
    fewer: 'Una menos',
    more: 'Una más',
    newPerDayHint: 'Tu asistente anota todas las palabras que te falten; esto solo limita cuántas empieza a practicar contigo cada día.',
    newPerDayValue: (n: number) => `${p(n, 'palabra nueva', 'palabras nuevas')} al día`,
    failed: 'No se pudieron guardar los ajustes. Inténtalo de nuevo.',
  },

  connect: {
    sub: 'Añade Lacuna a tu asistente de IA como conector para que guarde y repase tus palabras. Funciona con Claude, ChatGPT y cualquier asistente que se conecte por MCP.',
    /** "Claude (desde el 3 de diciembre de 2026)". */
    connectedItem: (name: string, date: string) => `${name} (desde el ${date})`,
    connectedList: (list: string) => `Conectado: ${list}. Esta guía queda aquí por si conectas otro asistente u otra cuenta.`,
    once: 'Se hace una sola vez; después Lacuna está en ese asistente en todos tus dispositivos.',
    which: 'Qué asistente usas',
    other: 'Otro',
    where: 'Dónde vas a conectarlo',
    desktop: 'En el ordenador',
    mobile: 'En el móvil',
    copyTitle: 'Copia la dirección de Lacuna',
    address: 'Dirección del conector',
    addTitle: (name: string) => `Añádela en ${name} como conector`,
    desktopAdd: (settings: string): ReactNode => (
      <>
        En <a href={settings}>claude.ai</a> o en la app de escritorio, abre <strong>Plugins</strong> (en versiones
        anteriores, <em>Settings → Connectors</em>), pulsa <strong>Add</strong> y elige <strong>Add custom connector</strong>.
      </>
    ),
    desktopAddAlt: 'Página «Your plugins» de Claude con el menú Add abierto y la opción «Add custom connector».',
    desktopUrl: (
      <>
        Pega la dirección en <strong>Server URL</strong> y pulsa <strong>Continue</strong>. Si te pide nombre, escribe{' '}
        <strong>Lacuna</strong>; si aparecen campos de OAuth, déjalos vacíos.
      </>
    ) as ReactNode,
    desktopUrlAlt:
      'Diálogo «Add custom connector» con https://lacuna-app.com/mcp escrito en «Server URL» y el botón Continue.',
    signInTitle: 'Inicia sesión y acepta',
    desktopSignIn: (email: string | null): ReactNode => (
      <>
        Claude abre una página de Lacuna: pulsa <strong>Continuar con Google</strong>, entra con la misma cuenta
        {email ? ` (${email})` : ''} y pulsa <strong>Conectar</strong>. Al volver, Lacuna aparece en Plugins como{' '}
        <strong>Connected</strong>.
      </>
    ),
    desktopConnectedAlt:
      'Ficha del conector de Lacuna en Claude, marcado como Connected, con su dirección y sus herramientas.',
    /** The phone screenshots of the Claude app, in this language. The page Claude opens is the same for both. */
    mobileShots: {
      settings: { src: '/guide/m1-settings.png', width: 600, height: 308 },
      add: { src: '/guide/m2-add.png', width: 600, height: 308 },
      form: { src: '/guide/m3-form.png', width: 600, height: 572 },
      continue: { src: '/guide/en/m4-continue.png', width: 600, height: 412 },
    },
    mobileSettings: (
      <>
        En la app de Claude, abre la <strong>Configuración</strong> y entra en <strong>Conectores</strong>.
      </>
    ) as ReactNode,
    mobileSettingsAlt: 'Configuración de la app de Claude en el móvil, con la opción Conectores.',
    mobileAdd: (
      <>
        Pulsa <strong>+</strong> arriba a la derecha y elige <strong>Agregar conector personalizado</strong>.
      </>
    ) as ReactNode,
    mobileAddAlt: 'Menú del botón + en Conectores, con «Explorar conectores» y «Agregar conector personalizado».',
    mobileForm: (
      <>
        Escribe <strong>Lacuna</strong> como nombre, pega la dirección en <strong>URL del servidor MCP</strong> y pulsa{' '}
        <strong>Continuar</strong>.
      </>
    ) as ReactNode,
    mobileFormAlt:
      'Formulario «Agregar conector personalizado» con el nombre Lacuna, la dirección https://lacuna-app.com/mcp y el botón Continuar.',
    mobileSignIn: (email: string | null): ReactNode => (
      <>
        Se abre una página de Lacuna: pulsa <strong>Continuar con Google</strong>, entra con la misma cuenta
        {email ? ` (${email})` : ''} y pulsa <strong>Conectar</strong>. Al volver, Lacuna aparece en la lista de
        Conectores.
      </>
    ),
    mobileContinueAlt: 'Página «Connect Claude?» de Lacuna en el móvil, en inglés, con el botón «Continue with Google».',
    permissionTitle: 'Deja que Claude use Lacuna sin preguntar',
    permission: (settings: string): ReactNode => (
      <>
        Por defecto Claude pide permiso cada vez que usa una herramienta, y en modo voz no basta con decir que sí: hay que
        tocar el aviso en la pantalla. Para practicar hablando sin interrupciones, en <a href={settings}>claude.ai</a> abre
        Lacuna en <strong>Plugins</strong>, ve a <strong>Permissions</strong> y elige <strong>Always allow</strong> en{' '}
        <strong>Read-only tools</strong>. En <strong>Write/delete tools</strong>, pon <strong>Always allow</strong> en «Save a
        word or expression» y «Record how a word went», y deja «Edit a saved word» y «Delete a saved word» en{' '}
        <strong>Needs approval</strong>, para que cambiar o borrar una palabra siempre te pregunte.
      </>
    ),
    /** The same choice in the Claude phone app, tool by tool. The tool names are Lacuna's, always in English. */
    permissionMobile: (
      <>
        Por defecto Claude pide permiso cada vez que usa una herramienta, y en modo voz no basta con decir que sí: hay que
        tocar el aviso en la pantalla. Para practicar hablando sin interrupciones, en la app de Claude abre{' '}
        <strong>Configuración</strong>, entra en <strong>Conectores</strong> y toca Lacuna. Toca cada herramienta y pon{' '}
        <strong>Siempre</strong> en «Save a word or expression», «Get words to practise», «Learning progress», «Record how
        a word went» y «Search saved words». Deja <strong>Preguntar</strong> en «Edit a saved word» y «Delete a saved
        word», para que cambiar o borrar una palabra siempre te pida permiso.
      </>
    ) as ReactNode,
    permissionMobileShot: { src: '/guide/m5-permissions.png', width: 600, height: 635 },
    permissionMobileAlt:
      'Herramientas del conector de Lacuna en la app de Claude: Siempre en todas menos «Delete a saved word» y «Edit a saved word», que están en Preguntar.',
    permissionAlt:
      'Pestaña Permissions del conector de Lacuna, con las herramientas agrupadas en Read-only tools y Write/delete tools, todas en Needs approval.',
    practiseTitle: 'Practica',
    practise: (
      <>
        Abre una conversación nueva, mejor en <strong>modo voz</strong> para practicar speaking, y di por ejemplo{' '}
        <em lang="en">«Let's practise my English»</em>. Tu asistente empezará con las palabras que te toca repasar.
      </>
    ) as ReactNode,
    projectSummary: 'Opcional: instrucciones para un Proyecto',
    projectText:
      'Claude y ChatGPT permiten crear Proyectos con instrucciones propias. Si creas uno (por ejemplo, «English speaking») y pegas esto en sus instrucciones, cada conversación de ese Proyecto empezará igual. Ya llevan tu idioma y tu nivel.',
    projectLabel: 'Instrucciones del Proyecto',
    note: 'Necesitas una cuenta de Claude que permita añadir conectores personalizados. En el plan gratuito solo se puede tener uno, y en las cuentas de empresa (Team o Enterprise) solo el propietario puede añadirlos.',

    // ChatGPT (task 4.8). Its UI is named in English: the labels of the screenshots.
    chatgptAdd: (
      <>
        En <a href="https://chatgpt.com">chatgpt.com</a> o en la app de escritorio de ChatGPT, abre la configuración y
        entra en <strong>Plugins</strong>. Pulsa <strong>Add</strong> y elige <strong>Add custom MCP server</strong>. En el
        móvil no se puede añadir, pero después Lacuna también funciona allí.
      </>
    ) as ReactNode,
    chatgptAddAlt: 'Menú Add de Plugins en ChatGPT, con la opción «Add custom MCP server».',
    chatgptForm: (
      <>
        Escribe <strong>Lacuna</strong> en <strong>Name</strong>, pega la dirección en <strong>Server URL</strong> y deja{' '}
        <strong>OAuth</strong> en <strong>Authentication</strong>. Marca que entiendes el aviso y pulsa{' '}
        <strong>Create as a plugin</strong>.
      </>
    ) as ReactNode,
    chatgptFormAlt:
      'Formulario «Add custom MCP server» de ChatGPT, con el nombre, la dirección https://lacuna-app.com/mcp, OAuth y el botón «Create as a plugin».',
    chatgptSignIn: (email: string | null): ReactNode => (
      <>
        Pulsa <strong>Continue to Lacuna</strong>. Se abre una página de Lacuna: pulsa{' '}
        <strong>Continuar con Google</strong>, entra con la misma cuenta{email ? ` (${email})` : ''} y pulsa{' '}
        <strong>Conectar</strong>. Al volver, Lacuna aparece en tus plugins, activado.
      </>
    ),
    chatgptContinueAlt: 'Diálogo de ChatGPT con el botón «Continue to Lacuna MCP».',
    chatgptNote: 'Lo hemos probado con ChatGPT Plus, también en modo voz. Los servidores MCP personalizados se añaden desde chatgpt.com o la app de escritorio; en las cuentas de empresa puede hacer falta que lo active un administrador.',

    // Any other assistant that connects to remote MCP servers.
    otherAdd: (
      <>
        Busca en los ajustes de tu asistente la opción para añadir un <strong>conector</strong> o un{' '}
        <strong>servidor MCP personalizado</strong> (a veces «remote MCP server»). Pega la dirección y, si te pregunta por la
        autenticación, elige <strong>OAuth</strong>.
      </>
    ) as ReactNode,
    otherSignIn: (email: string | null): ReactNode => (
      <>
        Se abre una página de Lacuna: pulsa <strong>Continuar con Google</strong>, entra con la misma cuenta
        {email ? ` (${email})` : ''} y pulsa <strong>Conectar</strong>.
      </>
    ),
    otherNote: 'Tu asistente tiene que admitir servidores MCP remotos con OAuth. Gemini (en la web, por ahora en inglés) y Le Chat de Mistral, por ejemplo, lo admiten.',

    // Permissions where Lacuna can't show the exact screen.
    permissionGenericTitle: 'Aprueba el permiso en la pantalla',
    permissionGeneric: (
      <>
        Las primeras veces, tu asistente puede pedirte permiso antes de usar Lacuna. En modo voz no basta con decir que sí:
        hay que tocar el aviso en la pantalla. Si tu asistente deja aprobarlo para siempre, hazlo para las herramientas que
        guardan y repasan palabras, y deja que pregunte antes de borrar.
      </>
    ) as ReactNode,
  },
};

export type Messages = typeof es;
