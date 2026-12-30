import { elementaryScript } from './script';
import type { Lesson } from './types';

const expressions: Lesson['expressions'] = [
  ["What's he like?", '¿cómo es?', "I don't know your brother. What's he like?"],
  ['kind / funny', 'buena persona / gracioso', "She's very kind, and she's funny too."],
  ['look like', 'parecerse a', 'I look like my father.'],
  ['get on with', 'llevarse bien con', 'I get on with all my neighbours.'],
  ['as … as', 'tan… como', "He's as tall as me."],
  ['not as … as', 'no tan… como', "She's not as quiet as her sister."],
  ['interested in', 'interesado en', "He's interested in history."],
  ['bored / boring', 'aburrido: que se aburre / que aburre', "The film is boring, so I'm bored."],
  ['both', 'los dos, ambos', 'We both love cooking.'],
  ['best friend', 'mejor amigo', "Leo is my best friend. We met at school."],
];

/** Describing people you know, for Spanish speakers (A2). */
export const people: Lesson = {
  language: 'es',
  idea: {
    title: '«What\'s she like?» no pregunta qué le gusta',
    text: (
      <>
        Aquí <em lang="en">like</em> significa «cómo»: <em lang="en">What's she like?</em>, «¿cómo es?». Se contesta con{' '}
        <em lang="en">is</em>: <em lang="en">She's kind</em>. Para los gustos se usa <em lang="en">do</em>:{' '}
        <em lang="en">What does she like?</em> Para hablar de alguien:
      </>
    ),
    steps: [
      ['Di quién es:', 'Carla is my best friend. We met at university.'],
      ['Di cómo es:', "She's kind and very funny."],
      ['Compara:', "She's not as tidy as me, but she cooks better!"],
      ['Cuenta cómo os lleváis:', 'We get on really well. We both love music.'],
    ],
  },
  expressions,
  mistakes: [
    {
      wrong: "How is your new boss? She's very nice.",
      right: "What's your new boss like? She's very nice.",
      why: (
        <>
          <em lang="en">How is…?</em> pregunta qué tal está, no cómo es.
        </>
      ),
    },
    {
      wrong: "I'm boring. Let's go out.",
      right: "I'm bored. Let's go out.",
      why: (
        <>
          <em lang="en">‑ed</em> es lo que sientes; <em lang="en">‑ing</em>, lo que lo causa.{' '}
          <em lang="en">I'm boring</em> es «soy un muermo».
        </>
      ),
    },
    {
      wrong: "She's as tall than me.",
      right: "She's as tall as me.",
      why: (
        <>
          «Tan… como» lleva <em lang="en">as</em> dos veces. <em lang="en">Than</em> es para «más que».
        </>
      ),
    },
    {
      wrong: "He's very sympathetic.",
      right: "He's very nice.",
      why: (
        <>
          <em lang="en">Sympathetic</em> es comprensivo. «Simpático» es <em lang="en">nice</em> o{' '}
          <em lang="en">friendly</em>.
        </>
      ),
    },
    {
      wrong: 'I take me well with my sister.',
      right: 'I get on well with my sister.',
      why: (
        <>
          «Llevarse bien» es <em lang="en">get on with</em>, y no necesita <em lang="en">me</em>.
        </>
      ),
    },
  ],
  dialogue: [
    ['Sophie', 'Who is that in the photo?'],
    ['Diego', "That's my cousin Raúl. He's my best friend too."],
    ['Sophie', "He looks like you! What's he like?"],
    ['Diego', "He's really funny, but he's not as calm as me."],
    ['Sophie', 'Do you get on well?'],
    ['Diego', "Yes, very well. We're both interested in films. And who's that next to you?"],
    ['Sophie', "My sister. She's quiet, but she's very kind. She's as tall as my dad!"],
  ],
  exercises: [
    ['Un amigo tiene profesora nueva. Pregúntale cómo es.', ["What's your new teacher like?", "What's she like?"]],
    ['Di que tu hermano es tan alto como tú.', ['My brother is as tall as me.']],
    ['Di que te llevas bien con tus compañeros de trabajo.', ['I get on well with my colleagues.', 'I get on well with the people at work.']],
    ['A tu amiga y a ti os encanta viajar. Dilo en una sola frase.', ['We both love travelling.']],
  ],
  mission: {
    title: 'Tu misión: recomendar a alguien para un piso',
    text: 'Emma, del trabajo, busca a una persona para la habitación libre de su piso, y tú conoces a alguien que necesita una. Emma quiere saber cómo es antes de decidir. Piensa en alguien de verdad o invéntatelo, y entérate también de cómo es Josh, que ya vive allí.',
    goals: [
      'Di quién es y cómo es, con al menos dos adjetivos.',
      'Compara a esa persona con Emma, contigo o con alguien más.',
      'Cuenta cómo os lleváis o qué tenéis en común.',
      'Pregunta cómo es Josh.',
    ],
  },
  script: elementaryScript({
    id: 'people',
    scene:
      "You are Emma, a colleague. You live with Josh and you're looking for one more person to share the flat. A friend of mine needs a room and I'm going to tell you about them. You are quiet, tidy and you get up early. Josh is kind and very funny, he's not as tidy as you, and he plays the guitar, sometimes at night.",
    play: [
      "Say that you and Josh still have a free room, and ask who my friend is and what they're like, one question at a time. If I give you only one adjective, ask: \"What else?\"",
      "Say one thing about yourself (\"I'm quite tidy, you know\") and ask if my friend is like you, so that I compare them.",
      'Ask how we know each other, or if we get on well.',
      "Don't say what Josh is like until I ask. If I haven't asked after six turns, say \"And then there's Josh, of course…\" and wait. When I ask, tell me one good thing and one bad thing, and ask if that's a problem for my friend.",
      "At the end, decide that you'd like to meet my friend, and say which thing I told you made you decide.",
    ],
    expressions,
    goals: [
      'I said who my friend was and what they were like, with at least two adjectives.',
      'I compared my friend with you, with me or with someone else.',
      'I said how we got on or what we had in common.',
      'I asked what Josh was like.',
    ],
  }),
  variations: [
    'Josh is different this time: he\'s a nurse and works at night, so he sleeps all day. He\'s shy but very kind, and he has two big cats that go into every room.',
    'You\'re worried, because the last person was a disaster: noisy, untidy and always late with the rent. Tell me so, and ask twice if my friend is like that, so that I have to convince you.',
    'You think you know my friend: "Oh, is it the tall man with the beard who came to the office party?" It isn\'t. Wait for me to say so and to tell you what my friend looks like.',
  ],
};
