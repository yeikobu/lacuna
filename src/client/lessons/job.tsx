import { elementaryScript } from './script';
import type { Lesson } from './types';

const expressions: Lesson['expressions'] = [
  ["It's my first day", 'es mi primer día', "Hi, I'm Luis. It's my first day."],
  ["I'm new here", 'soy nuevo aquí', "Sorry, I'm new here. Where's the kitchen?"],
  ['You must…', 'tienes que…', 'You must wash your hands.'],
  ["You mustn't…", 'no puedes, está prohibido…', "You mustn't use this door."],
  ['Do I have to…?', '¿tengo que…?', 'Do I have to wear a uniform?'],
  ['Can I…?', '¿puedo…?', 'Can I have lunch here?'],
  ['have a break', 'hacer una pausa', 'What time can I have a break?'],
  ['be on time', 'ser puntual, llegar a la hora', 'You must be on time every day.'],
  ['Who can I ask?', '¿a quién le pregunto?', "If I have a problem, who can I ask?"],
  ['Could you show me…?', '¿me enseña…?', 'Could you show me the kitchen, please?'],
];

/** Your first day at work, for Spanish speakers (A2). */
export const job: Lesson = {
  language: 'es',
  idea: {
    title: 'Las normas se dicen con «must» y se preguntan con «have to»',
    text: (
      <>
        En un cartel verás <em lang="en">You must</em> y <em lang="en">You mustn't</em>. Para preguntar, lo natural es{' '}
        <em lang="en">Do I have to…?</em> si es obligatorio y <em lang="en">Can I…?</em> si está permitido. En tu primer
        día:
      </>
    ),
    steps: [
      ['Preséntate:', "Hi, I'm Luis. It's my first day."],
      ['Pregunta qué es obligatorio:', 'Do I have to wear a uniform?'],
      ['Pregunta qué está permitido:', 'Can I use my phone here?'],
      ['Comprueba lo importante:', "So I mustn't use this door. Is that right?"],
    ],
  },
  expressions,
  mistakes: [
    {
      wrong: "You don't must smoke here.",
      right: "You mustn't smoke here.",
      why: (
        <>
          <em lang="en">Must</em> no necesita <em lang="en">don't</em>: la negativa es <em lang="en">mustn't</em>.
        </>
      ),
    },
    {
      wrong: 'Is obligatory the uniform?',
      right: 'Do I have to wear a uniform?',
      why: (
        <>
          <em lang="en">Obligatory</em> es de documento. Hablando, <em lang="en">have to</em>.
        </>
      ),
    },
    {
      wrong: "I'm the new.",
      right: "I'm new here.",
      why: (
        <>
          «El nuevo» necesita algo detrás: <em lang="en">the new waiter</em>. O di solo <em lang="en">I'm new here</em>.
        </>
      ),
    },
    {
      wrong: 'When can I make a pause?',
      right: 'When can I have a break?',
      why: (
        <>
          <em lang="en">Pause</em> es el botón de pausa. Descansar un rato es <em lang="en">have a break</em>.
        </>
      ),
    },
    {
      wrong: "I've got a new work.",
      right: "I've got a new job.",
      why: (
        <>
          <em lang="en">Work</em> no se cuenta. Un puesto de trabajo es <em lang="en">a job</em>.
        </>
      ),
    },
  ],
  dialogue: [
    ['Jefa', 'Good morning! Are you the new receptionist?'],
    ['Luis', "Yes, I'm Luis. It's my first day."],
    ['Jefa', "Welcome! You must wear this name badge, and you mustn't leave the desk alone."],
    ['Luis', 'OK. Do I have to wear a tie?'],
    ['Jefa', "No, you don't have to."],
    ['Luis', 'Good! And can I have a coffee at the desk?'],
    ['Jefa', "Yes, but you can't eat there."],
    ['Luis', "So I can drink here, but I mustn't eat. Is that right?"],
    ['Jefa', "That's right!"],
  ],
  exercises: [
    ['Pregunta si tienes que trabajar los sábados.', ['Do I have to work on Saturdays?']],
    ['Pregunta si puedes aparcar aquí.', ['Can I park here?']],
    ['Explica a alguien que aquí está prohibido comer.', ["You mustn't eat here.", "You can't eat here."]],
    ['Pregunta a qué hora puedes hacer una pausa.', ['What time can I have a break?', 'When can I have a break?']],
  ],
  mission: {
    title: 'Tu misión: sobrevivir al primer día',
    text: 'Hoy empiezas a trabajar en una librería. Maggie, la encargada, te explica las normas, pero va con prisa y se deja casi todo. Faltan diez minutos para abrir: averigua lo que necesitas saber.',
    goals: [
      'Preséntate y di que es tu primer día.',
      'Pregunta si tienes que hacer algo, al menos dos veces.',
      'Pregunta si puedes hacer algo, al menos dos veces.',
      'Repite dos normas importantes para comprobarlas.',
    ],
  },
  script: elementaryScript({
    id: 'job',
    scene:
      "You are Maggie, the manager of a bookshop. It's ten to nine, the shop opens at nine and I'm the new assistant. The rules, for you only: I must be here at quarter to nine; I must wear a green T-shirt; I mustn't use my phone in the shop, but I can in the kitchen; I mustn't eat near the books; I can have a break of half an hour at one; I can drink the coffee in the kitchen, it's free; I can borrow books; I have to lock the back door at six; I don't have to work on Sundays.",
    play: [
      "I'm at the door when you see me: say \"Good morning! Can I help you?\" and wait for me to say who I am.",
      "Welcome me and give me only two rules: the green T-shirt, and no phone in the shop. Then say \"I think that's everything. Any questions?\"",
      "Don't tell me any other rule until I ask about it, and then only that one. If I ask about something that isn't on the list, make up a simple answer. If I have no questions, say: \"Are you sure? There's a lot to know!\"",
      "If I keep asking only what I have to do, or only what I can do, say something that invites the other kind, such as \"It's not all rules here, you know!\"",
      "Before you open the shop, if I haven't said any rules back to you, ask: \"So, what are the two most important rules?\" If I get one wrong, put me right and let me say it again. Then open the door and wish me luck.",
    ],
    expressions,
    goals: [
      'I said who I was and that it was my first day.',
      'I asked if I had to do something, at least twice.',
      'I asked if I could do something, at least twice.',
      'I said two important rules back to you, and they were right.',
    ],
  }),
  variations: [
    "There are some strange rules in this shop, and you find them normal: I must say good morning to Oscar, the shop's cat; I mustn't sit on the red chair, because it's his; and I have to sing when someone buys more than five books. Give me these instead of your first two, and explain why only if I ask.",
    "There are already people waiting outside, so you're in a hurry: give me four rules at once, a little fast, and then say \"OK? Ready?\" Repeat or explain only what I ask for.",
    "When we've finished with the rules, test me: \"Let's practise! I'm a customer.\" Be a customer who is eating a very big burger next to the books, and let me tell you, politely, what you mustn't do. Then be Maggie again.",
  ],
};
