import { beginnerScript } from './script';
import type { Lesson } from './types';

const expressions: Lesson['expressions'] = [
  ["Sorry, I don't understand", 'perdona, no entiendo', "Sorry, I don't understand. Can you help me?"],
  ['Can you say that again?', '¿puedes repetirlo?', 'Can you say that again, please?'],
  ['Can you speak more slowly?', '¿puedes hablar más despacio?', 'Can you speak more slowly, please?'],
  ['What does … mean?', '¿qué significa…?', 'What does “early” mean?'],
  ['How do you say … in English?', '¿cómo se dice… en inglés?', 'How do you say “llave” in English?'],
  ['How do you spell that?', '¿cómo se escribe?', 'Baker Street. How do you spell that?'],
  ["I don't know", 'no lo sé', "Sorry, I don't know this word."],
  ['Can you help me?', '¿puedes ayudarme?', 'Hello. Can you help me, please?'],
  ['Can you write it down?', '¿puedes escribirlo?', 'Can you write it down for me?'],
  ['Is that right?', '¿es así?', 'Breakfast is at eight. Is that right?'],
];

/** Asking for help when you don't understand, for Spanish speakers (A1). */
export const repair: Lesson = {
  language: 'es',
  idea: {
    title: 'No entender es normal; callarse, no ayuda',
    text: (
      <>
        Con cuatro frases puedes salvar casi cualquier conversación. Casi todas son preguntas con{' '}
        <em lang="en">can you…?</em> o con <em lang="en">do</em>. Cuando te pierdas:
      </>
    ),
    steps: [
      ['Avisa:', "Sorry, I don't understand."],
      ['Pide que lo repitan:', 'Can you say that again, please?'],
      ['Pregunta la palabra:', 'What does “early” mean?'],
      ['Comprueba que lo tienes:', 'So, breakfast is at eight. Is that right?'],
    ],
  },
  expressions,
  mistakes: [
    {
      wrong: 'What means “early”?',
      right: 'What does “early” mean?',
      why: (
        <>
          En las preguntas entra <em lang="en">does</em>, y el verbo se queda al final.
        </>
      ),
    },
    {
      wrong: 'I no understand.',
      right: "I don't understand.",
      why: (
        <>
          Para negar un verbo hace falta <em lang="en">don't</em>, no solo <em lang="en">no</em>.
        </>
      ),
    },
    {
      wrong: 'Can you to help me?',
      right: 'Can you help me?',
      why: (
        <>
          Después de <em lang="en">can</em>, el verbo va sin <em lang="en">to</em>.
        </>
      ),
    },
    {
      wrong: 'How is said “llave” in English?',
      right: 'How do you say “llave” in English?',
      why: (
        <>
          «Se dice» se pregunta con <em lang="en">you</em>: ¿cómo dices tú…?
        </>
      ),
    },
    {
      wrong: 'More slow, please.',
      right: 'More slowly, please.',
      why: (
        <>
          <em lang="en">Slowly</em> es «despacio»; <em lang="en">slow</em>, «lento».
        </>
      ),
    },
  ],
  dialogue: [
    ['Vecino', 'Hi! The rubbish goes out on Tuesdays.'],
    ['Lucía', "Sorry, I don't understand. Can you say that again, please?"],
    ['Vecino', 'Sure. The rubbish goes out on Tuesdays.'],
    ['Lucía', 'What does “rubbish” mean?'],
    ['Vecino', "It's the things you don't want. Old food, old paper…"],
    ['Lucía', 'Ah, OK! So, rubbish is on Tuesday. Is that right?'],
    ['Vecino', "Yes, that's right!"],
  ],
  exercises: [
    ['Alguien habla demasiado rápido. Pídele que hable más despacio.', ['Can you speak more slowly, please?', 'Sorry, can you speak more slowly?']],
    ['Pregunta qué significa «luggage».', ['What does “luggage” mean?']],
    ['Pregunta cómo se dice «toalla» en inglés.', ['How do you say “toalla” in English?']],
    ['Te han dicho que el autobús sale a las nueve. Comprueba que lo has entendido.', ['The bus is at nine. Is that right?', 'So, the bus is at nine?']],
  ],
  mission: {
    title: 'Tu misión: entender al recepcionista',
    text: 'Llegas a un hostal y el recepcionista te lo explica todo de golpe, con palabras que no conoces. Necesitas enterarte de la hora del desayuno y de la contraseña del wifi. No finjas que has entendido.',
    goals: [
      'Di que no entiendes o pide que te lo repita.',
      'Pide que hable más despacio.',
      'Pregunta qué significa una palabra.',
      'Repite la hora del desayuno y la contraseña para comprobar que son correctas.',
    ],
  },
  script: beginnerScript({
    id: 'repair',
    scene:
      "You are the receptionist at a small hostel. I've just arrived. The facts: breakfast is from half past seven to ten, downstairs in the basement; the front door is locked at midnight; the Wi-Fi password is \"bluebird7\". I need to understand when breakfast is and what the password is.",
    play: [
      'This is the exception to speaking simply: in your very first turn, right after "hello" and without asking me anything, give me all the facts in one go, as a busy receptionist would, using the words "basement" and "locked". Then ask: "OK?"',
      "If I just say yes, ask me a quick question to check, such as what time breakfast is.",
      'Each time I ask for help, give me just that: repeat, slow down (shorter sentences, one fact at a time) or explain the word with very easy English. If I only ask you to repeat, repeat it almost as fast, so that I need to ask for something else too.',
      "Don't ask me whether I need you to speak slowly or to explain a word.",
    ],
    expressions,
    goals: [
      "I said I didn't understand, or asked you to repeat.",
      'I asked you to speak more slowly.',
      'I asked what a word means.',
      'I said back the breakfast time and the password to check them, and they were right.',
    ],
  }),
  variations: [
    'The facts are different: breakfast is from quarter to eight to half past nine, on the top floor; the lift is broken, so I have to use the stairs; the Wi-Fi password is "greenriver42". Use the words "top floor", "broken" and "stairs" instead of "basement" and "locked".',
    "I'm phoning the hostel from the airport and it's a bad line. The first time I ask you to repeat, some of it is lost: say only half of it, with \"…\" where the words are missing, so that I have to ask again.",
    "The first time I say the breakfast time back to you, say \"Sorry, what did you say?\" even if it's right, so that I have to say it again more clearly.",
  ],
};
