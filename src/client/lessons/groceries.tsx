import { beginnerScript } from './script';
import type { Lesson } from './types';

const expressions: Lesson['expressions'] = [
  ['Have you got any…?', '¿tiene…?', 'Have you got any eggs?'],
  ['How much are the…?', '¿a cuánto están…?', 'How much are the tomatoes?'],
  ['a kilo of', 'un kilo de', 'A kilo of potatoes, please.'],
  ['half a kilo of', 'medio kilo de', 'Half a kilo of cherries, please.'],
  ['a bottle of', 'una botella de', "I'd like a bottle of olive oil."],
  ['these / those', 'estos / esos', 'How much are these apples? And those?'],
  ['this one / that one', 'este / ese', 'This one, please.'],
  ['the red ones', 'los rojos', "I'll have the red ones."],
  ['How many would you like?', '¿cuántos quiere?', 'How many would you like? Six, please.'],
  ['Can I have a bag?', '¿me da una bolsa?', 'Can I have a bag, please?'],
];

/** Doing the shopping, for Spanish speakers (A1). */
export const groceries: Lesson = {
  language: 'es',
  idea: {
    title: '¿Se cuenta o no se cuenta?',
    text: (
      <>
        Lo que se cuenta va con <em lang="en">how many</em>: <em lang="en">six eggs</em>. Lo que no, con{' '}
        <em lang="en">how much</em>: <em lang="en">some oil</em>. Para no fallar, pide una cantidad:{' '}
        <em lang="en">a kilo of, a bottle of</em>.
      </>
    ),
    steps: [
      ['Pregunta si tienen:', 'Hello. Have you got any potatoes?'],
      ['Pide una cantidad:', 'A kilo of potatoes, please.'],
      ['Elige y pregunta el precio:', 'How much are these tomatoes?'],
      ['Termina:', "That's all, thanks. How much is it?"],
    ],
  },
  expressions,
  mistakes: [
    {
      wrong: 'How much cost the apples?',
      right: 'How much are the apples?',
      why: (
        <>
          Si son varias, <em lang="en">are</em>. Con una sola cosa, <em lang="en">How much is it?</em>
        </>
      ),
    },
    {
      wrong: 'A kilo potatoes.',
      right: 'A kilo of potatoes.',
      why: (
        <>
          No te comas <em lang="en">of</em>: <em lang="en">a kilo of, a bottle of, a piece of</em>.
        </>
      ),
    },
    {
      wrong: 'Half kilo of rice.',
      right: 'Half a kilo of rice.',
      why: (
        <>
          La <em lang="en">a</em> va en medio, igual que en <em lang="en">half an hour</em>.
        </>
      ),
    },
    {
      wrong: 'I want this apples.',
      right: "I'd like these apples.",
      why: (
        <>
          <em lang="en">This</em> es uno; <em lang="en">these</em>, varios.
        </>
      ),
    },
    {
      wrong: 'The tomatoes reds.',
      right: 'The red tomatoes.',
      why: 'Los adjetivos en inglés no tienen plural y van delante.',
    },
  ],
  dialogue: [
    ['Tendero', 'Good morning! What would you like?'],
    ['Inés', 'Hello. Have you got any strawberries?'],
    ['Tendero', 'Yes, these are very good.'],
    ['Inés', 'How much are they?'],
    ['Tendero', 'Three pounds a box.'],
    ['Inés', 'Two boxes, please. And half a kilo of carrots.'],
    ['Tendero', 'Here you are. Anything else?'],
    ['Inés', "No, that's all, thanks. How much is it?"],
  ],
  exercises: [
    ['Pide un kilo de naranjas.', ['A kilo of oranges, please.', 'Can I have a kilo of oranges, please?']],
    ['Pregunta si tienen pan.', ['Have you got any bread?', 'Do you have any bread?']],
    ['Señala unos plátanos que tienes delante y pregunta el precio.', ['How much are these bananas?']],
    ['Pide media docena de huevos.', ['Six eggs, please.', 'Half a dozen eggs, please.']],
  ],
  mission: {
    title: 'Tu misión: los ingredientes de la tortilla',
    text: 'Esta noche haces tortilla de patatas para unos amigos ingleses. Entras en una tienda pequeña de barrio: necesitas patatas, huevos y cebollas. Todo se pide en el mostrador.',
    goals: [
      'Pide las tres cosas.',
      'Di la cantidad de al menos dos de ellas.',
      'Cuando te den a elegir, elige.',
      'Pregunta cuánto cuesta algo, o cuánto es todo.',
    ],
  },
  script: beginnerScript({
    id: 'groceries',
    scene:
      "You run a small grocer's shop in an English town, and customers ask for things at the counter. I'm cooking tonight and I need three things: potatoes, eggs and onions. You have: potatoes, one pound fifty a kilo; eggs, two pounds for six; red onions and white onions, one pound a kilo; tomatoes, bread and olive oil.",
    play: [
      "Ask what I'd like. If I don't say how much or how many, ask me.",
      "Don't guess what I need or offer me anything I haven't asked for. After each thing, ask: \"Anything else?\"",
      'When I ask for onions, say you have red ones and white ones, and wait for me to choose.',
      "Don't tell me any price until I ask. If I try to leave without asking, say \"Here's your bag!\" and wait.",
    ],
    expressions,
    goals: [
      'I asked for all three things.',
      'I said how much or how many of at least two of them.',
      'I chose when you gave me a choice.',
      'I asked how much something cost, or how much it was in total.',
    ],
  }),
  variations: [
    'You only have eggs in boxes of twelve today, for three pounds fifty, and the potatoes are either big ones or small ones: I have to choose. You have only white onions.',
    "Give me the wrong thing once: when I ask for potatoes, say \"Here you are, a kilo of tomatoes!\" and wait for me to notice. If I tell you, say sorry and change it.",
    "There aren't any onions left. Say so, and offer me garlic or a green pepper instead; I have to choose one or say no thanks. You're closing in five minutes, so be friendly but a little quick.",
  ],
};
