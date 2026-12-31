import type { LessonId } from '../../shared/lessons';

/**
 * What each lesson of the roadmap teaches: the grammar its situation needs and the words to say it with.
 * Grammar follows the British Council's A1–A2 and B1–B2 lists, a step at a time; words are everyday spoken
 * ones, in chunks where that is how they are said. A lesson being written starts from its entry here. Written
 * in English in both languages: it is what the learner will say.
 */
export const SYLLABUS: Record<LessonId, { grammar: string[]; words: string[] }> = {
  // A1
  introduce: {
    grammar: ['be: am, is, are', 'a / an', 'my, your, his, her'],
    words: ['name', 'from', 'live', 'work', 'job', 'student', 'family', 'married', 'years old', 'nice to meet you'],
  },
  repair: {
    grammar: ['Questions with do and can', "don't / can't"],
    words: ['sorry', 'understand', 'know', 'mean', 'say', 'again', 'slowly', 'word', 'help', 'how do you say…?'],
  },
  numbers: {
    grammar: ['How much…? What time…?', 'on + day, at + time', 'Ordinals for dates: first, second, third'],
    words: ['half past', 'quarter to', 'pounds', 'thirteen / thirty', 'phone number', 'Monday', 'today', 'tomorrow', 'open', 'closed'],
  },
  family: {
    grammar: ['have got', "Possessive 's", 'he works, she lives'],
    words: ['parents', 'brother', 'sister', 'husband', 'wife', 'son', 'daughter', 'children', 'older', 'younger'],
  },
  routine: {
    grammar: ['Present simple', 'at, in, on for time', 'always, usually, sometimes, never'],
    words: ['get up', 'have breakfast', 'go to work', 'start', 'finish', 'get home', 'every day', 'early', 'late', 'at the weekend'],
  },
  cafe: {
    grammar: ["I'd like…, can I have…?", 'a, some, any', 'How much…?'],
    words: ['coffee', 'water', 'something to eat', 'with', 'without', 'hot', 'cold', 'to take away', 'anything else', 'pay by card'],
  },
  groceries: {
    grammar: ['How much / how many', 'this, that, these, those', 'a kilo of, a bottle of'],
    words: ['egg', 'bread', 'potato', 'fruit', 'half a kilo', 'the red ones', 'bag', 'fresh', 'need', 'enough'],
  },
  home: {
    grammar: ['there is / there are', 'Adjectives before nouns', 'on the second floor, next to, near'],
    words: ['flat', 'kitchen', 'bathroom', 'bedroom', 'living room', 'bed', 'window', 'garden', 'quiet', 'rent'],
  },
  directions: {
    grammar: ['there is / there are', 'in, on, at, next to, opposite', 'Imperatives: go, turn, take'],
    words: ['where', 'near', 'far', 'left', 'right', 'straight on', 'street', 'station', 'corner', 'get to'],
  },
  tastes: {
    grammar: ['like, love, hate + -ing', 'Object pronouns: it, them, him, her', 'Short answers: yes, I do'],
    words: ['music', 'film', 'food', 'play', 'watch', 'listen to', 'favourite', 'free time', 'friend', 'me too'],
  },
  abilities: {
    grammar: ["can / can't", 'very well, quite well, a little', "I'm good at…"],
    words: ['swim', 'drive', 'cook', 'sing', 'play', 'speak', 'use a computer', 'help with', 'learn', 'try'],
  },
  now: {
    grammar: ['Present continuous', 'Present continuous or present simple', "It's raining, it's cold"],
    words: ['wait for', 'look for', 'wear', 'sit', 'stand', 'hold', 'jacket', 'over there', 'next to me', "I'm coming"],
  },
  // A2
  weekend: {
    grammar: ['Past simple, regular and irregular', 'did in questions and negatives'],
    words: ['went', 'had', 'saw', 'met', 'stayed in', 'last night', 'ago', 'then', 'after that', 'have a good time'],
  },
  restaurant: {
    grammar: ["I'll have… to order", 'some, any, no', "What's in it?"],
    words: ['starter', 'main course', 'dessert', 'bill', 'order', 'allergic to', 'recommend', 'come with', 'mistake', 'nuts'],
  },
  shopping: {
    grammar: ['Comparatives', 'too / enough', 'this, that, these, those'],
    words: ['try on', 'size', 'fit', 'cheap', 'expensive', 'smaller', 'another one', 'just looking', 'receipt', 'take it back'],
  },
  plans: {
    grammar: ['be going to', 'Present continuous for plans', "let's, shall we, how about + -ing"],
    words: ['meet up', 'free', 'busy', 'tonight', 'tomorrow', 'later', 'sounds good', "I'd love to", 'pick up', 'see you there'],
  },
  phone: {
    grammar: ["will for offers and promises: I'll call back", "I'd like to + verb", 'tell someone something'],
    words: ['speak to', 'leave a message', 'call back', 'hold on', "can't make it", 'change', 'appointment', 'spell', 'surname', "who's calling?"],
  },
  doctor: {
    grammar: ["should / shouldn't", "have to / don't have to", 'have got for symptoms'],
    words: ['hurt', 'feel', 'tired', 'headache', 'cold', 'cough', 'take medicine', 'appointment', 'get better', 'worried'],
  },
  childhood: {
    grammar: ['was / were, there was / there were', "could / couldn't", 'when I was ten'],
    words: ['grow up', 'village', 'primary school', 'play outside', 'be good at', 'be afraid of', 'remember', 'noisy', 'as a child', 'neighbour'],
  },
  trip: {
    grammar: ['Polite requests: could you…?', 'Infinitive of purpose: to visit, to see', 'Prepositions of movement'],
    words: ['ticket', 'return', 'platform', 'leave', 'arrive', 'miss', 'change trains', 'delayed', 'get on', 'get off'],
  },
  sightseeing: {
    grammar: ['Superlatives: the oldest, the most famous', 'the best, the worst', 'How long does it take to…?'],
    words: ['castle', 'museum', 'view', 'guided tour', 'book', 'on foot', 'close', 'free', 'old town', 'only'],
  },
  lost: {
    grammar: ['mine, yours, his, hers', "it's made of, it's got", 'Past simple: I lost, I left'],
    words: ['lose', 'leave', 'find', 'backpack', 'pocket', 'inside', 'leather', 'wallet', 'umbrella', 'the one with'],
  },
  people: {
    grammar: ['as … as, not as … as', 'Adjectives in -ed and -ing', "What's he like?"],
    words: ['tall', 'kind', 'funny', 'quiet', 'boring', 'interested in', 'get on with', 'look like', 'best friend', 'both'],
  },
  job: {
    grammar: ["must / mustn't", 'Do I have to…? Can I…?', "don't have to"],
    words: ['first day', 'new here', 'uniform', 'have a break', 'on time', 'rule', 'customer', 'lock', 'borrow', 'show'],
  },
  // B1
  experiences: {
    grammar: ['Present perfect with ever, never, just, already, yet', 'Present perfect or past simple'],
    words: ['have been to', 'try', 'abroad', 'the best thing', 'once', 'twice', 'recently', 'so far', 'be worth it', 'end up'],
  },
  hotel: {
    grammar: ['Polite requests: would it be possible to…?', 'Present perfect with since and for', 'say / tell'],
    words: ["isn't working", 'keep someone up', 'run out of', 'look into it', 'sort it out', "I'm afraid…", 'I was told…', 'I appreciate that, but…', "I'd rather…"],
  },
  story: {
    grammar: ['Past continuous and past simple', 'Past perfect', 'so / such'],
    words: ['while', 'suddenly', 'by the time', 'realise', 'turn out', 'happen', 'luckily', 'in the end', 'you know', "you won't believe it"],
  },
  advice: {
    grammar: ['First and second conditional', 'If I were you…', 'should, ought to, had better'],
    words: ['figure out', 'give up', 'deal with', 'be worth it', 'instead', 'make a decision', 'take your time', 'what if…?', 'might', 'at least'],
  },
  opinion: {
    grammar: ['although, even though, despite', 'Modifying comparatives: much better, a bit cheaper', 'Question tags'],
    words: ['I think', 'I agree', 'it depends', 'to be honest', 'the thing is', 'actually', 'point', 'reason', "I'm not sure about", 'make sense'],
  },
  interview: {
    grammar: ['Present perfect simple and continuous', 'could, was able to, managed to', 'be used to + -ing'],
    words: ['experience', 'be in charge of', 'team', 'skill', 'improve', 'be good at', 'work under pressure', 'look for', 'look forward to', 'available'],
  },
  // B2
  negotiate: {
    grammar: ['Conditionals with unless, as long as, provided', 'must, have to, be allowed to', 'Second conditional for offers'],
    words: ['deal', 'afford', 'budget', 'deadline', 'meet halfway', 'come up with', 'rule out', 'settle for', 'in return', 'work something out'],
  },
  news: {
    grammar: ['Reported speech: statements and questions', 'Reporting verbs: suggest, admit, promise', 'be supposed to'],
    words: ['apparently', 'according to', 'find out', 'hear about', 'bring up', 'point out', 'claim', 'deny', 'it turns out', 'keep it to yourself'],
  },
  guesses: {
    grammar: ["must, might, can't for the present", "must have, might have, can't have", 'look, seem, sound + as if'],
    words: ['probably', 'definitely', 'chances are', 'I bet', 'I wonder', 'no wonder', 'guess', 'make up', 'on purpose', 'there must be'],
  },
  regrets: {
    grammar: ['Third and mixed conditionals', 'I wish / if only', 'should have, could have'],
    words: ['regret', 'miss out on', 'looking back', 'learn from', 'mistake', 'make the most of', 'it was my fault', 'no point in', 'next time', 'get over it'],
  },
  presentation: {
    grammar: ['Passives', 'Relative clauses, defining and non-defining', 'Future continuous and future perfect'],
    words: ['go over', 'move on to', 'as you can see', 'key', 'result', 'carry out', 'lead to', 'in other words', 'to sum up', 'any questions'],
  },
  debate: {
    grammar: ['whereas, however, on the other hand', 'Third conditional and passives in arguments', 'Emphasis: what matters is…'],
    words: ['issue', 'evidence', 'tend to', 'take into account', 'I see your point, but', 'convince', 'back up', 'be against', 'in the long run', 'let me finish'],
  },
};
