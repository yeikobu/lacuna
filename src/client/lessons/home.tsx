import { beginnerScript } from './script';
import type { Lesson } from './types';

const expressions: Lesson['expressions'] = [
  ["There's a…", 'hay un…', "There's a big window."],
  ['There are two…', 'hay dos…', 'There are two bedrooms.'],
  ['living room', 'salón', 'The living room is small.'],
  ['bedroom / bathroom', 'dormitorio / baño', 'The bathroom is next to the bedroom.'],
  ['a double bed', 'una cama de matrimonio', "There's a double bed and a desk."],
  ['on the second floor', 'en el segundo piso', 'My flat is on the second floor.'],
  ['upstairs / downstairs', 'arriba / abajo', 'The kitchen is downstairs.'],
  ['near the station', 'cerca de la estación', "It's near the station."],
  ["It's quiet", 'es tranquilo', "It's a quiet street."],
  ['Is there a…?', '¿hay…?', 'Is there a lift?'],
];

/** Describing your home, for Spanish speakers (A1). */
export const home: Lesson = {
  language: 'es',
  idea: {
    title: 'Enseña tu casa con «there is»',
    text: (
      <>
        Para decir lo que hay, <em lang="en">there's</em> si es uno y <em lang="en">there are</em> si son varios. Los
        adjetivos van delante: <em lang="en">a small kitchen</em>. Ve de fuera adentro:
      </>
    ),
    steps: [
      ['Di dónde está:', "It's near the station, on the second floor."],
      ['Cuenta las habitaciones:', 'There are two bedrooms and one bathroom.'],
      ['Di qué hay dentro:', "In the bedroom there's a double bed and a desk."],
      ['Da tu opinión:', "It's small, but it's very quiet."],
    ],
  },
  expressions,
  mistakes: [
    {
      wrong: 'In my house has a garden.',
      right: "There's a garden.",
      why: (
        <>
          «Hay» no es <em lang="en">has</em>. También puedes decir <em lang="en">My house has a garden</em>, sin{' '}
          <em lang="en">in</em>.
        </>
      ),
    },
    {
      wrong: 'A kitchen small.',
      right: 'A small kitchen.',
      why: 'El adjetivo va siempre delante de la cosa.',
    },
    {
      wrong: 'In the second floor.',
      right: 'On the second floor.',
      why: (
        <>
          Los pisos van con <em lang="en">on</em>. En el Reino Unido, el <em lang="en">ground floor</em> es la planta baja.
        </>
      ),
    },
    {
      wrong: 'Is very quiet.',
      right: "It's very quiet.",
      why: (
        <>
          Hace falta <em lang="en">it</em>, aunque en español no digas nada.
        </>
      ),
    },
    {
      wrong: 'The salon is big.',
      right: 'The living room is big.',
      why: (
        <>
          <em lang="en">Salon</em> suele ser un salón de belleza.
        </>
      ),
    },
  ],
  dialogue: [
    ['Marcos', "Hi! Is the room still free?"],
    ['Holly', "Yes, it is! It's a big room with a double bed."],
    ['Marcos', 'Great. Is there a desk?'],
    ['Holly', "Yes, there is. It's next to the window."],
    ['Marcos', 'How many people live there?'],
    ['Holly', "Two. There are three bedrooms and two bathrooms."],
    ['Marcos', "And where is it?"],
    ['Holly', "It's near the park, on the first floor. It's very quiet."],
  ],
  exercises: [
    ['Di que en tu casa hay tres dormitorios.', ['There are three bedrooms.', 'There are three bedrooms in my house.']],
    ['Di que tu piso está en el cuarto piso y que hay ascensor.', ["My flat is on the fourth floor and there's a lift."]],
    ['Di que tienes una cocina pequeña.', ["I've got a small kitchen.", "There's a small kitchen."]],
    ['Pregunta si hay jardín.', ['Is there a garden?']],
  ],
  mission: {
    title: 'Tu misión: alquilar una habitación',
    text: 'Alquilas una habitación de tu casa y Olivia te llama porque ha visto el anuncio, que no tenía fotos. Cuéntale cómo es la casa para que quiera venir a verla. Puede ser tu casa de verdad o una inventada.',
    goals: [
      'Di qué habitaciones hay en la casa.',
      'Di dos cosas que hay en la habitación que alquilas.',
      'Di dónde está la casa o qué hay cerca.',
      'Hazle a Olivia al menos dos preguntas: por ejemplo, sobre su trabajo o cuándo puede venir.',
    ],
  },
  script: beginnerScript({
    id: 'home',
    scene:
      "You are Olivia. You're looking for a room and you're phoning me about mine: I put up an advert without photos. You're a nurse, you've got a bike, and you can visit on Saturday morning. You want to know what the home and the room are like.",
    play: [
      'Say you saw my advert and ask me to tell you about the flat or house. Then ask about the room and about the area, one question at a time.',
      "If I only say one thing, show interest and ask what else there is.",
      "Don't talk about your job, your bike or when you can visit unless I ask. If I haven't asked you anything after five turns, say: \"And do you want to know anything about me?\"",
    ],
    expressions,
    goals: [
      'I said what rooms there are.',
      "I said two things that are in the room I'm renting.",
      'I said where the home is or what is near it.',
      'I asked you at least two questions.',
    ],
  }),
  variations: [
    "You are Ravi, a student, not Olivia. You need a desk and a quiet place, because you study at night. If I haven't mentioned a desk or the noise, ask about them. You can visit this evening.",
    'You have a big, friendly dog called Biscuit. Mention it only when I ask you something, or just before the end, and ask if there is a garden or a park near the house.',
    "It's a bad line: twice during the call, say you didn't hear the last thing I said and ask me to say it again. You're a cook and you can visit on Sunday afternoon.",
  ],
};
