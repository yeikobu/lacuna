import { beginnerScript } from './script';
import type { Lesson } from './types';

const expressions: Lesson['expressions'] = [
  ["I'm… / My name's…", 'soy… / me llamo…', "Hi, I'm Laura."],
  ['Nice to meet you', 'encantado, encantada', 'Nice to meet you, Tom.'],
  ["I'm from…", 'soy de…', "I'm from Chile."],
  ['I live in…', 'vivo en…', 'I live in Valencia.'],
  ["I'm a…", 'soy… (tu profesión)', "I'm a nurse."],
  ['I work in…', 'trabajo en…', 'I work in a school.'],
  ["I'm 34 (years old)", 'tengo 34 años', "I'm 34 and my brother is 30."],
  ["I'm married / single", 'estoy casado / soltero', "I'm married and we have a son."],
  ['What do you do?', '¿a qué te dedicas?', 'What do you do, Emma?'],
  ['And you?', '¿y tú?', "I'm from Peru. And you?"],
];

/** Introducing yourself, for Spanish speakers (A1). */
export const introduce: Lesson = {
  language: 'es',
  idea: {
    title: 'En inglés siempre se dice quién',
    text: (
      <>
        En español basta con «soy de Madrid». En inglés hace falta la persona: <em lang="en">I'm from Madrid</em>. Con{' '}
        <em lang="en">I'm</em> ya puedes decir tu nombre, tu edad, tu país y tu trabajo. Para presentarte, cuatro pasos:
      </>
    ),
    steps: [
      ['Saluda y di tu nombre:', "Hi, I'm Laura. Nice to meet you."],
      ['Di de dónde eres:', "I'm from Spain, but I live in Dublin."],
      ['Di a qué te dedicas:', "I'm a nurse. I work in a hospital."],
      ['Devuelve la pregunta:', 'And you? What do you do?'],
    ],
  },
  expressions,
  mistakes: [
    {
      wrong: 'I have 34 years.',
      right: "I'm 34.",
      why: (
        <>
          La edad va con <em lang="en">be</em>: «eres» 34, no «tienes» 34.
        </>
      ),
    },
    { wrong: 'Am from Spain.', right: "I'm from Spain.", why: 'La persona no se quita nunca, aunque se sobrentienda.' },
    {
      wrong: "I'm nurse.",
      right: "I'm a nurse.",
      why: (
        <>
          Con las profesiones hace falta <em lang="en">a</em>, o <em lang="en">an</em> si empieza por sonido de vocal:{' '}
          <em lang="en">an engineer</em>.
        </>
      ),
    },
    {
      wrong: 'How do you call?',
      right: "What's your name?",
      why: '«¿Cómo te llamas?» no se traduce palabra por palabra.',
    },
    {
      wrong: 'Ana and his brother.',
      right: 'Ana and her brother.',
      why: (
        <>
          «Su» depende de quién: <em lang="en">her</em> si es de ella, <em lang="en">his</em> si es de él.
        </>
      ),
    },
  ],
  dialogue: [
    ['Tom', "Hi! I'm Tom. Nice to meet you."],
    ['Marta', "Hi, Tom. I'm Marta. Nice to meet you too."],
    ['Tom', 'Where are you from, Marta?'],
    ['Marta', "I'm from Colombia, but I live here in Bristol. And you?"],
    ['Tom', "I'm from Bristol. What do you do?"],
    ['Marta', "I'm a teacher. I work in a primary school. What do you do?"],
    ['Tom', "I'm a student."],
  ],
  exercises: [
    ['Di tu nombre y de dónde eres.', ["I'm Pablo and I'm from Mexico.", "My name's Pablo. I'm from Mexico."]],
    ['Di que tienes 28 años.', ["I'm 28.", "I'm 28 years old."]],
    ['Di que eres ingeniero o ingeniera y que trabajas en Madrid.', ["I'm an engineer and I work in Madrid."]],
    ['Pregúntale a alguien a qué se dedica.', ['What do you do?']],
  ],
  mission: {
    title: 'Tu misión: conocer a Emma',
    text: 'Estás en una fiesta en Londres y no conoces a nadie. Emma se acerca a saludarte. Preséntate y averigua algo de ella: no te lo contará si no se lo preguntas.',
    goals: [
      'Di tu nombre y de dónde eres.',
      'Di dónde vives y a qué te dedicas.',
      'Cuenta algo más: tu edad o algo de tu familia.',
      'Hazle al menos dos preguntas a Emma.',
    ],
  },
  script: beginnerScript({
    id: 'introduce',
    scene:
      "You are Emma, a friendly guest at a party in London. You're from Manchester, you live in London, you're a photographer and you have two sisters. I don't know anybody here. You come over to say hello. I want to introduce myself and find out about you.",
    play: [
      'Say your name and ask mine. Then, little by little, ask where I\'m from, where I live, what I do and something about my family.',
      "Tell me about yourself only when I ask. If I haven't asked you anything after five turns, leave a silence with something like: \"So… do you want to ask me anything?\"",
    ],
    expressions,
    goals: [
      "I said my name and where I'm from.",
      'I said where I live and what I do.',
      'I said one more thing about me: my age or something about my family.',
      'I asked you at least two questions.',
    ],
  }),
  variations: [
    "You are Omar, not Emma, and it isn't a party: we're new neighbours who meet in the lift, and the lift has stopped for a few minutes. You're from Leeds, you live on the fifth floor, you're a bus driver and you have a baby son. At the end, the lift starts moving again.",
    "Say my job or my country back wrong once, as if you hadn't heard it well because of the music, and wait for me to correct you.",
    "It's the first day of an evening English class, not a party. You are Emma, the student sitting next to me. You're a student of music, you live with your aunt and you have a dog called Pepper. You're a little shy, so you answer my questions but often forget to ask me things: leave short silences.",
  ],
};
