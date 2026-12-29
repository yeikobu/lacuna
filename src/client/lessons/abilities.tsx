import { beginnerScript } from './script';
import type { Lesson } from './types';

const expressions: Lesson['expressions'] = [
  ['I can…', 'sé… / puedo…', 'I can drive.'],
  ["I can't…", 'no sé… / no puedo…', "I can't swim."],
  ['Can you…?', '¿sabes…? / ¿puedes…?', 'Can you cook?'],
  ['very well', 'muy bien', 'She can sing very well.'],
  ['quite well', 'bastante bien', 'I can cook quite well.'],
  ['a little', 'un poco', 'I can speak French, but only a little.'],
  ["I'm good at…", 'se me da bien…', "I'm good at maths."],
  ['play the guitar', 'tocar la guitarra', 'Can you play the guitar?'],
  ['help with', 'ayudar con', 'I can help with the food.'],
  ["I'd like to learn", 'me gustaría aprender', "I can't dance, but I'd like to learn."],
];

/** Saying what you can do, for Spanish speakers (A1). */
export const abilities: Lesson = {
  language: 'es',
  idea: {
    title: '«Saber hacer» es «can»',
    text: (
      <>
        «Sé nadar» no lleva <em lang="en">know</em>: es <em lang="en">I can swim</em>. Y <em lang="en">can</em> es de lo más
        cómodo, porque no cambia nunca: <em lang="en">I can, she can, they can</em>. Para hablar de lo que sabes:
      </>
    ),
    steps: [
      ['Di lo que sabes hacer:', 'I can cook and I can drive.'],
      ['Di cómo de bien:', 'I can speak English a little.'],
      ['Di lo que no:', "I can't sing, sorry!"],
      ['Ofrécete:', 'I can help with the food.'],
    ],
  },
  expressions,
  mistakes: [
    {
      wrong: 'I know swim.',
      right: 'I can swim.',
      why: (
        <>
          <em lang="en">Know</em> es para datos y personas. Para habilidades, <em lang="en">can</em>.
        </>
      ),
    },
    {
      wrong: 'I can to drive.',
      right: 'I can drive.',
      why: (
        <>
          Después de <em lang="en">can</em>, el verbo va sin <em lang="en">to</em>.
        </>
      ),
    },
    {
      wrong: "I don't can cook.",
      right: "I can't cook.",
      why: (
        <>
          <em lang="en">Can</em> se niega solo: <em lang="en">can't</em>.
        </>
      ),
    },
    {
      wrong: 'She cans play the piano.',
      right: 'She can play the piano.',
      why: (
        <>
          <em lang="en">Can</em> no lleva <em lang="en">‑s</em>. Y los instrumentos llevan <em lang="en">the</em>.
        </>
      ),
    },
    {
      wrong: 'I speak very well English.',
      right: 'I speak English very well.',
      why: (
        <>
          <em lang="en">Very well</em> va al final.
        </>
      ),
    },
  ],
  dialogue: [
    ['Noah', "We need people for the school party. Can you help?"],
    ['Pilar', 'Yes, of course! What do you need?'],
    ['Noah', 'Can you play an instrument?'],
    ['Pilar', "No, I can't, sorry. But I can cook quite well."],
    ['Noah', 'Great! Can you make a cake for twenty people?'],
    ['Pilar', 'Yes, I can. What time is the party?'],
    ['Noah', "It's at five on Saturday."],
  ],
  exercises: [
    ['Di que sabes conducir, pero no sabes montar en moto.', ["I can drive, but I can't ride a motorbike."]],
    ['Di que hablas un poco de italiano.', ['I can speak Italian a little.', 'I speak a little Italian.']],
    ['Pregúntale a alguien si sabe cocinar.', ['Can you cook?']],
    ['Ofrécete a ayudar con la música.', ['I can help with the music.']],
  ],
  mission: {
    title: 'Tu misión: ayudar en el festival',
    text: 'En tu barrio organizan un festival y buscan voluntarios. Hablas con Priya, que reparte las tareas: cocina, música, niños, fotos y aparcamiento. Consigue una que se te dé bien.',
    goals: [
      'Di dos cosas que sabes hacer.',
      'Di una que no sabes hacer.',
      'Di cómo de bien haces algo: muy bien, bastante bien o un poco.',
      'Hazle a Priya al menos dos preguntas sobre la tarea o el festival.',
    ],
  },
  script: beginnerScript({
    id: 'abilities',
    scene:
      "You are Priya. You're organising a small neighbourhood festival and you need volunteers. The jobs are: cooking, music, looking after children, taking photos and helping with the cars. The festival is on Saturday from two to eight, in the park, and volunteers get a free lunch. I want to help, and we have to find the right job for me.",
    play: [
      'Thank me for coming and ask what I can do. Then ask about two or three things for the jobs: "Can you…?"',
      "Offer me one job that I said I can't do, as if you hadn't thought about it, so that I have to say no and suggest something else. Then give me a job that suits me.",
      "Don't tell me when or where the festival is, or about the lunch, unless I ask. If I haven't asked you anything by the time I have a job, say: \"Do you have any questions?\"",
    ],
    expressions,
    goals: [
      'I said two things I can do.',
      "I said one thing I can't do.",
      'I said how well I do something: very well, quite well or a little.',
      'I asked you at least two questions about the job or the festival.',
    ],
  }),
  variations: [
    "It isn't a festival: you run an animal shelter and need help on Sundays from nine to one. The jobs are: walking the dogs, cleaning, answering the phone, driving the van and writing for the website. You are still Priya.",
    "It isn't a festival: it's a one-week summer camp for children in July, by the sea. The jobs are: teaching a sport, cooking, playing music, telling stories and helping them swim. You are still Priya.",
    'The job that suits me best has just been taken by another person. Tell me, say sorry, and ask what else I can do, so that I have to offer one more thing.',
  ],
};
