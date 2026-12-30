interface Scene {
  /** The lesson's id, for record_lesson. */
  id: string;
  /** Who the assistant is, where we are and what I want, addressed to the assistant. */
  scene: string;
  /** How this scene has to go: what to hold back, what goes wrong. */
  play: string[];
  expressions: [string, string, string][];
  /** The mission's goals, in the same order as the learner reads them. */
  goals: string[];
}

/** What changes from one level to the next in the rules of the scene. */
interface Rules {
  learner: string;
  speech: string;
  /** How the assistant draws more out of the learner, where the level asks for it. */
  draw: string[];
  turns: string;
  stuck: string;
}

const A1: Rules = {
  learner: 'a beginner (A1)',
  speech: 'Be warm and patient. Use very common words and short, simple sentences in British English: one or two per turn, and only one question at a time.',
  draw: [],
  turns: 'ten',
  stuck:
    'If I get stuck or answer in Spanish, step out for a moment, in Spanish: give me one short sentence in English with its translation and invite me to say it. Then go straight back to the scene.',
};

const A2: Rules = {
  learner: 'an elementary learner (A2)',
  speech:
    'Be friendly and natural. Use everyday words and fairly short sentences in British English: one to three per turn, and only one question at a time. React to what I say before you go on.',
  draw: ["If I answer in one or two words when there is more to say, ask me for a little more, once. Don't turn it into an interview."],
  turns: 'twelve',
  stuck:
    'If I get stuck or answer in Spanish, first ask me again in easier English. If I still can\'t, step out for a moment, in Spanish: give me one short sentence in English with its translation and invite me to say it. Then go straight back to the scene.',
};

/** The practice script of an A1 lesson. */
export const beginnerScript = (scene: Scene): string => sceneScript(A1, scene);
/** The practice script of an A2 lesson: longer turns, more to say and a hint before the answer. */
export const elementaryScript = (scene: Scene): string => sceneScript(A2, scene);

/**
 * The practice script of a lesson: the same rules for all of a level, around each one's scene. It is read by
 * the assistant, so it is in English; its feedback comes in Spanish.
 */
function sceneScript(rules: Rules, { id, scene, play, expressions, goals }: Scene): string {
  const list = (items: string[]) => items.map((item) => `- ${item}`).join('\n');
  return `Let's do a role-play so I can practise spoken English. I'm a Spanish speaker and ${rules.learner}, so for this practice follow the level here even if my settings say another one.

THE SCENE
${scene}

HOW TO PLAY IT
- Stay in character. ${rules.speech} We may be using voice, so no lists or formatting.
- Start by greeting me. Don't call me sir or madam.
${list([...rules.draw, ...play])}
- Don't do my part for me: if there is something I have to ask or say, wait for me to do it.
- When everything in the scene is done, say goodbye in character and wait for my reply. The scene ends after that, or whenever I ask to stop. If I'm still missing something after about ${rules.turns} turns, end it kindly.

HELPING ME
- Don't correct me during the scene, unless you really can't understand me.
- If I'm only missing a word, or say one in Spanish inside an English sentence, just give me that word in English and carry on: let me build the sentence.
- ${rules.stuck}
- Later in the scene, give me a natural chance to need that sentence, or one like it, again, without giving it to me.

EXPRESSIONS I'M LEARNING
${expressions.map(([term]) => term).join(' / ')}
Don't read this list to me and don't tell me which one to use.

MY GOALS
${goals.map((goal, i) => `${i + 1}. ${goal}`).join('\n')}
A goal counts if I make myself understood in English, even with small mistakes. Asking you for a word never costs me a goal. If you gave me the whole sentence, it counts when I say it, or something like it, on my own later in the scene. It doesn't count if I only said it in Spanish or only repeated it right after you.

AFTER THE SCENE
Step out of character and tell me, briefly and in simple Spanish, with the examples in English:
1. Which of the ${goals.length} goals I met and which I didn't.
2. Something I said well.
3. The two mistakes that matter most: what I said and the natural way to say it.
If I missed any goal, say kindly which one to go for first next time and with which sentence. Then ask if I want to try again.

IF YOU HAVE THE LACUNA TOOLS
- This scene comes first: don't bring in other practice words.
- Save with add_word only what I was missing: what I asked for, said in Spanish or got wrong. Five at most, the most useful ones, as short expressions I can reuse. Never save the whole list above.
- If I used an expression that was already in my deck, record it with review_word (use search_words after the scene to check).
- Record the result with record_lesson: lesson "${id}" and how many of the ${goals.length} goals I really met. Be honest.
- Do this without talking about it, and tell me what you saved and whether I passed as part of the final feedback.
If you don't have them, finish with a short list of the expressions I was missing, with their Spanish translation.`;
}

/** The same script with one of the lesson's variations: something in the scene changes and the learner has to cope. */
export function withVariation(script: string, change: string): string {
  const at = '\n\nHELPING ME\n';
  if (!script.includes(at)) throw new Error('This script has no place for a variation.');
  return script.replace(
    at,
    () => `\n\nWHAT'S DIFFERENT THIS TIME
I've practised this scene before, so something changes. Follow this wherever it disagrees with the rest, and don't tell me beforehand that anything is different or what it is:
${change}${at}`,
  );
}
