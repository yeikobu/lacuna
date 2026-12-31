import { elementaryScript } from './script';
import type { Lesson } from './types';

const expressions: Lesson['expressions'] = [
  ['This is…', 'soy… (por teléfono)', 'Hello, this is Marta Gil.'],
  ['Can I speak to…?', '¿puedo hablar con…?', 'Can I speak to Anna, please?'],
  ["I'm calling about…", 'llamo por…', "I'm calling about the job."],
  ["I can't make it", 'no puedo ir', "I'm sorry, I can't make it on Monday."],
  ["I'd like to change…", 'me gustaría cambiar…', "I'd like to change my appointment."],
  ['leave a message', 'dejar un recado', 'Can I leave a message for her?'],
  ['Could you tell him / her…?', '¿podría decirle…?', "Could you tell him I'm going to be late?"],
  ["I'll call back", 'volveré a llamar', "Don't worry, I'll call back later."],
  ['Hold on', 'un momento, no cuelgue', "Hold on, please. I'll have a look."],
  ['How do you spell…?', '¿cómo se escribe…?', 'How do you spell your surname?'],
];

/** Making a phone call, for Spanish speakers (A2). */
export const phone: Lesson = {
  language: 'es',
  idea: {
    title: 'Por teléfono no eres «I am», eres «this is»',
    text: (
      <>
        Al llamar te presentas con <em lang="en">This is Marta</em> o <em lang="en">It's Marta</em>. Y lo que ofreces o
        prometes durante la llamada va con <em lang="en">I'll</em>: <em lang="en">I'll call back later</em>. Una llamada
        tiene cuatro partes:
      </>
    ),
    steps: [
      ['Di quién eres y con quién quieres hablar:', 'Hello, this is Marta Gil. Can I speak to Mr Lowe, please?'],
      ['Di por qué llamas:', "I'm calling about my appointment. I can't make it tomorrow."],
      ['Busca una solución:', "I'd like to change it. Is Friday possible?"],
      ['Deja un recado:', "Could you tell him I'm sorry?"],
    ],
  },
  expressions,
  mistakes: [
    {
      wrong: "Hello, I'm Marta. Is Leo?",
      right: 'Hello, this is Marta. Is Leo there?',
      why: (
        <>
          Te presentas con <em lang="en">this is</em>, y a «¿está Leo?» le falta <em lang="en">there</em>.
        </>
      ),
    },
    {
      wrong: "Don't worry, I call you later.",
      right: "Don't worry, I'll call you later.",
      why: (
        <>
          Una promesa va con <em lang="en">I'll</em>, aunque en español digas «te llamo».
        </>
      ),
    },
    {
      wrong: 'Can you say him that I called?',
      right: 'Can you tell him that I called?',
      why: (
        <>
          A una persona se le <em lang="en">tell</em>: <em lang="en">tell him, tell her</em>.
        </>
      ),
    },
    {
      wrong: 'I want to change my date with the dentist.',
      right: "I'd like to change my appointment with the dentist.",
      why: (
        <>
          <em lang="en">Date</em> es una fecha o una cita romántica. La del dentista es{' '}
          <em lang="en">an appointment</em>.
        </>
      ),
    },
    {
      wrong: 'Who are you?',
      right: "Who's calling, please?",
      why: 'Por teléfono, la primera suena a interrogatorio.',
    },
  ],
  dialogue: [
    ['Recepción', 'Good afternoon, Green Street Dentist.'],
    ['Marta', 'Hello, this is Marta Gil. Can I speak to Dr Wood, please?'],
    ['Recepción', "I'm afraid she's busy. Can I help you?"],
    ['Marta', "Yes, please. I've got an appointment on Monday, but I can't make it. I'd like to change it."],
    ['Recepción', 'Hold on, please… How about Wednesday at twenty past three?'],
    ['Marta', "Wednesday at twenty past three is perfect. Could you tell Dr Wood that my tooth doesn't hurt now?"],
    ['Recepción', "Of course, I'll tell her."],
    ['Marta', 'Thank you. Bye!'],
  ],
  exercises: [
    ['Llamas a una empresa. Preséntate y pregunta por Mrs King.', ['Hello, this is… Can I speak to Mrs King, please?']],
    ['No puedes ir el martes. Dilo.', ["I'm sorry, I can't make it on Tuesday."]],
    ['Pide que le digan a Tom que has llamado.', ['Could you tell Tom I called?', 'Can you tell Tom that I called?']],
    ['No está la persona que buscas. Di que llamarás más tarde.', ["I'll call back later.", "OK, I'll call again later."]],
  ],
  mission: {
    title: 'Tu misión: cambiar la visita al piso',
    text: 'Mañana, martes, a las diez has quedado con Mr Hall, de una agencia, para ver un piso, pero no puedes ir. Llama para cambiar la cita. Además, quieres que Mr Hall sepa que tienes un perro, por si es un problema.',
    goals: [
      'Di quién eres y con quién quieres hablar.',
      'Explica que no puedes ir mañana.',
      'Acuerda otro día y otra hora.',
      'Deja un recado para Mr Hall sobre tu perro.',
    ],
  },
  script: elementaryScript({
    id: 'phone',
    scene:
      "We're on the phone. You are Grace, the receptionist at City Homes, an agency that rents flats. Today is Monday. I have an appointment tomorrow, Tuesday, at ten with Mr Hall, to see a flat. Mr Hall is out all day. He's free on Thursday at half past four and on Friday at quarter past eleven, and at no other time this week.",
    play: [
      'Answer the phone with just: "Good morning, City Homes, Grace speaking." Then wait. If I don\'t say who I am, ask: "Who\'s calling, please?" Ask me to spell my surname.',
      "When I ask for Mr Hall, say he's out today, and wait. Don't offer to take a message or to change anything. If I only say OK, ask: \"Can I help you with something?\"",
      "When I say I can't come, ask when I'd like to come. If the time I suggest isn't one of his two, say so and offer one of them; tell me about the other if I can't come then either.",
      "When we've agreed on a time, say \"Lovely, I'll write that down\", without repeating the day or the time.",
      "Don't mention the dog before I do. If I'm saying goodbye and I haven't left a message, ask: \"Would you like me to tell Mr Hall anything?\" Then write it down and say you'll tell him.",
    ],
    expressions,
    goals: [
      'I said who I was and who I wanted to speak to.',
      "I explained that I couldn't come tomorrow.",
      'I agreed on another day and time.',
      'I left a message for Mr Hall about my dog.',
    ],
  }),
  variations: [
    "First I get the answering machine: say \"Hello, this is City Homes. We can't answer the phone now. Please leave your name and your message after the beep. Beep!\" and wait for my message. Then phone me back: \"Hello, this is Grace from City Homes. You left us a message, but I didn't hear it very well. Who would you like to speak to?\" and go on from there, as if you hadn't heard the rest.",
    'I get the wrong department first: "Good morning, repairs. Brian speaking." Brian is friendly, but he can only pass the call on, once I say who I want to speak to and why. Then be Grace, who knows nothing of what I told Brian.',
    "When I leave my message, read it back to me with a mistake, such as a cat instead of a dog, and get the day of our new appointment wrong too. Wait for me to put you right.",
  ],
};
