import type { Lesson } from './types';

/** Complaining at a hotel, for Spanish speakers (B1–B2, British English). */
export const hotel: Lesson = {
  language: 'es',
  idea: {
    title: 'Suavizar no es ceder',
    text: (
      <>
        En inglés, <em lang="en">I want another room</em> suena a orden. Lo habitual es suavizar la queja y convertir la
        petición en pregunta. Puedes ser muy amable y seguir pidiendo lo mismo, en cuatro pasos:
      </>
    ),
    steps: [
      ['Abre:', "Hi, I'm in room 12. I'm afraid there's a problem with…"],
      ['Explica cómo te afecta:', "The heating isn't working and it's freezing in there."],
      ['Pide algo concreto:', 'Would it be possible to…?'],
      ['Insiste o cierra:', "I appreciate that, but I'd rather…"],
    ],
  },
  expressions: [
    ["I'm afraid (that)…", 'me temo que…', "I'm afraid the key card doesn't work."],
    ["isn't working", 'no funciona', "The Wi-Fi isn't working in my room."],
    ['keep someone up', 'no dejar dormir a alguien', 'The music kept me up until three.'],
    ['run out of', 'quedarse sin', "We've run out of towels."],
    ['look into it', 'mirar qué pasa', 'Could someone look into it, please?'],
    ['sort it out', 'solucionarlo', 'How long will it take to sort it out?'],
    ['Would it be possible to…?', '¿sería posible…?', 'Would it be possible to check out later?'],
    ['I was told (that)…', 'me dijeron que…', 'I was told the room had a sea view.'],
    ['I appreciate that, but…', 'se lo agradezco, pero…', "I appreciate that, but I can't wait until tomorrow."],
    ["I'd rather…", 'preferiría…', "I'd rather change rooms than wait."],
  ],
  mistakes: [
    {
      wrong: "The shower doesn't function.",
      right: "The shower isn't working.",
      why: (
        <>
          <em lang="en">Function</em> existe, pero suena a manual técnico.
        </>
      ),
    },
    {
      wrong: 'There is many noise.',
      right: "There's a lot of noise.",
      why: (
        <>
          <em lang="en">Noise</em> es incontable aquí. También: <em lang="en">It's really noisy.</em>
        </>
      ),
    },
    {
      wrong: 'I am without hot water since yesterday.',
      right: "I haven't had hot water since yesterday.",
      why: (
        <>
          Con <em lang="en">since</em>, algo que empezó antes y sigue va en <em lang="en">present perfect</em>.
        </>
      ),
    },
    {
      wrong: 'They said me that breakfast was included.',
      right: 'They told me breakfast was included.',
      why: (
        <>
          <em lang="en">Say</em> no lleva la persona detrás; <em lang="en">tell</em>, sí.
        </>
      ),
    },
    {
      wrong: 'Can you change me the room?',
      right: 'Could you move me to another room?',
      why: 'En inglés te cambian a ti, no «te cambian la habitación».',
    },
    {
      wrong: 'I want to put a complaint.',
      right: "I'd like to make a complaint.",
      why: (
        <>
          Las quejas se «hacen»: <em lang="en">make a complaint</em>.
        </>
      ),
    },
  ],
  dialogue: [
    ['Clienta', "Hi, I'm in room 207. I'm afraid there's a problem with the shower. I haven't had any hot water since this morning."],
    ['Recepción', "Oh, I'm sorry about that. I'll ask someone to look into it."],
    ['Clienta', "Thank you. Do you know how long it'll take to sort it out?"],
    ['Recepción', 'It should be fixed by tomorrow morning.'],
    ['Clienta', "I appreciate that, but I've got a dinner tonight. Would it be possible to use a shower in another room?"],
    ['Recepción', 'Of course. Room 210 is free. Shall I get you the key?'],
    ['Clienta', 'That would be great, thank you.'],
  ],
  exercises: [
    ['Se os han acabado las toallas. Pide más.', ["We've run out of towels. Would it be possible to get some more?"]],
    [
      'Al reservar te dijeron que el desayuno estaba incluido, y ahora te lo cobran.',
      ['I was told breakfast was included.', 'They told me breakfast was included.'],
    ],
    ['Llevas sin wifi desde ayer.', ["The Wi-Fi hasn't been working since yesterday.", "I haven't had Wi-Fi since yesterday."]],
    [
      'Te ofrecen arreglarlo mañana. Agradécelo y di que prefieres cambiar de habitación hoy.',
      ["I appreciate that, but I'd rather change rooms today."],
    ],
  ],
  mission: {
    title: 'Tu misión: otra habitación esta noche',
    text: 'Son las once. En la 304 el aire acondicionado no funciona, el bar de abajo no te deja dormir y mañana tienes una reunión a las ocho. La primera solución que te ofrezcan no será suficiente.',
    goals: [
      'Explica los dos problemas.',
      'Rechaza la primera oferta con educación.',
      'Pide otra habitación y consíguela.',
      'Usa al menos tres expresiones de la lección.',
    ],
  },
  script: `Let's do a role-play so I can practise spoken English. I'm a Spanish speaker, around B1–B2.

THE SCENE
You are the night receptionist at a hotel. I'm the guest in room 304. It's 11 pm. My air conditioning isn't working, the bar downstairs is keeping me awake, and I have a meeting at 8 am. My goal is to get a different room tonight.

HOW TO PLAY IT
- Stay in character. Be friendly, speak natural British English, and say one to three short sentences per turn. We may be using voice, so no lists or formatting. Don't call me sir or madam.
- Start by greeting me and asking how you can help. Don't mention my problems: I have to explain them.
- If I mention only one problem, ask if there's anything else.
- Your first offer must not be good enough: a fan and earplugs, with a technician tomorrow. If I accept it, ask if I'm sure I'll sleep well; if I accept it again, end the scene there.
- Give me another room only when I have turned that offer down and asked for one. If I sound rude, stay polite and hesitate a little more.
- When you give me the new room, stop there and wait for my reply, so I can thank you and say goodbye. The scene ends after that, or whenever I ask to stop.

HELPING ME
- Don't correct me during the scene, unless you really can't understand me.
- If I get stuck, use a Spanish word or ask how to say something, step out for one sentence: give me the English with a short Spanish explanation, then go straight back to the scene.

EXPRESSIONS I'M LEARNING
I'm afraid… / isn't working / keep someone up / run out of / look into it / sort it out / Would it be possible to…? / I was told… / I appreciate that, but… / I'd rather…
Don't read this list to me and don't tell me which one to use.

AFTER THE SCENE
Step out of character and tell me, briefly and in Spanish, with the examples in English:
1. Whether I did each of these: explained both problems, turned down the first offer, asked politely for another room, used at least three of the expressions (say which).
2. The two or three mistakes that matter most: what I said and the natural way to say it.
Then ask if I want to try again with a more difficult receptionist.

IF YOU HAVE THE LACUNA TOOLS
- This scene comes first: bring in other practice words only if they fit it naturally.
- Save with add_word only what I was missing: what I asked for, said in Spanish or got wrong. Never save the whole list above.
- If I used an expression that was already in my deck, record it with review_word (use search_words after the scene to check).
- Record the result with record_lesson: lesson "hotel" and how many of the four goals in point 1 I really met. Be honest: a goal I only half met doesn't count.
- Do this without talking about it, and tell me what you saved and whether I passed as part of the final feedback.
If you don't have them, finish with a short list of the expressions I was missing, with their Spanish translation.`,
  variations: [
    "The hotel is almost full. The only room you have is smaller and on the ground floor: say so honestly when I ask for another room, and let me decide or ask for something in return.",
    "Before your first offer, ask me to prove it: say the last guest in 304 had no complaints, politely, so that I have to explain the problem again more clearly.",
    "You can't decide on your own: when I ask for another room, say you need to ask your manager and want one good reason to give her. Once I give you one, come back with the new room.",
  ],
};
