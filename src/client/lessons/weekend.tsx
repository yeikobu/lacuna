import { elementaryScript } from './script';
import type { Lesson } from './types';

const expressions: Lesson['expressions'] = [
  ['What did you do…?', '¿qué hiciste…?', 'What did you do at the weekend?'],
  ['I went to…', 'fui a…', 'I went to the cinema on Friday.'],
  ['I met / I saw', 'quedé con / vi', 'I met my cousin and we saw a film.'],
  ['We had…', 'comimos, tomamos, tuvimos', 'We had dinner at a Thai restaurant.'],
  ['I stayed in', 'me quedé en casa', 'I stayed in and watched a series.'],
  ['last night', 'anoche', 'I went to bed late last night.'],
  ['two days ago', 'hace dos días', 'I saw him two days ago.'],
  ['then / after that', 'luego / después', 'After that, we went home.'],
  ['have a good time', 'pasarlo bien', 'We had a really good time.'],
  ['How was it?', '¿qué tal estuvo?', 'You went to a concert? How was it?'],
];

/** Talking about your weekend, for Spanish speakers (A2). */
export const weekend: Lesson = {
  language: 'es',
  idea: {
    title: 'El pasado se marca una sola vez',
    text: (
      <>
        Al contar, lo lleva el verbo: <em lang="en">I went, I saw</em>. En preguntas y negativas lo lleva{' '}
        <em lang="en">did</em>, y el verbo vuelve a su forma normal: <em lang="en">Did you go? I didn't go</em>. Para
        contar tu fin de semana:
      </>
    ),
    steps: [
      ['Di cuándo y qué:', 'On Saturday I went to the beach with my sister.'],
      ['Sigue en orden:', 'We had lunch there, and after that we went for a walk.'],
      ['Di cómo fue:', 'We had a good time, but it was a bit cold.'],
      ['Pregunta tú:', 'What did you do? How was it?'],
    ],
  },
  expressions,
  mistakes: [
    {
      wrong: 'Did you went to the party?',
      right: 'Did you go to the party?',
      why: (
        <>
          <em lang="en">Did</em> ya está en pasado; <em lang="en">go</em> se queda como es.
        </>
      ),
    },
    {
      wrong: 'We passed it very well.',
      right: 'We had a really good time.',
      why: (
        <>
          «Pasarlo bien» es <em lang="en">have a good time</em>.
        </>
      ),
    },
    {
      wrong: 'I stayed with some friends on Saturday.',
      right: 'I met some friends on Saturday.',
      why: (
        <>
          «Quedar con alguien» es <em lang="en">meet</em>. <em lang="en">Stay with</em> es alojarse en su casa.
        </>
      ),
    },
    {
      wrong: 'After, we went to home.',
      right: 'After that, we went home.',
      why: (
        <>
          <em lang="en">Home</em> no lleva <em lang="en">to</em>, y para seguir contando se dice{' '}
          <em lang="en">after that</em> o <em lang="en">then</em>.
        </>
      ),
    },
    {
      wrong: 'I saw her ago two weeks.',
      right: 'I saw her two weeks ago.',
      why: (
        <>
          <em lang="en">Ago</em> va detrás del tiempo.
        </>
      ),
    },
  ],
  dialogue: [
    ['Nuria', 'Hi, Tom! How was your weekend?'],
    ['Tom', 'Good, thanks. On Saturday I went to a football match with my brother.'],
    ['Nuria', 'Nice! Did your team win?'],
    ['Tom', "No, they didn't, but we had a good time. What did you do?"],
    ['Nuria', 'I stayed in on Saturday. On Sunday I met some friends and we had lunch by the river.'],
    ['Tom', 'Lovely! How was the food?'],
    ['Nuria', "It was great. After that, we saw a film, but I didn't like it."],
    ['Tom', 'Oh no! What did you see?'],
  ],
  exercises: [
    ['Di que el viernes fuiste a un concierto.', ['I went to a concert on Friday.', 'On Friday I went to a concert.']],
    ['Di que el domingo no saliste.', ["I didn't go out on Sunday.", 'I stayed in on Sunday.']],
    ['Tu amiga estuvo en una boda. Pregúntale si lo pasó bien.', ['Did you have a good time?']],
    ['Di que viste a Ana hace tres días.', ['I saw Ana three days ago.']],
  ],
  mission: {
    title: 'Tu misión: el lunes en la oficina',
    text: 'Es lunes y te encuentras con Kate, del trabajo, junto a la máquina de café. Quiere saber qué hiciste el fin de semana, y a ella le pasó algo que merece la pena oír. Cuenta tu fin de semana de verdad o invéntatelo.',
    goals: [
      'Cuenta al menos tres cosas que hiciste.',
      'Di con quién estuviste o cómo lo pasaste.',
      'Di algo que no hiciste, con una frase completa.',
      'Hazle a Kate al menos dos preguntas sobre su fin de semana.',
    ],
  },
  script: elementaryScript({
    id: 'weekend',
    scene:
      "You are Kate, a friendly colleague. It's Monday morning and we meet at the coffee machine. We're going to tell each other about our weekends. Yours: on Saturday you went to Brighton by train with your brother, you swam in the sea and it was freezing; then a big bird took your fish and chips! On Sunday you stayed in and slept.",
    play: [
      'Say hello and ask how my weekend was, straight away. Then help me tell it, one short question at a time: what happened next, who I was with, how it was.',
      "At some point, ask me if I did a specific thing I haven't mentioned, such as cooking or doing some sport. If I did it, ask about another one later. If I just say \"no\", ask: \"No? Why not?\"",
      "Don't tell me about your weekend until I ask you a question about it. If I haven't asked after six turns, say \"Well, my weekend was… interesting!\" and wait.",
      "Tell your story in small pieces, so that I have to ask for more: first only that you went to Brighton, and then answer just what I ask. Don't jump to the bird.",
    ],
    expressions,
    goals: [
      'I told you at least three things I did.',
      'I said who I was with or how it was.',
      "I said something I didn't do, in a sentence and not just \"no\".",
      'I asked you at least two questions about your weekend.',
    ],
  }),
  variations: [
    'Your weekend was different: you went camping with two friends, it rained all night, your tent fell down and you came home at three in the morning. Start with only: "I went camping."',
    "Once, get something I told you wrong: say it back with one detail changed (\"So you went with your brother?\") and wait for me to put you right.",
    "You are Sam, my neighbour, not Kate, and we meet on the stairs on Sunday evening. Your weekend was terrible: you lost your keys on Saturday, waited three hours outside in the cold, and then burnt your dinner. Tell it with humour, starting with only: \"Don't ask!\"",
  ],
};
