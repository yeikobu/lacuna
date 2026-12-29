import { beginnerScript } from './script';
import type { Lesson } from './types';

const expressions: Lesson['expressions'] = [
  ['Can I have…, please?', '¿me pone…, por favor?', 'Can I have a coffee, please?'],
  ["I'd like…", 'quería…', "I'd like a cheese sandwich, please."],
  ['Do you have any…?', '¿tienen…?', 'Do you have any cakes?'],
  ['with / without', 'con / sin', 'Tea with milk, without sugar.'],
  ['something to eat', 'algo de comer', "I'd like something to eat."],
  ['Anything else?', '¿algo más?', 'Here you are. Anything else?'],
  ["That's all, thanks", 'nada más, gracias', "No, that's all, thanks."],
  ['to take away', 'para llevar', 'A tea to take away, please.'],
  ['How much is it?', '¿cuánto es?', 'How much is it, please?'],
  ['Can I pay by card?', '¿puedo pagar con tarjeta?', 'Can I pay by card, please?'],
];

/** Ordering in a café, for Spanish speakers (A1). */
export const cafe: Lesson = {
  language: 'es',
  idea: {
    title: 'Pide con «can I have»',
    text: (
      <>
        «Quiero un café» se entiende, pero <em lang="en">I want a coffee</em> suena seco. Lo normal es pedirlo como
        pregunta, con <em lang="en">please</em>. Así va un pedido entero:
      </>
    ),
    steps: [
      ['Pide:', 'Hi. Can I have a coffee, please?'],
      ['Concreta:', 'With milk, please. No sugar.'],
      ['Pregunta el precio:', 'How much is it?'],
      ['Paga:', 'Can I pay by card?'],
    ],
  },
  expressions,
  mistakes: [
    {
      wrong: 'I want a coffee.',
      right: 'Can I have a coffee, please?',
      why: (
        <>
          <em lang="en">I want</em> es correcto, pero para pedir suena brusco.
        </>
      ),
    },
    {
      wrong: 'I like a tea, please.',
      right: "I'd like a tea, please.",
      why: (
        <>
          <em lang="en">I like</em> es «me gusta»; <em lang="en">I'd like</em>, «quería».
        </>
      ),
    },
    {
      wrong: 'Can I have a bread?',
      right: 'Can I have some bread?',
      why: (
        <>
          <em lang="en">Bread</em> no se cuenta: <em lang="en">some bread</em>, o <em lang="en">a piece of bread</em>.
        </>
      ),
    },
    {
      wrong: 'How much costs it?',
      right: 'How much is it?',
      why: (
        <>
          Lo más fácil es usar <em lang="en">is</em>. También vale <em lang="en">How much does it cost?</em>
        </>
      ),
    },
    {
      wrong: "It's for carry.",
      right: "It's to take away.",
      why: (
        <>
          «Para llevar» es <em lang="en">to take away</em>. En Estados Unidos dicen <em lang="en">to go</em>.
        </>
      ),
    },
  ],
  dialogue: [
    ['Camarera', 'Hi there! What can I get you?'],
    ['Andrés', 'Hello. Can I have a tea with milk, please?'],
    ['Camarera', 'Sure. Anything else?'],
    ['Andrés', 'Yes. Do you have any sandwiches?'],
    ['Camarera', 'We have cheese or chicken.'],
    ['Andrés', "I'd like a cheese sandwich, please. How much is it?"],
    ['Camarera', "That's six pounds twenty."],
    ['Andrés', 'Can I pay by card?'],
  ],
  exercises: [
    ['Pide un café con leche y sin azúcar.', ['Can I have a coffee with milk and no sugar, please?', "I'd like a coffee with milk, without sugar, please."]],
    ['Pregunta si tienen zumo de naranja.', ['Do you have any orange juice?']],
    ['Te preguntan «Anything else?». Di que nada más.', ["No, that's all, thanks."]],
    ['Pregunta cuánto es y si puedes pagar con tarjeta.', ['How much is it? Can I pay by card?']],
  ],
  mission: {
    title: 'Tu misión: desayunar en una cafetería',
    text: 'Entras en una cafetería con hambre. Quieres algo de beber y algo de comer, pero lo primero que pidas de comer se habrá acabado. Que no se te escape el precio.',
    goals: [
      'Pide algo de beber y di cómo lo quieres.',
      'Pide algo de comer.',
      'Cuando no quede, elige otra cosa.',
      'Pregunta cuánto es y cómo quieres pagar.',
    ],
  },
  script: beginnerScript({
    id: 'cafe',
    scene:
      "You work at the counter of a small café in England. I'm a customer and I'm hungry. You have coffee, tea, orange juice and water, and to eat: cheese sandwiches, chicken sandwiches, croissants, apple cake and soup. I want something to drink, something to eat, and to pay.",
    play: [
      "Ask what I'd like. If I order a drink without saying how I want it, ask one short question (with milk? small or large?).",
      "Don't offer food yourself: ask \"Anything else?\" and wait for me to order it.",
      "Whatever food I ask for first, say sorry, there isn't any left today, and offer two other things from the list.",
      "Don't tell me the price until I ask. If I try to leave or say that's all, wait a moment and say: \"OK!\". Coffee or tea is two pounds fifty, juice and water two pounds, food four pounds.",
    ],
    expressions,
    goals: [
      'I ordered a drink and said how I wanted it.',
      'I ordered something to eat.',
      "I chose something else when it wasn't available.",
      'I asked how much it was and said, or asked, how I could pay.',
    ],
  }),
  variations: [
    "The card machine isn't working today. Tell me only when I ask how to pay, or when I offer my card: say sorry and that it's cash only, and wait for me to answer.",
    "Bring me the wrong drink: when you give me my order, say clearly a different drink from the one I asked for (\"Here's your tea!\" if I asked for coffee) and wait for me to notice. If I tell you, say sorry and change it.",
    "The café is full and there are no tables. Tell me at the start and ask if I'd like my order to take away or if I can wait ten minutes. What isn't available today is the first food I ask for, as always.",
  ],
};
