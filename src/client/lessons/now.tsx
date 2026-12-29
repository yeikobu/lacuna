import { beginnerScript } from './script';
import type { Lesson } from './types';

const expressions: Lesson['expressions'] = [
  ['What are you doing?', '¿qué estás haciendo?', "Hi! What are you doing?"],
  ["I'm waiting for…", 'estoy esperando a…', "I'm waiting for a friend."],
  ["I'm looking for…", 'estoy buscando…', "I'm looking for the café."],
  ["I'm sitting / standing", 'estoy sentado / de pie', "I'm sitting near the door."],
  ["I'm wearing…", 'llevo puesto…', "I'm wearing a blue jacket."],
  ["It's raining", 'está lloviendo', "It's raining and I'm cold."],
  ['Can you see…?', '¿ves…?', 'Can you see the big tree?'],
  ['over there', 'allí', "He's over there, near the bus."],
  ['next to me', 'a mi lado', "There's a man next to me."],
  ["I'm coming!", '¡voy!', "Wait there. I'm coming!"],
];

/** Saying what you're doing right now, for Spanish speakers (A1). */
export const now: Lesson = {
  language: 'es',
  idea: {
    title: 'Lo de ahora mismo lleva «‑ing»',
    text: (
      <>
        <em lang="en">I wait</em> es lo que haces siempre; <em lang="en">I'm waiting</em>, lo que haces ahora. Son dos
        piezas y no puede faltar ninguna: <em lang="en">I'm</em> y el verbo en <em lang="en">‑ing</em>. Por teléfono:
      </>
    ),
    steps: [
      ['Di dónde estás:', "I'm in the park, near the café."],
      ['Di qué haces:', "I'm sitting on a bench and drinking a coffee."],
      ['Describe lo que ves:', 'A woman is running with her dog.'],
      ['Pregunta:', 'Where are you? What are you wearing?'],
    ],
  },
  expressions,
  mistakes: [
    {
      wrong: 'I waiting for you.',
      right: "I'm waiting for you.",
      why: (
        <>
          Falta <em lang="en">am</em>. «Estoy» no se puede quitar.
        </>
      ),
    },
    {
      wrong: 'What you are doing?',
      right: 'What are you doing?',
      why: (
        <>
          En la pregunta, <em lang="en">are</em> va delante de <em lang="en">you</em>.
        </>
      ),
    },
    {
      wrong: 'Is raining.',
      right: "It's raining.",
      why: (
        <>
          El tiempo también necesita sujeto: <em lang="en">it</em>.
        </>
      ),
    },
    {
      wrong: "I'm wearing a jacket blue.",
      right: "I'm wearing a blue jacket.",
      why: 'El color va delante de la prenda.',
    },
    {
      wrong: "I'm waiting you.",
      right: "I'm waiting for you.",
      why: (
        <>
          <em lang="en">Wait</em> lleva <em lang="en">for</em>, igual que <em lang="en">look for</em>, «buscar».
        </>
      ),
    },
  ],
  dialogue: [
    ['Lola', "Hi, Dan! Where are you? I'm at the station."],
    ['Dan', "Me too! What are you doing?"],
    ['Lola', "I'm standing next to the ticket machine."],
    ['Dan', "I can't see you. What are you wearing?"],
    ['Lola', "I'm wearing a red coat and I'm holding a big bag."],
    ['Dan', "Ah, I can see you! A man is talking to you."],
    ['Lola', "Yes, he's asking the time. Come here!"],
    ['Dan', "I'm coming!"],
  ],
  exercises: [
    ['Di que estás esperando el autobús.', ["I'm waiting for the bus."]],
    ['Di que llevas unos pantalones negros.', ["I'm wearing black trousers."]],
    ['Una niña juega con una pelota. Descríbelo.', ['A girl is playing with a ball.']],
    ['Pregúntale a alguien qué está haciendo.', ['What are you doing?']],
  ],
  mission: {
    title: 'Tu misión: encontrar a Mia',
    text: 'Has quedado con Mia en un parque enorme y no os encontráis, así que la llamas. Describid lo que lleváis y lo que veis hasta encontraros. Inventa tú dónde estás y qué pasa a tu alrededor.',
    goals: [
      'Di dónde estás y qué estás haciendo.',
      'Di qué ropa llevas.',
      'Di qué está haciendo alguien que ves cerca.',
      'Hazle a Mia al menos dos preguntas para encontrarla.',
    ],
  },
  script: beginnerScript({
    id: 'now',
    scene:
      "You are Mia, my friend. We're meeting in a very big park, but we can't find each other, so I'm phoning you. You're standing near a lake, wearing a yellow coat and eating an ice cream. Next to you, two boys are feeding the ducks.",
    play: [
      "Answer the phone happily and say you can't see me. Ask where I am, then what I'm wearing, then what I can see, one question at a time.",
      "Tell me about your place, your clothes or what's happening near you only when I ask, one thing at a time. If I haven't asked you anything after five turns, say: \"Hmm, I still can't see you. Ask me something!\"",
      "Find each other only when I've described myself and something near me, and have asked about you. Then say you can see me, using something I told you.",
    ],
    expressions,
    goals: [
      'I said where I was and what I was doing.',
      'I said what I was wearing.',
      'I said what someone near me was doing.',
      'I asked you at least two questions to find you.',
    ],
  }),
  variations: [
    "We're meeting in a busy train station, not a park. You're standing next to a flower shop, wearing a green hat and carrying a big suitcase. A man near you is playing the violin.",
    "It has just started raining in the park. You're under a tree, wearing a white T-shirt with no coat, and you're cold and laughing. A family next to you is running to their car. Ask me if I've got an umbrella.",
    "At one point, say you can see me and describe the wrong person: someone in different clothes doing something else. Wait for me to say it isn't me.",
  ],
};
