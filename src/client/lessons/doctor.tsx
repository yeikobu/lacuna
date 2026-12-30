import { elementaryScript } from './script';
import type { Lesson } from './types';

const expressions: Lesson['expressions'] = [
  ['My … hurts', 'me duele…', 'My back hurts.'],
  ["I've got a headache", 'me duele la cabeza', "I've got a headache and I'm very tired."],
  ["I've got a cold / a cough", 'tengo un resfriado / tos', "I've got a cough, but only at night."],
  ['I feel…', 'me encuentro…', 'I feel terrible today.'],
  ['It started…', 'empezó…', 'It started three days ago.'],
  ['Should I…?', '¿debería…?', 'Should I stay in bed?'],
  ['Do I have to…?', '¿tengo que…?', 'Do I have to come back?'],
  ['take medicine', 'tomar medicinas', 'I have to take this medicine for a week.'],
  ['make an appointment', 'pedir cita', "I'd like to make an appointment, please."],
  ['get better', 'mejorar, ponerse bien', 'I hope you get better soon.'],
];

/** Explaining what hurts, for Spanish speakers (A2). */
export const doctor: Lesson = {
  language: 'es',
  idea: {
    title: '«Don\'t have to» no es una prohibición',
    text: (
      <>
        <em lang="en">You should rest</em> es un consejo; <em lang="en">you have to rest</em>, una obligación. Y{' '}
        <em lang="en">you don't have to</em> significa «no hace falta»: para «no debes» se dice{' '}
        <em lang="en">you shouldn't</em>. En la consulta:
      </>
    ),
    steps: [
      ['Di qué te pasa:', "My throat hurts and I've got a cough."],
      ['Di desde cuándo:', 'It started two days ago.'],
      ['Pregunta qué hacer:', 'Should I stay at home? Do I have to take medicine?'],
      ['Comprueba que lo has entendido:', 'So I have to take this twice a day. Is that right?'],
    ],
  },
  expressions,
  mistakes: [
    {
      wrong: 'Me hurts the head.',
      right: 'My head hurts.',
      why: (
        <>
          En inglés duele «tu cabeza», y va delante. También: <em lang="en">I've got a headache.</em>
        </>
      ),
    },
    {
      wrong: "I'm constipated.",
      right: "I've got a cold.",
      why: (
        <>
          Cuidado: <em lang="en">constipated</em> es estreñido.
        </>
      ),
    },
    {
      wrong: 'I have fever.',
      right: "I've got a temperature.",
      why: (
        <>
          Así se dice en británico. <em lang="en">Fever</em> también vale, pero con <em lang="en">a</em>:{' '}
          <em lang="en">a fever</em>.
        </>
      ),
    },
    {
      wrong: 'I must to rest.',
      right: 'I have to rest.',
      why: (
        <>
          <em lang="en">Must</em> y <em lang="en">should</em> no llevan <em lang="en">to</em>;{' '}
          <em lang="en">have to</em>, sí.
        </>
      ),
    },
    {
      wrong: "It started ago three days.",
      right: 'It started three days ago.',
      why: (
        <>
          <em lang="en">Ago</em> va detrás del tiempo.
        </>
      ),
    },
  ],
  dialogue: [
    ['Médica', "Good morning. What's the problem?"],
    ['Andrés', "My stomach hurts and I feel very tired."],
    ['Médica', "I'm sorry to hear that. When did it start?"],
    ['Andrés', 'It started last night, after dinner.'],
    ['Médica', "I see. It's nothing serious. You should drink a lot of water and eat very little today."],
    ['Andrés', 'Do I have to take any medicine?'],
    ['Médica', "No, you don't have to. But you should rest."],
    ['Andrés', 'Should I go to work tomorrow?'],
    ['Médica', 'Only if you feel better.'],
  ],
  exercises: [
    ['Di que te duele la rodilla.', ['My knee hurts.']],
    ['Di que tienes tos y que empezó el lunes.', ["I've got a cough. It started on Monday."]],
    ['Pregunta si tienes que quedarte en casa.', ['Do I have to stay at home?']],
    ['A un amigo le duele la cabeza. Dale un consejo.', ['You should drink some water.', 'You should go to bed.']],
  ],
  mission: {
    title: 'Tu misión: salir de la consulta sabiendo qué hacer',
    text: 'Estás en Edimburgo y desde hace dos días tienes tos, te duele la garganta y no puedes con el cansancio. Mañana quieres ir de excursión con unos amigos. Vas al médico, que no te lo va a explicar todo si no preguntas.',
    goals: [
      'Explica al menos dos cosas que te pasan.',
      'Di cuándo empezó.',
      'Haz al menos dos preguntas sobre lo que tienes que hacer.',
      'Repite las instrucciones para comprobarlas: cuándo tomar la medicina, cuántos días y qué más hacer.',
    ],
  },
  script: elementaryScript({
    id: 'doctor',
    scene:
      "You are Dr Reid, a doctor in Edinburgh. I'm visiting the city and I feel ill: a cough, a sore throat and I'm very tired, for two days. Tomorrow I want to go on a day trip with friends. The facts, for you only: it's a bad cold, nothing serious. I have to take a cough medicine twice a day, after breakfast and after dinner, for five days. I should rest and I shouldn't go on the trip tomorrow. I don't have to come back if I get better.",
    play: [
      "Ask what the problem is. Don't name any symptom before I do. If I tell you only one, ask if there's anything else. Then ask when it started, if I haven't said.",
      'Then say it\'s only a bad cold and give me the medicine, and say nothing more: not when or how long to take it, or what else to do. Wait for my questions and answer just what I ask.',
      "If I haven't asked you anything, say \"Is there anything you'd like to ask me?\" If I haven't mentioned the trip, ask if I have any plans for this week.",
      "At the end, if I haven't said the instructions back to you, ask: \"So, what do you have to do?\" If something is wrong or missing, such as how many days, don't accept it yet: ask me about that part, and let me say it again.",
      "This is only a game: don't add other medical advice. If I say that I'm really ill, stop the scene and tell me, in Spanish, to see a real doctor.",
    ],
    expressions,
    goals: [
      'I explained at least two symptoms.',
      'I said when it started.',
      'I asked at least two questions about what I had to do.',
      'I said the instructions back to you (when to take the medicine, for how long, and to rest), and they were right.',
    ],
  }),
  variations: [
    "You mix me up with another patient: start with \"Hello again! So, does your knee still hurt?\" and wait for me to tell you that it isn't me.",
    'You are a pharmacist, not a doctor, and I come into your shop. The medicine is different: three times a day, with food, for a week, and it makes people sleepy, so I shouldn\'t drive. Tell me each thing only when I ask.',
    "You're in a hurry. When I've explained the problem, give me all the instructions at once, a little fast, and then ask: \"All right?\" Repeat or explain only what I ask for.",
  ],
};
