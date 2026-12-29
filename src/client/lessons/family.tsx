import { beginnerScript } from './script';
import type { Lesson } from './types';

const expressions: Lesson['expressions'] = [
  ["I've got…", 'tengo…', "I've got two brothers."],
  ['Have you got any…?', '¿tienes…?', 'Have you got any children?'],
  ['my parents', 'mis padres', 'My parents live in Sevilla.'],
  ['husband / wife', 'marido / mujer', "My wife's name is Clara."],
  ['son / daughter', 'hijo / hija', 'My son is five.'],
  ['older / younger', 'mayor / menor', 'I have an older sister.'],
  ["What's his / her name?", '¿cómo se llama?', "You've got a dog! What's his name?"],
  ['He works / She works', 'él / ella trabaja', 'She works in a hotel.'],
  ['They live in…', 'viven en…', 'They live in a small town.'],
  ['This is my…', 'este es mi…', 'This is my cousin, Leo.'],
];

/** Talking about your family, for Spanish speakers (A1). */
export const family: Lesson = {
  language: 'es',
  idea: {
    title: '«De» se dice con ’s',
    text: (
      <>
        «El marido de mi hermana» empieza por la hermana: <em lang="en">my sister's husband</em>. Y al hablar de otra
        persona, ojo con el verbo: <em lang="en">she works, he lives</em>. Cuenta poco a poco:
      </>
    ),
    steps: [
      ['Di a quién tienes:', "I've got a brother and a sister."],
      ['Presenta a alguien:', "My brother's name is Hugo. He's 25."],
      ['Da un detalle:', 'He works in a bank and lives in Bilbao.'],
      ['Pregunta tú:', 'And you? Have you got any brothers or sisters?'],
    ],
  },
  expressions,
  mistakes: [
    {
      wrong: 'My fathers live in Sevilla.',
      right: 'My parents live in Sevilla.',
      why: (
        <>
          <em lang="en">Father</em> es solo el padre. Los dos juntos son <em lang="en">parents</em>.
        </>
      ),
    },
    {
      wrong: 'I have two sons, a boy and a girl.',
      right: "I've got two children, a boy and a girl.",
      why: (
        <>
          <em lang="en">Sons</em> son solo chicos. Para hijos e hijas, <em lang="en">children</em>.
        </>
      ),
    },
    {
      wrong: 'The husband of my sister.',
      right: "My sister's husband.",
      why: (
        <>
          Con personas, primero de quién y luego <em lang="en">'s</em>.
        </>
      ),
    },
    {
      wrong: 'My mother she works in a school.',
      right: 'My mother works in a school.',
      why: (
        <>
          Si ya has dicho quién, no repitas <em lang="en">she</em>.
        </>
      ),
    },
    {
      wrong: 'Has you children?',
      right: 'Have you got any children?',
      why: (
        <>
          Con <em lang="en">you</em> es <em lang="en">have</em>. También vale <em lang="en">Do you have any children?</em>
        </>
      ),
    },
  ],
  dialogue: [
    ['Jack', 'Is this your family?'],
    ['Carmen', "Yes! This is my husband, Raúl, and this is my daughter, Sofía."],
    ['Jack', "She's lovely! How old is she?"],
    ['Carmen', "She's seven. Have you got any children?"],
    ['Jack', "No, but I've got three nephews: my brother's sons."],
    ['Carmen', 'Three! Where do they live?'],
    ['Jack', 'In Bristol, near my parents.'],
  ],
  exercises: [
    ['Di que tienes una hermana mayor.', ["I've got an older sister.", 'I have an older sister.']],
    ['Di cómo se llama tu hermana y dónde trabaja.', ["My sister's name is Eva. She works in a shop."]],
    ['Di «el hijo de mi hermano».', ["My brother's son."]],
    ['Pregúntale a alguien si tiene hermanos.', ['Have you got any brothers or sisters?', 'Do you have any brothers or sisters?']],
  ],
  mission: {
    title: 'Tu misión: hablar de la familia con Grace',
    text: 'Es la hora de comer en el trabajo y Grace, una compañera, te enseña una foto de su hija. Habla con ella de vuestras familias. Puedes contar la verdad o inventarte la familia que quieras.',
    goals: [
      'Di quién hay en tu familia: al menos dos personas.',
      'Di cómo se llama una de ellas y su edad.',
      'Cuenta dónde vive o en qué trabaja alguien.',
      'Hazle a Grace al menos dos preguntas sobre su familia.',
    ],
  },
  script: beginnerScript({
    id: 'family',
    scene:
      "You are Grace, a colleague, on a lunch break at work. You're showing me a photo of your daughter. She's called Lily and she's six. Your husband is Paul, a cook. You have a brother in Canada, and your parents live in Leeds. We're getting to know each other by talking about our families.",
    play: [
      'Start with the photo: say only "Look, this is my daughter!" and ask if I have a big family.',
      "Then ask about one person I mention: their name, age, where they live or what they do, one question at a time. Whatever my family is like is fine; if I don't want to talk about someone, change to someone else.",
      "Say more about your own family only when I ask. If I haven't asked you anything after five turns, say something like: \"And my family… well, it's small.\" and wait.",
    ],
    expressions,
    goals: [
      'I said who is in my family: at least two people.',
      "I said one person's name and age.",
      'I said where someone lives or what they do.',
      'I asked you at least two questions about your family.',
    ],
  }),
  variations: [
    "You are Arthur, an older neighbour, not Grace, and we're sitting on a bench outside our building. You're showing me a photo of your grandson Max, who is ten. You have four children and seven grandchildren, and your wife is called Rose. Start with \"Look, this is my grandson!\"",
    "Halfway through, say back one thing I told you about my family but get it wrong (a name, an age or a place), and carry on as if it were right, so that I have to correct you.",
    "You are Grace, but you haven't got a photo: you're writing a birthday card for your brother's wife, Anna, and you don't know what present to buy her. Start with that, ask about birthdays in my family, and ask me for one idea for a present.",
  ],
};
