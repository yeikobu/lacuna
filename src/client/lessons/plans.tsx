import { elementaryScript } from './script';
import type { Lesson } from './types';

const expressions: Lesson['expressions'] = [
  ['How about…?', '¿y si…?, ¿qué tal…?', 'How about going for a walk?'],
  ["Let's…", 'vamos a…', "Let's have dinner together."],
  ['Shall we…?', '¿te parece si…?', 'Shall we meet at six?'],
  ['Are you free…?', '¿estás libre…?', 'Are you free tomorrow evening?'],
  ["I'm busy", 'estoy ocupado, tengo cosas', "Sorry, I'm busy on Thursday."],
  ["I'm going to…", 'voy a…', "I'm going to visit my parents on Sunday."],
  ['meet up', 'quedar', "Let's meet up after work."],
  ["I'd love to", 'me encantaría', "I'd love to, but I can't."],
  ['Sounds good', 'me parece bien', "Eight o'clock? Sounds good."],
  ['See you there', 'nos vemos allí', 'Great. See you there!'],
];

/** Making plans with someone, for Spanish speakers (A2). */
export const plans: Lesson = {
  language: 'es',
  idea: {
    title: 'Lo que ya has quedado va en «‑ing»',
    text: (
      <>
        Lo que tienes intención de hacer va con <em lang="en">I'm going to</em>: <em lang="en">I'm going to rest</em>.
        Si ya está organizado con alguien, vale el presente en <em lang="en">‑ing</em>:{' '}
        <em lang="en">I'm having dinner with Sara on Friday</em>. Para quedar:
      </>
    ),
    steps: [
      ['Propón algo:', 'How about going to the cinema on Friday?'],
      ['Si no puedes, di por qué:', "I'd love to, but I'm working on Friday."],
      ['Busca otro momento:', 'Are you free on Saturday evening?'],
      ['Confírmalo todo:', 'So, Saturday at seven, outside the station. See you there!'],
    ],
  },
  expressions,
  mistakes: [
    {
      wrong: 'How about go to the beach?',
      right: 'How about going to the beach?',
      why: (
        <>
          Detrás de <em lang="en">how about</em>, <em lang="en">‑ing</em>. Con <em lang="en">let's</em> y{' '}
          <em lang="en">shall we</em>, el verbo solo.
        </>
      ),
    },
    {
      wrong: "Sorry, I can't. Tonight I have dinner with Leo.",
      right: "Sorry, I can't. I'm having dinner with Leo tonight.",
      why: (
        <>
          <em lang="en">I have dinner</em> es lo que haces siempre. Una cita ya cerrada va en{' '}
          <em lang="en">‑ing</em>.
        </>
      ),
    },
    {
      wrong: 'We stay at seven?',
      right: 'Shall we meet at seven?',
      why: (
        <>
          «Quedar» es <em lang="en">meet</em>. <em lang="en">Stay</em> es quedarse en un sitio.
        </>
      ),
    },
    {
      wrong: "I'm agree.",
      right: 'I agree.',
      why: (
        <>
          <em lang="en">Agree</em> ya es «estar de acuerdo». Para aceptar un plan suena mejor{' '}
          <em lang="en">Sounds good!</em>
        </>
      ),
    },
    {
      wrong: "I'm not free the Friday.",
      right: "I'm not free on Friday.",
      why: (
        <>
          Los días van con <em lang="en">on</em> y sin artículo.
        </>
      ),
    },
  ],
  dialogue: [
    ['Marta', 'Hi, Jack! Are you free on Friday evening?'],
    ['Jack', "Sorry, I'm busy. I'm having dinner with my sister. Why?"],
    ['Marta', "There's a new Thai restaurant near my house. How about Saturday?"],
    ['Jack', "I'd love to! What time?"],
    ['Marta', 'Shall we meet at eight?'],
    ['Jack', "I'm working until eight. How about half past?"],
    ['Marta', "Sounds good. Let's meet outside the restaurant."],
    ['Jack', 'Great. Saturday at half past eight. See you there!'],
  ],
  exercises: [
    ['Propón cenar juntos el sábado.', ['How about having dinner on Saturday?', 'Shall we have dinner on Saturday?', "Let's have dinner on Saturday."]],
    ['Di que el jueves no puedes porque trabajas.', ["Sorry, I can't on Thursday. I'm working."]],
    ['Te invitan a un concierto que te encantaría ver. Acepta.', ["I'd love to!", 'Sounds good!']],
    ['Confirma: domingo, a las cinco, delante del museo.', ['So, Sunday at five, outside the museum. See you there!']],
  ],
  mission: {
    title: 'Tu misión: quedar con Ollie',
    text: 'Ollie, un amigo, te llama porque quiere hacer algo contigo esta semana. Tú tienes una cena el jueves y trabajas todo el sábado. Encontrad un plan, un día y una hora que os vengan bien a los dos.',
    goals: [
      'Propón algo que hacer.',
      'Di que no a un día y explica qué vas a hacer.',
      'Propón otro día u otra hora.',
      'Confirma el plan completo: qué, qué día, a qué hora y dónde.',
    ],
  },
  script: elementaryScript({
    id: 'plans',
    scene:
      "You are Ollie, a good friend, and you're phoning me because you'd like to do something together this week. Today is Wednesday. I have a dinner on Thursday and I work all day on Saturday. You're free on Thursday, on Saturday and on Sunday from three o'clock; on Friday you're seeing your parents, and on Sunday morning you play football.",
    play: [
      "Say you'd like to do something this week and ask me for an idea. Don't suggest an activity yourself. Like mine, whatever it is.",
      'Then suggest Thursday. When I say no, ask what I\'m doing. If I don\'t suggest another day, suggest Saturday, and wait again.',
      "If I say yes to Thursday or Saturday, ask: \"Oh, aren't you busy that day?\"",
      "Don't suggest Sunday: leave that to me. If I ask when you're free, say \"Not on Friday. When is good for you?\" If I suggest a time when you're busy, tell me what you're doing.",
      "Let me suggest the time and the place; ask me if I forget. Don't sum up the plan. At the end, say you forget everything and ask me to tell you the whole plan again.",
    ],
    expressions,
    goals: [
      'I suggested something to do.',
      'I said no to a day and explained what I was doing.',
      'I suggested another day or another time.',
      'I confirmed the whole plan: what, which day, what time and where.',
    ],
  }),
  variations: [
    "The first activity I suggest isn't possible: it's closed this week, or the weather is going to be awful. Say so sadly and let me think of something else.",
    "When we have a plan, remember something: \"Oh no, I'm taking my sister to the airport at that time!\" You're free two hours later, but don't say so unless I ask or suggest another time.",
    'When I tell you the whole plan at the end, repeat it with a mistake, such as a different time or place, and wait for me to put you right.',
  ],
};
