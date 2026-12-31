import { elementaryScript } from './script';
import type { Lesson } from './types';

const expressions: Lesson['expressions'] = [
  ["I'll have…", 'para mí…, voy a tomar…', "I'll have the fish, please."],
  ["What's in…?", '¿qué lleva…?', "What's in the salad?"],
  ['Is there any… / Are there any…?', '¿lleva…?', 'Is there any milk in it? Are there any nuts?'],
  ["I'm allergic to…", 'tengo alergia a…', "I'm allergic to eggs."],
  ['a starter / a main course', 'un entrante / un plato principal', "I don't want a starter, just a main course."],
  ['What do you recommend?', '¿qué me recomienda?', 'Everything looks good. What do you recommend?'],
  ['It comes with…', 'viene con…', 'The steak comes with chips.'],
  ["I didn't order this", 'yo no he pedido esto', "Excuse me, I didn't order this."],
  ['the bill', 'la cuenta', 'Can we have the bill, please?'],
  ["There's a mistake", 'hay un error', "I think there's a mistake in the bill."],
];

/** Having dinner at a restaurant, for Spanish speakers (A2). */
export const restaurant: Lesson = {
  language: 'es',
  idea: {
    title: 'Lo que decides en el momento va con «I\'ll»',
    text: (
      <>
        Miras la carta, eliges y dices <em lang="en">I'll have the soup</em>. Con <em lang="en">I have the soup</em>{' '}
        parece que ya la tienes delante. Y para saber qué lleva un plato, pregunta{' '}
        <em lang="en">What's in it?</em> En la mesa:
      </>
    ),
    steps: [
      ['Avisa de lo que no puedes comer:', "I'm allergic to fish."],
      ['Pregunta qué lleva:', "What's in the soup? Is there any fish in it?"],
      ['Pide:', "I'll have the chicken and some water, please."],
      ['Si algo no cuadra, dilo:', "I think there's a mistake in the bill. I didn't have any wine."],
    ],
  },
  expressions,
  mistakes: [
    {
      wrong: 'Does the soup take milk?',
      right: 'Is there any milk in the soup?',
      why: (
        <>
          Los ingredientes no se «llevan»: están dentro, <em lang="en">in it</em>.
        </>
      ),
    },
    {
      wrong: 'I have allergy to nuts.',
      right: "I'm allergic to nuts.",
      why: (
        <>
          Se dice con <em lang="en">be</em>, como «soy alérgico».
        </>
      ),
    },
    {
      wrong: 'The account, please.',
      right: 'Can I have the bill, please?',
      why: (
        <>
          <em lang="en">Account</em> es la cuenta del banco o la de una web.
        </>
      ),
    },
    {
      wrong: "Excuse me, you're confused.",
      right: "Excuse me, I think there's a mistake.",
      why: (
        <>
          <em lang="en">You're confused</em> suena a «no te enteras». Habla del error y no de la persona.
        </>
      ),
    },
    {
      wrong: 'Is there any nuts in the cake?',
      right: 'Are there any nuts in the cake?',
      why: (
        <>
          <em lang="en">Nuts</em> es plural, así que <em lang="en">are there</em>. Lo que no se cuenta, como{' '}
          <em lang="en">milk</em>, va con <em lang="en">is there</em>.
        </>
      ),
    },
  ],
  dialogue: [
    ['Camarera', 'Good evening. Are you ready to order?'],
    ['Carlos', "Nearly. What's in the vegetable pie?"],
    ['Camarera', 'Potatoes, carrots and onions, in a cream sauce.'],
    ['Carlos', "Oh, I'm allergic to milk. Is there any milk in the fish soup?"],
    ['Camarera', "No, there isn't. And it comes with bread."],
    ['Carlos', "Great. I'll have the fish soup and some water, please."],
    ['Camarera', 'Here you are… And here is your bill. Twenty-two pounds.'],
    ['Carlos', "Sorry, I think there's a mistake. I didn't order any coffee."],
    ['Camarera', "You're right! I'm so sorry."],
  ],
  exercises: [
    ['Pide la hamburguesa y un zumo de naranja.', ["I'll have the burger and an orange juice, please."]],
    ['Di que tienes alergia a los huevos.', ["I'm allergic to eggs."]],
    ['Pregunta si la salsa lleva queso.', ['Is there any cheese in the sauce?']],
    ['Te traen una sopa que no es tuya. Dilo con educación.', ["Excuse me, I didn't order this.", "Sorry, I didn't order any soup."]],
  ],
  mission: {
    title: 'Tu misión: cenar sin sustos',
    text: 'Cenas en un restaurante pequeño de Bristol. Tienes alergia a los frutos secos (nuts) y la carta no dice qué lleva cada plato, así que tendrás que preguntar. Cuando llegue la cuenta, escúchala bien.',
    goals: [
      'Di que tienes alergia a los frutos secos.',
      'Pregunta qué lleva al menos un plato.',
      'Pide un plato que puedas comer y algo de beber.',
      'Di que hay un error en la cuenta y explica cuál es.',
    ],
  },
  script: elementaryScript({
    id: 'restaurant',
    scene:
      "You are a waiter in a small restaurant in Bristol. I'm having dinner on my own and, in this scene, I'm allergic to nuts. Tonight there is chicken in a green sauce, fish with potatoes, and vegetable pasta; for dessert, chocolate cake or ice cream. The facts, for you only: there are nuts in the green sauce and in the cake, and in nothing else. Main courses are fourteen pounds, desserts six and drinks three.",
    play: [
      "Welcome me, tell me the three main courses by name and ask what I'd like. Don't say what's in them.",
      "If I tell you about my allergy, thank me and ask which dish I'm thinking of: don't tell me which ones have nuts until I ask about a dish. Then tell me the truth.",
      "If I order without mentioning my allergy, ask: \"Is there anything you can't eat?\" Never bring me anything with nuts: if I order it anyway, tell me.",
      "If I forget the drink, ask. Then bring the food, ask if everything is all right, and offer me dessert.",
      "When I ask for the bill, or when I've finished, read it to me: what I had, plus a glass of wine for five pounds that I didn't have, and the total. Don't say that anything is wrong. If I just pay or say OK, repeat: \"So, that's with the glass of wine. All right?\"",
      "When I explain the mistake, say sorry and give me the right total.",
    ],
    expressions,
    goals: [
      "I said I was allergic to nuts.",
      'I asked what was in at least one dish.',
      'I ordered a main course I could eat and something to drink.',
      'I said there was a mistake in the bill and explained what it was.',
    ],
  }),
  variations: [
    'Bring me the wrong dish first: say "Here you are, the chicken in green sauce!", or the pasta if I ordered the chicken without sauce, and wait for me to tell you. Say sorry and change it.',
    "There's no fish left: tell me when I ask about it or order it. And today the pasta comes with a nut sauce too. The kitchen can make the pasta or the chicken without the sauce, but tell me only if I ask.",
    "It's your first week. The first time I ask what's in a dish, say \"I'm not sure. I'll ask the kitchen. What can't you eat?\" and come back with the answer. The mistake in the bill is different: you charge me for the main course twice, and there's no wine.",
  ],
};
