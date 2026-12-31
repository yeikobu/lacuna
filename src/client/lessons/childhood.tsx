import { elementaryScript } from './script';
import type { Lesson } from './types';

const expressions: Lesson['expressions'] = [
  ['I grew up in…', 'crecí en…', 'I grew up in a small village.'],
  ['When I was ten', 'cuando tenía diez años', 'When I was ten, we moved to Madrid.'],
  ['There was / there were', 'había', 'There was a river, and there were lots of trees.'],
  ["I could / I couldn't", 'sabía, podía / no sabía, no podía', "I could swim, but I couldn't ride a bike."],
  ['I was good at…', 'se me daba bien…', 'I was good at maths.'],
  ['I was afraid of…', 'me daba miedo…', 'I was afraid of the dark.'],
  ['primary school', 'el colegio, primaria', 'My primary school was very small.'],
  ['play outside', 'jugar en la calle', 'We played outside every afternoon.'],
  ['I remember', 'me acuerdo de', 'I remember my first teacher.'],
  ['What were you like?', '¿cómo eras?', 'What were you like as a child?'],
];

/** Talking about your childhood, for Spanish speakers (A2). */
export const childhood: Lesson = {
  language: 'es',
  idea: {
    title: '«Era», «estaba» y «tenía diez años»: todo es «was»',
    text: (
      <>
        <em lang="en">I was shy, I was at home, I was ten</em>. La edad tampoco se «tiene» en pasado. Para «sabía» o
        «podía» se usa <em lang="en">could</em>: <em lang="en">I could swim</em>. Para contar tu infancia:
      </>
    ),
    steps: [
      ['Di dónde:', 'I grew up in a small village. There were only two shops.'],
      ['Di cómo eras:', 'I was very shy, but I was good at drawing.'],
      ['Cuenta algo de una edad:', 'When I was six, I could read, but I couldn\'t swim.'],
      ['Pregunta tú:', 'What were you like? Where did you grow up?'],
    ],
  },
  expressions,
  mistakes: [
    {
      wrong: 'When I had ten years, I lived in León.',
      right: 'When I was ten, I lived in León.',
      why: (
        <>
          La edad va con <em lang="en">be</em>, y sin <em lang="en">years</em> basta.
        </>
      ),
    },
    {
      wrong: "I didn't was shy.",
      right: "I wasn't shy.",
      why: (
        <>
          <em lang="en">Was</em> y <em lang="en">were</em> no necesitan <em lang="en">did</em>:{' '}
          <em lang="en">I wasn't, were you…?</em>
        </>
      ),
    },
    {
      wrong: 'There was many children in my street.',
      right: 'There were a lot of children in my street.',
      why: (
        <>
          «Había» es <em lang="en">there was</em> para uno y <em lang="en">there were</em> para varios.
        </>
      ),
    },
    {
      wrong: 'I could to swim.',
      right: 'I could swim.',
      why: (
        <>
          <em lang="en">Could</em> es como <em lang="en">can</em>: detrás, el verbo solo.
        </>
      ),
    },
    {
      wrong: 'I grew in Seville.',
      right: 'I grew up in Seville.',
      why: (
        <>
          Las plantas <em lang="en">grow</em>; las personas <em lang="en">grow up</em>.
        </>
      ),
    },
  ],
  dialogue: [
    ['Owen', 'Where did you grow up, Alba?'],
    ['Alba', 'In a village near Granada. There were more goats than people!'],
    ['Owen', 'Ha! What were you like as a child?'],
    ['Alba', "I was very noisy, and I was afraid of the dark. And you?"],
    ['Owen', "I was quiet. I grew up in Leeds, and we couldn't play outside much. It was always raining!"],
    ['Alba', 'Were you good at school?'],
    ['Owen', 'I was good at music, but I hated sport.'],
    ['Alba', 'Really? I hated sport too!'],
  ],
  exercises: [
    ['Di que con cinco años sabías nadar.', ['When I was five, I could swim.', 'I could swim when I was five.']],
    ['Di que en tu calle había muchos niños.', ['There were a lot of children in my street.', 'There were lots of children on my street.']],
    ['Di que te daban miedo los perros.', ['I was afraid of dogs.']],
    ['Pregunta a una amiga cómo era de pequeña.', ['What were you like as a child?']],
  ],
  mission: {
    title: 'Tu misión: dos infancias, algo en común',
    text: 'Tu amiga Ruby ha encontrado una caja con fotos de cuando era pequeña y quiere saber cómo eras tú. Contaos vuestra infancia hasta encontrar algo que tengáis en común. La tuya puede ser la de verdad o una inventada.',
    goals: [
      'Di dónde creciste y cómo era el sitio.',
      'Di cómo eras y algo que sabías hacer, o que no.',
      'Hazle a Ruby al menos dos preguntas sobre su infancia.',
      'Encuentra algo que teníais en común y dilo.',
    ],
  },
  script: elementaryScript({
    id: 'childhood',
    scene:
      "You are Ruby, a good friend. You've found a box of photos from when you were a child, and we're talking about our childhoods. Yours: you grew up on a farm in Wales with two brothers; you were shy and afraid of dogs; you could ride a horse when you were six, but you couldn't swim; you loved drawing and reading, you hated maths, and you played outside every day.",
    play: [
      "Tell me about the box and ask where I grew up. Later, ask what it was like there, what I was like, and what I could or couldn't do, one question at a time.",
      "Don't tell me anything about your childhood until I ask, and then one thing at a time. If I haven't asked after five turns, say: \"You know, I was a very strange child!\" and wait.",
      "Don't point out what we had in common: let me find it and say it. If I tell you something that was different for you, say so honestly, so that I keep asking.",
      "When I've found something, be happy about it and tell me a very short memory of it.",
    ],
    expressions,
    goals: [
      'I said where I grew up and what the place was like.',
      "I said what I was like and something I could or couldn't do.",
      'I asked you at least two questions about your childhood.',
      'I found something we had in common and said so.',
    ],
  }),
  variations: [
    'Your childhood was different: you grew up in a flat in Glasgow, above a bakery, with no brothers or sisters; you were noisy and always in trouble; you could play the piano, but you couldn\'t cook an egg; you were afraid of the dark, and you loved football and cartoons.',
    "You are Mr Davies, my neighbour, not Ruby. You're eighty years old and we're having tea. You grew up by the sea with six sisters and no television; you could fish when you were five; you were good at singing and afraid of your teacher; you loved the summer and hated soup.",
    "You can't believe one of the things I tell you: \"No! You? Really?\" Ask me two questions about it, so that I have to tell you more. Your childhood is the same as always.",
  ],
};
