import { beginnerScript } from './script';
import type { Lesson } from './types';

const expressions: Lesson['expressions'] = [
  ['Excuse me', 'perdone, disculpe', 'Excuse me, can you help me?'],
  ['Is there a … near here?', '¿hay un… cerca?', 'Is there a bank near here?'],
  ["Where's the…?", '¿dónde está el…?', "Where's the station, please?"],
  ['How do I get to…?', '¿cómo llego a…?', 'How do I get to the museum?'],
  ['go straight on', 'seguir recto', 'Go straight on for five minutes.'],
  ['turn left / right', 'girar a la izquierda / derecha', 'Turn left at the bank.'],
  ['next to', 'al lado de', "It's next to the library."],
  ['opposite', 'enfrente de', 'The café is opposite the park.'],
  ['on the corner', 'en la esquina', "There's a shop on the corner."],
  ['Is it far?', '¿está lejos?', 'Is it far? Can I walk?'],
];

/** Asking the way, for Spanish speakers (A1). */
export const directions: Lesson = {
  language: 'es',
  idea: {
    title: 'Pregunta, escucha y repite',
    text: (
      <>
        Preguntar es fácil; lo difícil es quedarse con la respuesta. El truco es repetirla en voz alta: si te equivocas,
        te corrigen. Fíjate sobre todo en <em lang="en">left</em> y <em lang="en">right</em>.
      </>
    ),
    steps: [
      ['Llama la atención:', 'Excuse me. How do I get to the station?'],
      ['Escucha la indicación:', "Go straight on and turn left. It's next to the bank."],
      ['Repítela:', 'Straight on, then left. Is that right?'],
      ['Da las gracias:', 'Great, thank you very much!'],
    ],
  },
  expressions,
  mistakes: [
    {
      wrong: 'Have a bank near here?',
      right: 'Is there a bank near here?',
      why: (
        <>
          «Hay» es <em lang="en">there is</em> o <em lang="en">there are</em>, y en pregunta se da la vuelta.
        </>
      ),
    },
    {
      wrong: 'How do I go at the station?',
      right: 'How do I get to the station?',
      why: (
        <>
          «Llegar a» un sitio es <em lang="en">get to</em>.
        </>
      ),
    },
    {
      wrong: "It's in the left.",
      right: "It's on the left.",
      why: (
        <>
          Izquierda y derecha van con <em lang="en">on</em>.
        </>
      ),
    },
    {
      wrong: 'There is two cafés.',
      right: 'There are two cafés.',
      why: (
        <>
          «Hay» cambia en plural: <em lang="en">there is</em> uno, <em lang="en">there are</em> dos.
        </>
      ),
    },
    {
      wrong: "It's in front of the park.",
      right: "It's opposite the park.",
      why: (
        <>
          Al otro lado de la calle es <em lang="en">opposite</em>. <em lang="en">In front of</em> es «delante de».
        </>
      ),
    },
  ],
  dialogue: [
    ['Nora', 'Excuse me. Is there a supermarket near here?'],
    ['Señor', "Yes, there is. Go straight on and turn right at the bank."],
    ['Nora', 'Straight on, then right at the bank?'],
    ['Señor', "That's right. It's on the left, opposite the cinema."],
    ['Nora', 'Is it far?'],
    ['Señor', "No, it's five minutes on foot."],
    ['Nora', 'Thank you very much!'],
  ],
  exercises: [
    ['Pregunta si hay una farmacia cerca.', ['Excuse me, is there a pharmacy near here?', 'Is there a chemist near here?']],
    ['Pregunta cómo se llega al museo.', ['How do I get to the museum?']],
    ['Di que el hotel está enfrente de la estación.', ['The hotel is opposite the station.']],
    ['Te dicen: «Turn left and go straight on». Repítelo para comprobarlo.', ['Left, then straight on. Is that right?', 'So, turn left and go straight on?']],
  ],
  mission: {
    title: 'Tu misión: llegar al museo',
    text: 'Estás en una ciudad que no conoces y te has quedado sin batería. Pregúntale a alguien por la calle cómo se llega al museo y si hay una farmacia cerca.',
    goals: [
      'Pregunta con educación cómo se llega al museo.',
      'Repite las indicaciones y que sean correctas.',
      'Pregunta si está lejos o cuánto se tarda.',
      'Pregunta si hay una farmacia cerca.',
    ],
  },
  script: beginnerScript({
    id: 'directions',
    scene:
      "You live in a small English town and you're walking down the street. I'm a visitor with no phone, and I stop you. The museum: go straight on, turn left at the bank, and it's next to the library, ten minutes on foot. The pharmacy: turn right here, it's on the corner, opposite the park.",
    play: [
      'Start with just "Hello!", as someone who has been stopped in the street, and wait for me to ask.',
      "Give the directions to a place only when I ask for it, in two short sentences. Then wait: don't ask me to repeat them, but if I just say thank you, ask: \"Are you sure?\"",
      'If I repeat them wrong, say so kindly and give them again.',
      'If you had to give me the question about the museum, find a reason for me to ask it again on my own before we finish, such as: "Sorry, I forgot: what are you looking for?"',
      "Don't tell me how far it is, or mention the pharmacy, unless I ask. If I say goodbye before asking for the pharmacy, ask once: \"Do you need anything else?\"",
    ],
    expressions,
    goals: [
      'I asked politely how to get to the museum.',
      'I repeated the directions and they were right.',
      'I asked if it was far or how long it takes.',
      'I asked if there was a pharmacy near here.',
    ],
  }),
  variations: [
    "The street by the bank is closed, so the way to the museum is different: turn right at the traffic lights, go past the church, and it's on the left, opposite the theatre, fifteen minutes on foot. The pharmacy is next to the church.",
    "You're not completely sure of the way. Give the directions once with a mistake (\"turn right at the bank\"), stop, and correct yourself (\"no, sorry, left!\"), so that I have to listen carefully and check.",
    "You're in a hurry because your bus is coming: say so at the start, and give the directions a bit faster and in one go. If I ask you to repeat or to slow down, do it kindly.",
  ],
};
