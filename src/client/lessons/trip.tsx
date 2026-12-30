import { elementaryScript } from './script';
import type { Lesson } from './types';

const expressions: Lesson['expressions'] = [
  ['a single / a return', 'un billete de ida / de ida y vuelta', 'A return to Bath, please.'],
  ['Which platform…?', '¿qué andén…?', 'Which platform does it leave from?'],
  ['leave / arrive', 'salir / llegar', 'It leaves at ten and arrives at noon.'],
  ['get on / get off', 'subir / bajar', 'We have to get off at the next station.'],
  ['change trains', 'hacer transbordo', 'Do I have to change trains?'],
  ['miss the train', 'perder el tren', "I don't want to miss the train."],
  ['delayed', 'con retraso', 'Our train is delayed.'],
  ['the next train', 'el próximo tren', 'What time is the next train to Oxford?'],
  ['Could you…?', '¿podría…?', 'Could you help me, please?'],
  ['to see / to visit', 'para ver / para visitar', "I'm going to London to see a friend."],
];

/** Sorting out a train journey, for Spanish speakers (A2). */
export const trip: Lesson = {
  language: 'es',
  idea: {
    title: '«Para» delante de un verbo es «to»',
    text: (
      <>
        Vas a Londres «para ver» a alguien: <em lang="en">to see a friend</em>, nunca <em lang="en">for see</em>. Y si
        necesitas que te ayuden, <em lang="en">could you…?</em> suena más amable que <em lang="en">can you…?</em> En la
        estación:
      </>
    ),
    steps: [
      ['Pide el billete:', 'A return to York, please.'],
      ['Pregunta la hora y el andén:', 'What time does it leave? Which platform?'],
      ['Explica para qué viajas:', 'I have to be there at six to meet a friend.'],
      ['Pide ayuda si algo falla:', 'My train is delayed. Could you help me, please?'],
    ],
  },
  expressions,
  mistakes: [
    {
      wrong: "I'm going to York for see a friend.",
      right: "I'm going to York to see a friend.",
      why: (
        <>
          Con un verbo, «para» es <em lang="en">to</em>. <em lang="en">For</em> va con cosas:{' '}
          <em lang="en">for a party</em>.
        </>
      ),
    },
    {
      wrong: 'I lost the train.',
      right: 'I missed the train.',
      why: (
        <>
          Se <em lang="en">lose</em> una maleta; los trenes, <em lang="en">miss</em>.
        </>
      ),
    },
    {
      wrong: 'What time leaves the train?',
      right: 'What time does the train leave?',
      why: (
        <>
          La pregunta necesita <em lang="en">does</em>, y el verbo va al final y sin <em lang="en">‑s</em>.
        </>
      ),
    },
    {
      wrong: 'It arrives to London at nine.',
      right: 'It arrives in London at nine.',
      why: (
        <>
          <em lang="en">Arrive in</em> una ciudad, <em lang="en">arrive at</em> una estación. Nunca{' '}
          <em lang="en">to</em>.
        </>
      ),
    },
    {
      wrong: 'I go down in the next station.',
      right: "I'm getting off at the next station.",
      why: (
        <>
          De un tren o un autobús se baja con <em lang="en">get off</em>.
        </>
      ),
    },
  ],
  dialogue: [
    ['Elena', 'Hi. A single to Cambridge, please.'],
    ['Taquillero', "That's eighteen pounds. The next train leaves at 10:20."],
    ['Elena', 'Which platform does it leave from?'],
    ['Taquillero', "Platform nine. But I'm afraid it's delayed. Forty minutes."],
    ['Elena', 'Oh no! I have to be there at twelve to see a flat. Could you help me?'],
    ['Taquillero', "Let me see… There's a train at 10:35, but you have to change at Ely."],
    ['Elena', 'What time does it arrive in Cambridge?'],
    ['Taquillero', 'At ten to twelve.'],
    ['Elena', "Perfect. I'll take that one. Thank you!"],
  ],
  exercises: [
    ['Pide un billete de ida y vuelta a Brighton.', ['A return to Brighton, please.', 'Could I have a return to Brighton, please?']],
    ['Pregunta a qué hora sale el próximo tren a Leeds.', ['What time does the next train to Leeds leave?', 'What time is the next train to Leeds?']],
    ['Di que vas a Londres para visitar a tu hermana.', ["I'm going to London to visit my sister."]],
    ['Pregunta si tienes que cambiar de tren.', ['Do I have to change trains?', 'Do I have to change?']],
  ],
  mission: {
    title: 'Tu misión: llegar a York antes de las siete',
    text: 'Son las cuatro y cuarto y estás en la estación de Mánchester. A las siete tienes que estar en York: es el cumpleaños de una amiga y hay una cena sorpresa. Compra el billete y entérate de todo. Algo se va a torcer.',
    goals: [
      'Compra un billete y di si es de ida o de ida y vuelta.',
      'Pregunta a qué hora sale el tren y de qué andén.',
      'Explica para qué tienes que llegar a tiempo.',
      'Cuando algo falle, encuentra otra forma de llegar y comprueba a qué hora llega.',
    ],
  },
  script: elementaryScript({
    id: 'trip',
    scene:
      "You work at the ticket office of Manchester station. It's quarter past four. I have to be in York before seven. The facts: the direct train to York leaves at quarter to five from platform 13 and arrives at quarter past six; a single is twenty pounds and a return is thirty-two. Another train leaves at five o'clock from platform 4: I have to change trains at Leeds, and it arrives in York at twenty-five to seven.",
    play: [
      "Ask how you can help. If I don't say single or return, ask which. Tell me the price and give me the ticket.",
      "Don't tell me the time or the platform until I ask for each one. If I say goodbye without asking, say \"Have a good trip!\" and wait.",
      "When I know the time and the platform, say: \"Oh, wait a moment. I'm sorry, that train is delayed. Ninety minutes.\" Then wait. Don't offer me a solution.",
      "If I only say OK, ask: \"Is that a problem for you?\" If I say I have to arrive on time, ask why, if I haven't told you.",
      "Tell me about the other train only when I ask for help or for another way to get there: say just that there's one at five o'clock, and let me ask about the rest. My ticket is good for it. If I'm leaving and I haven't asked when it arrives, ask: \"Is there anything else you need to know about it?\"",
    ],
    expressions,
    goals: [
      'I bought a ticket and said if it was a single or a return.',
      'I asked what time the train left and which platform.',
      'I explained why I had to be there on time.',
      'When something went wrong, I found another way to get there and asked what time it arrives.',
    ],
  }),
  variations: [
    "The train isn't delayed: it's cancelled, and there are no more trains to York today. The other way to get there is a bus from the bus station next door: it leaves at half past four, takes two hours and costs twelve pounds. I get my money back for the train.",
    'The station is very noisy. The first time you tell me a time and the first time you tell me a platform, part of it is lost: say "It leaves at quarter…" or "Platform thir…", with "…" where the noise is, so that I have to ask again.',
    'The five o\'clock train has a problem too: it\'s full. Tell me when I choose it. There\'s one more at ten past five from platform 2, direct, arriving at quarter to seven, but it costs ten pounds more. Let me ask, and decide.',
  ],
};
