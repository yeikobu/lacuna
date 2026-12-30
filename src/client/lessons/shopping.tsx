import { elementaryScript } from './script';
import type { Lesson } from './types';

const expressions: Lesson['expressions'] = [
  ["I'm just looking", 'solo estoy mirando', "I'm just looking, thanks."],
  ['try on', 'probarse', 'Can I try these jeans on?'],
  ['What size…?', '¿qué talla…?', 'What size is this shirt?'],
  ["It doesn't fit", 'no me queda bien', "It doesn't fit. I can't close it."],
  ['too big / not big enough', 'demasiado grande / no lo bastante grande', "These are too big, and those aren't big enough."],
  ['a bigger one / a smaller one', 'uno más grande / más pequeño', 'Have you got a smaller one?'],
  ['in another colour', 'en otro color', 'Have you got it in another colour?'],
  ['cheaper than…', 'más barato que…', 'This one is cheaper than the black one.'],
  ["I'll take it", 'me lo llevo', "It's perfect. I'll take it."],
  ['take it back', 'devolverlo', "If it doesn't fit, you can take it back with the receipt."],
];

/** Buying clothes, for Spanish speakers (A2). */
export const shopping: Lesson = {
  language: 'es',
  idea: {
    title: 'Dos formas de decir «más»',
    text: (
      <>
        Las palabras cortas añaden <em lang="en">‑er</em>: <em lang="en">cheaper, smaller</em>. Las largas llevan{' '}
        <em lang="en">more</em> delante: <em lang="en">more expensive</em>. Nunca las dos cosas a la vez, y el «que» de
        comparar es <em lang="en">than</em>. En la tienda:
      </>
    ),
    steps: [
      ['Pide probártelo:', 'Can I try this on, please?'],
      ['Di qué falla y pide otra talla:', "It's too small. Have you got a bigger one?"],
      ['Compara:', "This one is nicer, but it's more expensive than the blue one."],
      ['Decide:', "I'll take the blue one, please."],
    ],
  },
  expressions,
  mistakes: [
    {
      wrong: 'This one is more cheap that the other.',
      right: 'This one is cheaper than the other.',
      why: (
        <>
          <em lang="en">Cheap</em> es corta: <em lang="en">cheaper</em>. Y al comparar, «que» es{' '}
          <em lang="en">than</em>.
        </>
      ),
    },
    {
      wrong: 'Can I prove this jacket?',
      right: 'Can I try this jacket on?',
      why: (
        <>
          <em lang="en">Prove</em> es demostrar. La ropa se <em lang="en">try on</em>.
        </>
      ),
    },
    {
      wrong: "It isn't enough big.",
      right: "It isn't big enough.",
      why: (
        <>
          <em lang="en">Enough</em> va detrás del adjetivo.
        </>
      ),
    },
    {
      wrong: 'This trousers is too long.',
      right: 'These trousers are too long.',
      why: (
        <>
          <em lang="en">Trousers</em> y <em lang="en">jeans</em> van siempre en plural.
        </>
      ),
    },
    {
      wrong: 'Have you got a more small?',
      right: 'Have you got a smaller one?',
      why: (
        <>
          El adjetivo no va solo: necesita <em lang="en">one</em>, o <em lang="en">ones</em> si son varios.
        </>
      ),
    },
  ],
  dialogue: [
    ['Dependienta', 'Hi there! Do you need any help?'],
    ['Pablo', "I'm just looking, thanks… Oh, can I try these trainers on?"],
    ['Dependienta', 'Of course. What size are you?'],
    ['Pablo', "Forty-two, I think… Hmm, they're too small. Have you got a bigger pair?"],
    ['Dependienta', 'Only in white. Here you are.'],
    ['Pablo', 'These are more comfortable than the black ones. How much are they?'],
    ['Dependienta', "They're fifty pounds. The black ones are cheaper, but they don't fit!"],
    ['Pablo', "You're right. I'll take the white ones."],
  ],
  exercises: [
    ['Pide probarte unos zapatos.', ['Can I try these shoes on, please?', 'Can I try on these shoes, please?']],
    ['El jersey te queda grande. Dilo y pide otro.', ["It's too big. Have you got a smaller one?"]],
    ['Compara el precio: la camisa azul, 20 libras; la verde, 35.', ['The blue shirt is cheaper than the green one.', 'The green shirt is more expensive than the blue one.']],
    ['Pregunta si lo puedes devolver.', ['Can I take it back?', 'Can I bring it back?']],
  ],
  mission: {
    title: 'Tu misión: una chaqueta para el viernes',
    text: 'El viernes tienes una cena y no tienes nada que ponerte. Entras en una tienda pequeña a por una chaqueta, con 60 libras en el bolsillo. La primera que te pruebes no te va a quedar bien.',
    goals: [
      'Pide probarte una chaqueta.',
      'Di qué le pasa y pide otra talla.',
      'Compara las dos chaquetas: cuál es más barata, más bonita, más cómoda…',
      'Decide si te llevas alguna y di por qué.',
    ],
  },
  script: elementaryScript({
    id: 'shopping',
    scene:
      "You work in a small clothes shop in an English town. I need a jacket for a dinner on Friday, and I've got sixty pounds. You have two: a black wool one, seventy-five pounds, and a dark blue cotton one, forty-five pounds, a bit lighter and more comfortable. You have both in several sizes.",
    play: [
      "Ask if I need any help. When I say I want a jacket, show me the black one first and wait: I have to ask to try it on.",
      "The first one I try on is too small. Don't say so: tell me what we can see (\"Hmm, you can't close it, and your arms look very long!\") and ask what I think.",
      'Bring another size only when I ask for it. That one fits. Then show me the blue jacket too, and ask what I think of the two.',
      "Don't compare them for me. If I only say which one I like, ask me why. Tell me a price only when I ask, or when I decide without asking.",
      'When I decide, ask what made me choose it, if I haven\'t said so.',
    ],
    expressions,
    goals: [
      'I asked to try a jacket on.',
      'I said what was wrong with it and asked for another size.',
      'I compared the two jackets.',
      'I decided whether to buy one and said why.',
    ],
  }),
  variations: [
    "The first jacket is too big, not too small: \"Oh! I can't see your hands!\" The right size isn't left in black, only in brown or dark green, so I have to choose a colour too.",
    'You love the black jacket and really want me to buy it: tell me twice, in a friendly way, that it looks better on me, so that I have to compare and give you a reason if I prefer the other.',
    "When I decide, tell me there's a problem with that jacket: the label is wrong and it costs ten pounds more than you said, or, if I haven't asked the price, a button is missing. Let me decide again.",
  ],
};
