import { elementaryScript } from './script';
import type { Lesson } from './types';

const expressions: Lesson['expressions'] = [
  ['I lost…', 'perdí, he perdido…', 'I lost my keys yesterday.'],
  ['I left it on…', 'me lo dejé en…', 'I left it on the bus this morning.'],
  ["It's got…", 'tiene…', "It's got a big pocket on the front."],
  ["It's made of…", 'es de… (material)', "It's made of leather."],
  ['in the front pocket', 'en el bolsillo de delante', 'My phone was in the front pocket.'],
  ['inside', 'dentro', "There's a red wallet inside."],
  ['the one with…', 'el que tiene…', 'Mine is the one with the yellow label.'],
  ["It's mine", 'es mío', "Yes, that's it! It's mine."],
  ["That's not mine", 'ese no es mío', "That's not mine. Mine is bigger."],
  ['Did anyone find…?', '¿alguien ha encontrado…?', 'Did anyone find a black umbrella?'],
];

/** Getting back something you lost, for Spanish speakers (A2). */
export const lost: Lesson = {
  language: 'es',
  idea: {
    title: '«Mine» va solo',
    text: (
      <>
        <em lang="en">It's my bag</em>, pero <em lang="en">it's mine</em>: sin <em lang="en">the</em> y sin repetir la
        cosa. Igual con <em lang="en">yours, his</em> y <em lang="en">hers</em>. En la oficina de objetos perdidos:
      </>
    ),
    steps: [
      ['Di qué has perdido, dónde y cuándo:', 'I left my bag on the train this morning.'],
      ['Descríbelo:', "It's a small black bag. It's made of leather and it's got a long strap."],
      ['Di qué hay dentro:', "There's a wallet and a blue notebook inside."],
      ['Reconócelo, o no:', "That's not mine. Mine is the one with the long strap."],
    ],
  },
  expressions,
  mistakes: [
    {
      wrong: 'I forgot my bag in the bus.',
      right: 'I left my bag on the bus.',
      why: (
        <>
          Si dices dónde, es <em lang="en">leave</em>. Y en autobuses y trenes se va <em lang="en">on</em>.
        </>
      ),
    },
    {
      wrong: "It's the mine.",
      right: "It's mine.",
      why: (
        <>
          «El mío» es solo <em lang="en">mine</em>.
        </>
      ),
    },
    {
      wrong: "It's of leather.",
      right: "It's made of leather.",
      why: (
        <>
          El material, con <em lang="en">made of</em>. También vale <em lang="en">a leather bag</em>.
        </>
      ),
    },
    {
      wrong: 'A backpack blue and big.',
      right: 'A big blue backpack.',
      why: 'Primero el tamaño, luego el color, y los dos delante.',
    },
    {
      wrong: "I've lost it yesterday.",
      right: 'I lost it yesterday.',
      why: (
        <>
          Si dices cuándo fue, como <em lang="en">yesterday</em> o <em lang="en">two days ago</em>, va en pasado simple.
        </>
      ),
    },
  ],
  dialogue: [
    ['Rocío', 'Hello. Did anyone find an umbrella? I left it here last night.'],
    ['Camarero', "We found three! What's yours like?"],
    ['Rocío', "It's long and green, and it's got a wooden handle."],
    ['Camarero', 'Is this one yours?'],
    ['Rocío', "No, that's not mine. Mine is darker."],
    ['Camarero', 'What about this one? There\'s a name inside.'],
    ['Rocío', "Yes, it's mine! Rocío, that's me. Thank you so much!"],
  ],
  exercises: [
    ['Te dejaste el móvil en el tren. Dilo.', ['I left my phone on the train.']],
    ['Describe tu maleta: grande, roja y con cuatro ruedas (wheels).', ["It's a big red suitcase and it's got four wheels.", "It's a big red suitcase with four wheels."]],
    ['Di que dentro hay un libro y unas llaves.', ["There's a book and some keys inside."]],
    ['Te enseñan un abrigo que no es tuyo: el tuyo es más largo.', ["That's not mine. Mine is longer."]],
  ],
  mission: {
    title: 'Tu misión: demostrar que la mochila es tuya',
    text: 'Esta mañana te dejaste la mochila (backpack) en el autobús 12. Es azul oscuro, mediana, con un bolsillo rojo delante. Dentro hay un paraguas, un libro y unas gafas de sol. En objetos perdidos tienen muchas parecidas y no te la van a dar sin más.',
    goals: [
      'Explica qué perdiste, dónde y cuándo.',
      'Describe la mochila con al menos tres detalles.',
      'Di al menos dos cosas que hay dentro.',
      'Cuando te enseñen una que no es, di que no es tuya y por qué.',
    ],
  },
  script: elementaryScript({
    id: 'lost',
    scene:
      "You work at the lost property office of a bus station. This morning I left my backpack on the number 12 bus. The facts, for you only: mine is dark blue, medium-sized, with a red front pocket, and there's an umbrella, a book and some sunglasses inside. You have it. You also have another one that looks like it: dark blue, with a grey front pocket and a football shirt inside.",
    play: [
      'Ask how you can help. Then ask, one question at a time, only for what I haven\'t told you: where I left it, when, what it looks like and what\'s inside.',
      "Never mention the red pocket, or the umbrella, the book or the sunglasses, before I do. If my description is short, say: \"We've got a lot of blue backpacks today. Can you tell me more?\"",
      "When I've described it, bring the wrong one first: \"Here we are! Dark blue, with a grey pocket.\" Don't say that it's the wrong one: wait for me to tell you. If I only say no, ask: \"Are you sure? What's different?\" If I say it's mine, open it: \"And this football shirt is yours too?\"",
      "Then bring mine, but give it to me only when I've told you at least two things that are inside. Open it to check and be happy for me.",
    ],
    expressions,
    goals: [
      'I explained what I lost, where and when.',
      'I described the backpack with at least three details.',
      'I said at least two things that were inside.',
      "I said that the wrong one wasn't mine and why.",
    ],
  }),
  variations: [
    "Another person in the office, a man with a hat, says that my backpack is his. Tell me so when you bring it, and ask me for something that only the owner knows, until you're sure it's mine. Then send him away politely.",
    "When you open my backpack at the end, tell me what's inside: \"An umbrella and a book. That's everything!\" The sunglasses aren't there. Wait for me to notice; when I ask, look again and find them on the floor.",
    "At first you can't find anything: the backpacks from the number 12 bus aren't here yet. Ask for my name and phone number, and ask me to describe everything slowly, because you're writing it down. Then a colleague comes in with two backpacks: the wrong one first.",
  ],
};
