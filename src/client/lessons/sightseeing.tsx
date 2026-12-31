import { elementaryScript } from './script';
import type { Lesson } from './types';

const expressions: Lesson['expressions'] = [
  ["What's the best…?", '¿cuál es el mejor…?', "What's the best museum in the city?"],
  ['the most interesting', 'el más interesante', 'The castle is the most interesting place here.'],
  ['the cheapest', 'el más barato', "Which tour is the cheapest?"],
  ["We've only got…", 'solo tenemos…', "We've only got one day here."],
  ["I'd like to see…", 'me gustaría ver…', "I'd like to see the old town."],
  ['How long does it take?', '¿cuánto se tarda?', 'How long does it take to get there?'],
  ['What time does it close?', '¿a qué hora cierra?', 'What time does the market close?'],
  ['on foot', 'a pie', "It's ten minutes on foot."],
  ['book', 'reservar', 'Do I have to book?'],
  ['a guided tour', 'una visita guiada', 'Is there a guided tour in Spanish?'],
];

/** Sightseeing, for Spanish speakers (A2). */
export const sightseeing: Lesson = {
  language: 'es',
  idea: {
    title: '«El más» siempre lleva «the»',
    text: (
      <>
        Las palabras cortas añaden <em lang="en">‑est</em>: <em lang="en">the oldest, the cheapest</em>. Las largas
        llevan <em lang="en">the most</em>: <em lang="en">the most famous</em>. Dos van por libre:{' '}
        <em lang="en">the best</em> y <em lang="en">the worst</em>. En la oficina de turismo:
      </>
    ),
    steps: [
      ['Di cuánto tiempo tienes y qué te gusta:', "I've only got one afternoon, and I love art."],
      ['Pide lo mejor:', "What's the most interesting place in the city?"],
      ['Pregunta los detalles:', 'How long does it take? What time does it close?'],
      ['Decide y di por qué:', "First I'm going to see the market, because it closes at two."],
    ],
  },
  expressions,
  mistakes: [
    {
      wrong: "It's the most old church.",
      right: "It's the oldest church.",
      why: (
        <>
          <em lang="en">Old</em> es corta: <em lang="en">the oldest</em>.
        </>
      ),
    },
    {
      wrong: 'The better museum of the city.',
      right: 'The best museum in the city.',
      why: (
        <>
          <em lang="en">Better</em> compara dos cosas; «el mejor» de todas es <em lang="en">the best</em>. Y con lugares,{' '}
          <em lang="en">in</em>.
        </>
      ),
    },
    {
      wrong: 'How much time does it need to go?',
      right: 'How long does it take to get there?',
      why: (
        <>
          «Se tarda» es <em lang="en">it takes</em>: <em lang="en">It takes ten minutes.</em>
        </>
      ),
    },
    {
      wrong: 'Is near of the station?',
      right: 'Is it near the station?',
      why: (
        <>
          Falta <em lang="en">it</em> y sobra <em lang="en">of</em>.
        </>
      ),
    },
    {
      wrong: 'I want to reserve for know the castle.',
      right: "I'd like to book a visit to the castle.",
      why: (
        <>
          <em lang="en">Know</em> es saber o conocer ya. Un sitio nuevo se <em lang="en">visit</em> o se{' '}
          <em lang="en">see</em>.
        </>
      ),
    },
  ],
  dialogue: [
    ['Oficina', 'Hello! How can I help you?'],
    ['Julia', "Hi. We've only got one afternoon here. What's the best thing to see?"],
    ['Oficina', 'Well, the most famous place is the cathedral. Do you like old buildings?'],
    ['Julia', "Yes, I do, but my son doesn't! Is there anything for children?"],
    ['Oficina', "There's the train museum. It's the most popular place for families."],
    ['Julia', 'How long does it take to get there?'],
    ['Oficina', "About fifteen minutes on foot. It's free, but it closes at five."],
    ['Julia', "Great. We're going to see the museum first, and then the cathedral."],
  ],
  exercises: [
    ['Pregunta cuál es el parque más bonito de la ciudad.', ["What's the most beautiful park in the city?", "What's the nicest park in the city?"]],
    ['Di que solo tienes dos horas.', ["I've only got two hours.", 'I only have two hours.']],
    ['Pregunta cuánto se tarda en llegar al castillo.', ['How long does it take to get to the castle?']],
    ['Pregunta si tienes que reservar.', ['Do I have to book?']],
  ],
  mission: {
    title: 'Tu misión: Westford en un día',
    text: 'Son las diez de la mañana y acabas de llegar a Westford, una ciudad inglesa que nos hemos inventado. Tienes 25 libras y tu autobús sale a las seis. En la oficina de turismo te pueden ayudar, pero no te lo van a organizar. No da tiempo ni dinero para todo.',
    goals: [
      'Di cuánto tiempo tienes y qué te gusta.',
      'Pregunta por lo mejor, lo más antiguo, lo más barato… al menos dos veces.',
      'Pregunta cuánto se tarda o a qué hora cierra algo.',
      'Decide qué vas a ver y en qué orden, y di por qué.',
    ],
  },
  script: elementaryScript({
    id: 'sightseeing',
    scene:
      "You work at the tourist office in Westford, a small English city that doesn't exist. It's ten in the morning, I have one day and twenty-five pounds, and my bus leaves at six. The facts, for you only. The castle: the oldest and most famous place, eighteen pounds, two hours, closes at five, twenty minutes on foot. The boat trip: the most beautiful views, twelve pounds, one hour, the last boat is at three. The market: the best and cheapest food, closes at two. The city museum: free, one hour, closes at four, next to the market.",
    play: [
      "Ask how you can help. If I don't tell you, ask how long I've got, and then what I like.",
      'Then tell me there are four places: the castle, the boat trip, the market and the museum. Say only their names, and ask what I\'d like to know.',
      "Never say on your own which one is the best, the oldest or the cheapest, or any price, time or distance: answer just what I ask. If I don't ask anything, say: \"They're all very different, you know!\" and wait.",
      "If I ask for \"the best\", ask \"The best for what?\" once, and then answer.",
      "Don't make the plan for me. If I haven't told you one, ask: \"So, what are you going to do first?\" and then why. If the plan doesn't work, because of the time or the money, tell me the problem and let me change it.",
    ],
    expressions,
    goals: [
      'I said how long I had and what I liked.',
      'I asked for the best, the oldest, the cheapest, the most… thing at least twice ("I\'d like to see the oldest place" counts too).',
      'I asked how long something took or what time it closed.',
      'I decided what to see, in which order, and said why.',
    ],
  }),
  variations: [
    'The castle is closed today for a wedding. Tell me only when I choose it or ask about it. If I ask for something similar, there\'s an old tower: the oldest building after the castle, five pounds, a hundred and fifty steps and closes at three.',
    "You don't work at the office: you're an old man sitting on a bench, you've lived here all your life and you have strong opinions. The castle is \"the most boring place in England\" and the market is \"the best thing in the world\". Give me the right facts when I ask, but try to change my mind.",
    "It's raining a lot and it isn't going to stop. There are no boats today, and the market is half empty: tell me when I ask about them. I have no umbrella; the shop next door sells the cheapest ones, for eight pounds, if I ask.",
  ],
};
