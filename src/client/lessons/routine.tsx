import { beginnerScript } from './script';
import type { Lesson } from './types';

const expressions: Lesson['expressions'] = [
  ['get up', 'levantarse', 'I get up at seven.'],
  ['have breakfast', 'desayunar', 'I have breakfast at home.'],
  ['go to work', 'ir a trabajar', 'I go to work by bus.'],
  ['start / finish', 'empezar / terminar', 'I start at nine and finish at five.'],
  ['have lunch', 'comer a mediodía', 'We have lunch at one.'],
  ['get home', 'llegar a casa', 'I get home at six.'],
  ['go to bed', 'acostarse', 'I go to bed at eleven.'],
  ['usually', 'normalmente', 'I usually cook in the evening.'],
  ['every day', 'todos los días', 'I walk every day.'],
  ['at the weekend', 'el fin de semana', 'At the weekend I get up late.'],
];

/** Talking about your day, for Spanish speakers (A1). */
export const routine: Lesson = {
  language: 'es',
  idea: {
    title: 'Un verbo, una hora',
    text: (
      <>
        Para contar tu día basta con el presente: <em lang="en">I get up at seven</em>. Solo cambia con{' '}
        <em lang="en">he</em> y <em lang="en">she</em>, que añaden una <em lang="en">‑s</em>:{' '}
        <em lang="en">she gets up at six</em>. Cuéntalo en orden:
      </>
    ),
    steps: [
      ['Empieza por la mañana:', 'I get up at seven and have breakfast.'],
      ['Sigue con el trabajo o los estudios:', 'I start work at nine.'],
      ['Di lo que sueles hacer:', 'I usually get home at six.'],
      ['Pregunta tú:', 'What time do you get up?'],
    ],
  },
  expressions,
  mistakes: [
    {
      wrong: 'I get up at the seven.',
      right: 'I get up at seven.',
      why: (
        <>
          Las horas van con <em lang="en">at</em> y sin artículo.
        </>
      ),
    },
    {
      wrong: 'I go to the work by bus.',
      right: 'I go to work by bus.',
      why: (
        <>
          Tampoco llevan artículo <em lang="en">go to work</em> ni <em lang="en">go to bed</em>. Y «a casa» es solo{' '}
          <em lang="en">go home</em>.
        </>
      ),
    },
    {
      wrong: 'My sister work in a bank.',
      right: 'My sister works in a bank.',
      why: (
        <>
          Con <em lang="en">he, she, it</em>, el verbo lleva <em lang="en">‑s</em>.
        </>
      ),
    },
    {
      wrong: 'I have always breakfast at home.',
      right: 'I always have breakfast at home.',
      why: (
        <>
          <em lang="en">Always, usually, sometimes</em> y <em lang="en">never</em> van delante del verbo.
        </>
      ),
    },
    {
      wrong: 'At what hour do you start?',
      right: 'What time do you start?',
      why: (
        <>
          «¿A qué hora?» es <em lang="en">what time</em>.
        </>
      ),
    },
  ],
  dialogue: [
    ['Kate', 'What time do you get up?'],
    ['Diego', "I usually get up at half past six. I start work at eight."],
    ['Kate', "That's early! Do you have breakfast at home?"],
    ['Diego', 'Yes, always. And you? What time do you start?'],
    ['Kate', 'I start at ten, so I get up at eight.'],
    ['Diego', 'And what do you do in the evening?'],
    ['Kate', 'I sometimes go to the gym, but I usually watch TV.'],
  ],
  exercises: [
    ['Di a qué hora te levantas y a qué hora desayunas.', ['I get up at seven and I have breakfast at half past seven.']],
    ['Di que normalmente llegas a casa a las seis.', ['I usually get home at six.']],
    ['Di que tu hermano trabaja los sábados.', ['My brother works on Saturdays.']],
    ['Pregúntale a alguien a qué hora se acuesta.', ['What time do you go to bed?']],
  ],
  mission: {
    title: 'Tu misión: organizarte con Sam',
    text: 'Acabas de mudarte y compartes piso con Sam. Solo hay un baño y una cocina, así que os contáis cómo es vuestro día para no chocar.',
    goals: [
      'Di a qué hora te levantas y a qué hora empiezas a trabajar o a estudiar.',
      'Cuenta dos cosas que haces por la tarde o por la noche.',
      'Usa dos veces always, usually, sometimes o never.',
      'Hazle a Sam al menos dos preguntas sobre su día.',
    ],
  },
  script: beginnerScript({
    id: 'routine',
    scene:
      "You are Sam, my new flatmate. There's only one bathroom and one kitchen, so we're telling each other about our normal day. You get up at seven, have a shower, start work at nine in a shop, get home at six and usually cook at half past seven. We want to agree on when each of us uses the bathroom in the morning.",
    play: [
      'Ask about my morning first, then about my evening. Ask about times, one at a time.',
      "Say what you do only when I ask. If I haven't asked you anything after five turns, say something like: \"And my day… what do you want to know?\"",
      'Near the end, suggest a simple plan for the bathroom based on what I said, and ask if it\'s OK.',
    ],
    expressions,
    goals: [
      'I said what time I get up and what time I start work or classes.',
      'I said two things I do in the afternoon or evening.',
      'I used always, usually, sometimes or never at least twice.',
      'I asked you at least two questions about your day.',
    ],
  }),
  variations: [
    "You work at night in a hospital: you start at ten in the evening, get home at seven in the morning and sleep until two. You are still Sam. Our problem isn't only the bathroom: you need the flat to be quiet in the morning. The plan you suggest at the end is about that.",
    'You get up at exactly the same time as me, whatever time I say, and you need the bathroom for half an hour. Find a plan with me: ask me what we can do.',
    "We're not flatmates: we're colleagues on our first day, having lunch, and you want us to travel to work together in your car. You are still Sam. You leave home at half past seven and you go to the gym before going home. The plan at the end is about the car.",
  ],
};
