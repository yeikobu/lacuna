import { beginnerScript } from './script';
import type { Lesson } from './types';

const expressions: Lesson['expressions'] = [
  ['What time is it?', '¿qué hora es?', 'Excuse me, what time is it?'],
  ['half past', 'y media', "It's half past seven. (7:30)"],
  ['quarter past / quarter to', 'y cuarto / menos cuarto', "It's quarter to nine. (8:45)"],
  ['How much is it?', '¿cuánto es?', 'How much is it for two people?'],
  ['twelve pounds fifty', 'doce libras con cincuenta', "It's twelve pounds fifty. (£12.50)"],
  ['My phone number is…', 'mi número de teléfono es…', 'My phone number is 611 204 598.'],
  ['on Monday', 'el lunes', 'Are you open on Monday?'],
  ['on the third of May', 'el tres de mayo', 'The concert is on the third of May.'],
  ['Is that OK for you?', '¿te viene bien?', 'Friday at four. Is that OK for you?'],
  ['Did you say…?', '¿has dicho…?', 'Did you say thirteen or thirty?'],
];

/** Understanding numbers, prices and times, for Spanish speakers (A1). */
export const numbers: Lesson = {
  language: 'es',
  idea: {
    title: 'Los números se repiten en voz alta',
    text: (
      <>
        De oído, <em lang="en">thirteen</em> (13) y <em lang="en">thirty</em> (30) se confunden: en el 13 la fuerza va al
        final, <em lang="en">thirTEEN</em>; en el 30, al principio, <em lang="en">THIRty</em>. Por eso, ante un número:
      </>
    ),
    steps: [
      ['Pregunta el dato:', 'How much is it? What time?'],
      ['Repítelo:', 'Thirty-five pounds. OK.'],
      ['Si dudas, compara:', 'Did you say thirteen or thirty?'],
      ['Confirma todo al final:', 'So, Friday at half past ten, thirty-five pounds.'],
    ],
  },
  expressions,
  mistakes: [
    {
      wrong: 'What hour is it?',
      right: 'What time is it?',
      why: (
        <>
          La hora del reloj es <em lang="en">time</em>. <em lang="en">Hour</em> es una hora de duración.
        </>
      ),
    },
    {
      wrong: "It's seven and half.",
      right: "It's half past seven.",
      why: (
        <>
          La media va delante. También puedes decir <em lang="en">seven thirty</em>.
        </>
      ),
    },
    {
      wrong: 'Twenty and five pounds.',
      right: 'Twenty-five pounds.',
      why: 'Entre decenas y unidades no se dice «y».',
    },
    {
      wrong: 'In Monday.',
      right: 'On Monday.',
      why: (
        <>
          Los días y las fechas van con <em lang="en">on</em>; las horas, con <em lang="en">at</em>.
        </>
      ),
    },
    {
      wrong: 'The three of May.',
      right: 'The third of May.',
      why: (
        <>
          En las fechas se usa el ordinal: <em lang="en">first, second, third, fourth</em>…
        </>
      ),
    },
  ],
  dialogue: [
    ['Dentista', 'Hello, Park Dental. How can I help?'],
    ['Elena', 'Hello. How much is a check-up, please?'],
    ['Dentista', "It's forty pounds."],
    ['Elena', 'Did you say fourteen or forty?'],
    ['Dentista', 'Forty. Four, zero. Is Tuesday at quarter past three OK for you?'],
    ['Elena', 'Yes. So, Tuesday at quarter past three, forty pounds.'],
    ['Dentista', "That's right. See you on Tuesday!"],
  ],
  exercises: [
    ['Di la hora: 10:30.', ["It's half past ten.", "It's ten thirty."]],
    ['Di la hora: 8:45.', ["It's quarter to nine.", "It's eight forty-five."]],
    ['No sabes si has oído 15 o 50. Pregúntalo.', ['Did you say fifteen or fifty?']],
    ['Di este precio: £7.20.', ['Seven pounds twenty.', 'Seven twenty.']],
  ],
  mission: {
    title: 'Tu misión: pedir cita en la peluquería',
    text: 'Llamas a una peluquería para cortarte el pelo. Te van a dar precios, días y horas, y te pedirán tu teléfono, que puedes inventarte. Apunta bien los números: nadie te preguntará si los has entendido.',
    goals: [
      'Pregunta cuánto cuesta y repite el precio.',
      'Acuerda un día y una hora.',
      'Di tu número de teléfono en inglés.',
      'Confirma al final el día y la hora, y que sean correctos.',
    ],
  },
  script: beginnerScript({
    id: 'numbers',
    scene:
      "You answer the phone at a small hairdresser's in England. I want to book a haircut. A haircut is thirty-five pounds. You're closed on Monday. You have two free times: Thursday at quarter past four, and Friday at half past ten. To book, you need my name and my phone number.",
    play: [
      'Say prices and times the way people do: "thirty-five pounds", "quarter past four", "half past ten".',
      "Tell me the price only when I ask. Offer me one time first; give the other one if the first isn't good for me or I ask for it.",
      'Ask for my name, then my phone number, and wait for the whole number.',
      "Don't sum up the booking and don't ask me to repeat anything. Before saying goodbye, just ask: \"Is there anything else?\", so that I can check the details.",
      'If I say a detail back wrong, tell me the right one kindly.',
    ],
    expressions,
    goals: [
      'I asked how much it was and said the price back.',
      'I agreed a day and a time with you.',
      'I said my phone number in English.',
      'I checked the day and the time at the end, and they were right.',
    ],
  }),
  variations: [
    'The haircut is fifteen pounds this week, not thirty-five: a special offer. Say it once, quickly, so that it can be confused with fifty. Your only free times are Tuesday at quarter to nine in the morning and Saturday at half past one.',
    'When I give you my phone number, say it back with one digit wrong and carry on as if it were right, so that I have to notice. If I correct you, thank me.',
    'The time I choose first has just been taken by someone else: say sorry and offer me the same day an hour and a half later.',
  ],
};
