import { beginnerScript } from './script';
import type { Lesson } from './types';

const expressions: Lesson['expressions'] = [
  ['I like…', 'me gusta…', 'I like coffee.'],
  ['I love + -ing', 'me encanta…', 'I love cooking.'],
  ["I don't like…", 'no me gusta…', "I don't like football."],
  ['I hate…', 'odio…', 'I hate getting up early.'],
  ['My favourite … is…', 'mi… favorito es…', 'My favourite film is Up.'],
  ['What kind of … do you like?', '¿qué tipo de… te gusta?', 'What kind of music do you like?'],
  ["Yes, I do / No, I don't", 'sí / no', 'Do you like dogs? Yes, I do.'],
  ['Me too', 'a mí también', 'I love pizza. Me too!'],
  ['in my free time', 'en mi tiempo libre', 'In my free time I read.'],
  ['listen to', 'escuchar', 'I like listening to music.'],
];

/** Talking about what you like, for Spanish speakers (A1). */
export const tastes: Lesson = {
  language: 'es',
  idea: {
    title: 'En inglés, tú haces la acción',
    text: (
      <>
        En español la música «te gusta» a ti. En inglés es al revés: tú eres quien gusta de ella,{' '}
        <em lang="en">I like music</em>. Y si es algo que haces, el verbo lleva <em lang="en">‑ing</em>:{' '}
        <em lang="en">I like cooking</em>.
      </>
    ),
    steps: [
      ['Di lo que te gusta:', 'I love cooking and I like films.'],
      ['Di lo que no:', "I don't like football."],
      ['Pregunta:', 'Do you like music? What kind?'],
      ['Reacciona:', 'Me too! My favourite singer is Adele.'],
    ],
  },
  expressions,
  mistakes: [
    {
      wrong: 'I like the football.',
      right: 'I like football.',
      why: 'Cuando hablas de algo en general, sin artículo.',
    },
    {
      wrong: 'I like cook.',
      right: 'I like cooking.',
      why: (
        <>
          Después de <em lang="en">like, love</em> y <em lang="en">hate</em>, el verbo lleva <em lang="en">‑ing</em>. También
          vale <em lang="en">I like to cook</em>.
        </>
      ),
    },
    {
      wrong: 'I like very much this song.',
      right: 'I like this song very much.',
      why: (
        <>
          <em lang="en">Very much</em> va al final. Más natural todavía: <em lang="en">I really like this song.</em>
        </>
      ),
    },
    {
      wrong: 'Do you like it? Yes, I like.',
      right: 'Do you like it? Yes, I do.',
      why: (
        <>
          Se contesta con <em lang="en">do</em>. O con la frase completa: <em lang="en">Yes, I like it.</em>
        </>
      ),
    },
    {
      wrong: 'I listen music.',
      right: 'I listen to music.',
      why: (
        <>
          <em lang="en">Listen</em> siempre lleva <em lang="en">to</em> delante de lo que escuchas.
        </>
      ),
    },
  ],
  dialogue: [
    ['Ben', 'What do you do in your free time?'],
    ['Irene', 'I love reading, and I like listening to music.'],
    ['Ben', 'Me too! What kind of music do you like?'],
    ['Irene', 'I like rock. My favourite band is Queen. And you? Do you like rock?'],
    ['Ben', "No, I don't. I like jazz. Do you like sport?"],
    ['Irene', "I don't like football, but I like swimming."],
    ['Ben', "Great! There's a pool near here."],
  ],
  exercises: [
    ['Di que te encanta viajar.', ['I love travelling.']],
    ['Di que no te gusta el café.', ["I don't like coffee."]],
    ['Te preguntan «Do you like dogs?». Contesta que sí.', ['Yes, I do.', 'Yes, I love them!']],
    ['Pregunta qué tipo de películas le gustan.', ['What kind of films do you like?']],
  ],
  mission: {
    title: 'Tu misión: encontrar un plan con Alex',
    text: 'Alex va a tu clase de inglés y quiere hacer algo contigo el sábado. No os conocéis mucho, así que toca descubrir algo que os guste a los dos.',
    goals: [
      'Di dos cosas que te gustan y una que no.',
      'Usa like, love o hate con un verbo en -ing.',
      'Hazle a Alex al menos dos preguntas sobre sus gustos.',
      'Encuentra algo que os guste a los dos y dilo.',
    ],
  },
  script: beginnerScript({
    id: 'tastes',
    scene:
      "You are Alex, a classmate from my English class. We don't know each other well and you'd like to do something together on Saturday. You love cooking and watching films, you like walking and Italian food, you don't like football, and you hate getting up early. We want to find something we both like.",
    play: [
      'Ask what I like doing in my free time, and later if there is anything I don\'t like.',
      "Don't tell me your tastes unless I ask, and then one at a time. If I haven't asked you anything after four turns, say something like: \"And me? Guess!\"",
      "Don't point out what we have in common: let me find it. When I do, suggest a very simple plan for Saturday and ask if I like the idea.",
      "If something I like isn't on your list, say honestly that you don't do it much, so that I keep asking.",
    ],
    expressions,
    goals: [
      "I said two things I like and one I don't.",
      'I used like, love or hate with a verb in -ing.',
      'I asked you at least two questions about what you like.',
      'I found something we both like and said so.',
    ],
  }),
  variations: [
    "Your tastes are different: you love swimming, reading and dogs, you like football and Mexican food, you don't like cooking, and you hate the cold. You are still Alex.",
    "You are Robin, not Alex: my new neighbour, and we're talking on the stairs. You love music and play the piano, you like walking and coffee, you don't like films, and you hate shopping. The plan is for Sunday.",
    'When I say something I like, show surprise twice and ask me why ("Really? Why?"), so that I have to give a simple reason. Your tastes are the same as always.',
  ],
};
