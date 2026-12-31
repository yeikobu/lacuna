// Every word the app shows, in English (British spelling: "practise" the verb, "practice" the noun). The
// type makes it match the Spanish catalogue (es.tsx) key for key.

import { READY, type LessonLevel, type ReadyLesson } from '../../shared/lessons';
import type { ReactNode } from 'react';
import { KIND_LABELS, STATUS_LABELS } from '../../shared/labels';
import type { Messages } from './es';
import { formats, startOfDay, DAY } from './format';

const p = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
const fmt = formats('en');

export const en: Messages = {
  locale: 'en',
  fmt,
  number: (n) => n.toLocaleString('en-GB'),
  percent: (n) => `${n}%`,

  /** "now", "in 10 min", "tomorrow", "in 4 days", "in 2 months". */
  relative(now, at) {
    const minutes = Math.round((at - now) / 60_000);
    if (minutes <= 0) return 'now';
    if (minutes < 60) return `in ${minutes} min`;
    const hours = Math.round(minutes / 60);
    if (hours < 24) return `in ${hours} h`;
    const days = Math.round(hours / 24);
    if (days < 60) return days === 1 ? 'tomorrow' : `in ${days} days`;
    const months = Math.round(days / 30);
    return `in ${p(months, 'month', 'months')}`;
  },
  /** "today", "yesterday", "3 days ago", or the date beyond a month. */
  ago(now, at) {
    const days = Math.round((startOfDay(now) - startOfDay(at)) / DAY);
    if (days <= 0) return 'today';
    if (days === 1) return 'yesterday';
    if (days < 31) return `${days} days ago`;
    return fmt.short.format(at);
  },

  common: {
    cancel: 'Cancel',
    saving: 'Saving…',
    saveChanges: 'Save changes',
    close: 'Close',
    admin: 'Administrator',
    logout: 'Sign out',
    brandHome: 'Lacuna, home',
    darkMode: 'Dark mode',
    copy: 'Copy',
    copied: 'Copied',
  },

  routes: {
    inicio: 'Home',
    lecciones: 'Lessons',
    palabras: 'Words',
    progreso: 'Progress',
    conectar: 'Connect assistant',
    ajustes: 'Settings',
    uso: 'Usage',
  },

  app: {
    loadFailed: "Couldn't load your data. Try again.",
    retry: 'Try again',
    welcomeTitle: 'Welcome to Lacuna',
    welcomeSub: 'Three questions so your AI assistant adapts to you. You can change them any time in Settings.',
    start: 'Get started',
  },

  login: {
    sub: 'Sign in to see your progress.',
    cookieDropped: "The password is right, but the browser didn't keep the session. Check that it accepts cookies from this site.",
    wrongPassword: 'Wrong password.',
    tooManyAttempts: 'Too many attempts. Wait a minute and try again.',
    failed: "Couldn't sign in. Try again.",
    google: 'Continue with Google',
    passwordSummary: 'Sign in with the administrator password',
    password: 'Password',
    signingIn: 'Signing in…',
    signIn: 'Sign in',
  },

  shell: {
    skip: 'Skip to content',
    sections: 'Sections',
    practiceToday: "Today's practice",
    due: (n) => `${p(n, 'word', 'words')} to review`,
    footer: (source: ReactNode, author: ReactNode): ReactNode => (
      <>
        Lacuna is free software (AGPL-3.0) · {source} · Made with care by {author}
      </>
    ),
    sourceCode: 'Source code',
    support: 'Support on Ko-fi',
    supportUrl: 'https://ko-fi.com/yeikobu',
  },

  usage: {
    sub: "Figures for all of Lacuna, only for you as the administrator. Nobody's data: just counts, by day in your time zone.",
    loadFailed: "Couldn't load the figures. Try again.",
    users: 'Users',
    active7: 'Active, 7 days',
    words: 'Words saved',
    reviews: 'Reviews',
    activeTitle: 'Active users per day',
    activeSub: 'Saved or reviewed at least one word. Last 30 days.',
    activeUnit: ['user', 'users'],
    newUsers: 'New users',
    wordsTitle: 'Words saved and reviews per day',
    wordsSeries: 'Saved',
    reviewsSeries: 'Reviews',
    settingsRow: 'Active users, words and reviews across Lacuna. Only you see it.',
    open: 'See usage',
  },

  legal: {
    privacy: 'Privacy',
    terms: 'Terms of use',
    privacyPath: '/en/privacy',
    termsPath: '/en/terms',
    accept: (terms, privacy) => (
      <>
        By getting started you accept the {terms} and the {privacy}.
      </>
    ),
    termsLink: 'terms of use',
    privacyLink: 'privacy policy',
  },

  copyPhrase: { idle: 'Copy phrase', copied: 'Phrase copied', failed: 'Copy it by hand' },

  lessons: {
    sub: "Situations to practise speaking with your AI assistant, from A1 to B2. Do them again with a surprise and they won't go the same way.",
    connectTitle: "Connect Lacuna to save what you couldn't say",
    connectText:
      "You can practise without connecting it, but then nothing is saved in Words or comes back in your reviews. You only connect it once.",
    connectButton: 'See how to connect it',
    all: 'All lessons',
    expressions: "Expressions you'll use",
    mistakes: 'Common mistakes for Spanish speakers',
    dialogue: 'How it sounds',
    exercises: 'Warm up before you speak',
    exercisesHint: 'Say it out loud before you open the answer. More than one way is right.',
    grammar: 'Grammar',
    words: 'Words and expressions',
    passedOf: (n: number, total: number) => `${n} of ${total}`,
    passedCount: (n: number) => `${n} passed`,
    level: 'Level',
    next: { label: 'Go on here', start: 'Start the lesson', goOn: 'Go on with the lesson', retry: 'Do the lesson again' },
    result: {
      passed: 'Lesson passed',
      missing: (n: number) => (n === 1 ? 'You were one goal short of passing' : `You were ${n} goals short of passing`),
      again: 'Do it again to pass.',
      level: (n: number, total: number, level: LessonLevel) => `You've passed ${n} of ${total} ${level} lessons.`,
      next: (title: string) => `Next: ${title}`,
      surprise: 'Do it again with a surprise',
    },
    status: { todo: 'Not started', studying: 'Studying', retry: 'Try again', passed: 'Passed', soon: 'In preparation' },
    levels: {
      A1: { name: 'Beginner', goal: 'You introduce yourself, ask for what you need and get by.' },
      A2: { name: 'Elementary', goal: 'You say what you did, make plans and deal with everyday errands.' },
      B1: { name: 'Intermediate', goal: 'You hold a conversation, tell stories and give your opinion.' },
      B2: { name: 'Upper intermediate', goal: 'You argue your case, add nuance and feel at ease at work.' },
    },
    levelLine: (level: LessonLevel) => `Level ${level}. Written in Spanish.`,
    goalsMet: (n: number, lesson: ReadyLesson) => `${n} of ${READY[lesson].goals} goals`,
    howToPass: (goals: number) =>
      `You pass by meeting all ${goals} goals in one practice. With Lacuna connected, your assistant records it at the end.`,
    retryNote: (n: number, goals: number) => `Your best practice: ${n} of ${goals} goals. Do it again to pass.`,
    passedNote: 'You can do it again whenever you like: it stays passed.',
    markPassed: 'Mark as passed',
    unmark: 'Study it again',
    loadFailed: "Couldn't load or save how your lessons are going. Try again.",
    list: {
      introduce: {
        title: 'Introducing yourself',
        goal: "Say who you are, where you're from and what you do.",
      },
      repair: {
        title: "Asking for help when you don't understand",
        goal: 'Ask people to repeat, to slow down or how to say something.',
      },
      numbers: {
        title: 'Understanding numbers, prices and times',
        goal: 'Book an appointment by phone without mixing up a single number.',
      },
      family: {
        title: 'Talking about your family',
        goal: "Say who's who, what they do and where they live.",
      },
      routine: {
        title: 'Talking about your day',
        goal: 'Say what you do on a normal day, and when.',
      },
      cafe: {
        title: 'Ordering in a café',
        goal: 'Order food and drink, ask the price and pay.',
      },
      groceries: {
        title: 'Doing the shopping',
        goal: 'Ask for amounts, choose and ask the prices.',
      },
      home: {
        title: 'Describing your home',
        goal: "Say what rooms there are, what's in them and where it is.",
      },
      directions: {
        title: 'Asking the way',
        goal: 'Ask where a place is and follow the directions.',
      },
      tastes: {
        title: 'Talking about what you like',
        goal: "Say what you like and ask about someone else's tastes.",
      },
      abilities: {
        title: 'Saying what you can do',
        goal: "Say what you're good at, what you're not, and offer to help.",
      },
      now: {
        title: "Saying what you're doing right now",
        goal: "Describe what's happening now: where you are, what you're wearing and what you can see.",
      },
      weekend: {
        title: 'Talking about your weekend',
        goal: 'Say what you did, who with and how it went.',
      },
      restaurant: {
        title: 'Having dinner at a restaurant',
        goal: 'Ask what is in a dish, order and check the bill.',
      },
      shopping: {
        title: 'Buying clothes',
        goal: 'Ask for another size, compare and decide whether to take it.',
      },
      plans: {
        title: 'Making plans with someone',
        goal: 'Suggest a plan, find a time and confirm it.',
      },
      phone: {
        title: 'Making a phone call',
        goal: 'Change an appointment and leave a message.',
      },
      doctor: {
        title: 'Explaining what hurts',
        goal: 'Describe your symptoms and understand what you have to do.',
      },
      childhood: {
        title: 'Talking about your childhood',
        goal: 'Say where you grew up, what you were like and what you could do.',
      },
      trip: {
        title: 'Sorting out a train journey',
        goal: 'Buy a ticket, ask for the platform and deal with a delay.',
      },
      sightseeing: {
        title: 'Sightseeing',
        goal: 'Ask for the best of a city and plan your day.',
      },
      lost: {
        title: 'Getting back something you lost',
        goal: 'Describe what you lost and prove it is yours.',
      },
      people: {
        title: 'Describing people you know',
        goal: 'Say what someone is like and how you get on.',
      },
      job: {
        title: 'Your first day at work',
        goal: 'Ask what you have to do and what you can do.',
      },
      experiences: {
        title: 'Talking about experiences',
        goal: "Say what you've done in your life and give details when asked.",
      },
      hotel: {
        title: 'Complaining at a hotel',
        goal: "Explain a problem, ask for a solution and don't settle for the first answer.",
      },
      story: {
        title: 'Telling a story',
        goal: 'Set the scene, build it up and finish the story well.',
      },
      advice: {
        title: 'Giving advice',
        goal: 'Listen to a problem, imagine options and recommend one.',
      },
      opinion: {
        title: 'Giving your opinion',
        goal: 'Say what you think, give reasons and answer someone who disagrees.',
      },
      interview: {
        title: 'Doing well in a job interview',
        goal: 'Talk about your experience and back up your skills with examples.',
      },
      negotiate: {
        title: 'Negotiating a deal',
        goal: 'Set conditions, give some ground and close a deal.',
      },
      news: {
        title: 'Passing on what you were told',
        goal: 'Report a conversation and make clear who said what.',
      },
      guesses: {
        title: 'Making guesses',
        goal: "Work out what's going on, or what happened, and say how sure you are.",
      },
      regrets: {
        title: "Talking about what you'd do differently",
        goal: "Describe a decision you'd change and what would have happened.",
      },
      presentation: {
        title: 'Presenting an idea at work',
        goal: 'Structure a short presentation and answer questions.',
      },
      debate: {
        title: 'Defending a point of view',
        goal: "Argue your case, disagree politely and give way when it's fair.",
      },
    },
  },

  practice: {
    how: 'How will you practise it?',
    asTaught: { title: 'As in the lesson', hint: 'The situation you have just read.' },
    surprise: { title: 'With a surprise', hint: "Something changes and you don't know what. For doing it again." },
    open: 'Practise with your assistant',
    which: 'Which assistant will you practise with?',
    otherHint: 'Copy the text and paste it wherever you like',
    other: 'Another one',
    connected: 'Lacuna connected',
    notConnected: 'Lacuna not connected',
    saves: (name: string) => `What you can't say with ${name} will be saved in Words and come back in your reviews.`,
    savesNot: (name: string) => `You can practise, but Lacuna isn't connected to ${name}: what you can't say won't be saved.`,
    needs: "You don't need Lacuna to practise, but you do to save what you can't say: it has to be connected to your assistant.",
    howToConnect: 'How to connect it',
    helpPath: '/en/help#connect',
    start: { Claude: 'Practise with Claude', ChatGPT: 'Practise with ChatGPT', other: 'Copy the script' },
    copied: {
      Claude: 'Script copied. If Claude opens empty, paste it and send it.',
      ChatGPT: 'Script copied. Paste it into ChatGPT and send it.',
      other: 'Script copied. Paste it into your assistant and send it.',
    },
    copyFailed: "Couldn't copy it. Open “See the script” and copy it by hand.",
    seeScript: 'See the script',
    words: {
      copied: {
        Claude: 'Phrase copied. If Claude opens empty, paste it and send it.',
        ChatGPT: 'Phrase copied. Paste it into ChatGPT and send it.',
        other: 'Phrase copied. Paste it into your assistant and send it.',
      },
      copyFailed: (phrase: string) => `Couldn't copy it. Type it into your assistant: ${phrase}`,
    },
    script: 'Practice script',
  },

  home: {
    summary: 'Summary',
    hello: (name) => `Hi, ${name}.`,
    startTitle: 'Connect Lacuna to your AI assistant',
    startText:
      "It's the first step and you only do it once, in Claude, ChatGPT or another assistant that works with MCP. After that, when you talk to it, it saves the words you're missing here.",
    startButton: 'See how to connect it',
    blockedTitle: (name) => `${name ?? 'Your assistant'} is connected but hasn't saved any words yet`,
    blockedText:
      "If you asked it to and nothing shows up, it's most likely the permissions: in voice mode you approve them by tapping the prompt on the screen, or you approve Lacuna for good (in Claude, “Always allow”).",
    blockedButton: 'See how to give permission',
    dueTitle: (n) => `${p(n, 'word', 'words')} to review today`,
    nothingDue: 'Nothing to review right now',
    dueList: 'Words to review',
    more: (n) => `and ${n} more`,
    nextDue: (when) => (when === 'now' ? 'The next review is due now.' : `The next review is ${when}.`),
    noUpcoming: 'No reviews in the next few days.',
    newWaiting: (n) => ` You have ${p(n, 'new word', 'new words')} to start.`,
    say: (phrase) => (
      <>
        Or say it yourself, best in voice mode: <q>{phrase}</q>
      </>
    ),
    latest: 'Latest saved',
    seeAll: 'See all',
  },

  words: {
    csv: 'Download CSV',
    search: 'Search',
    searchPlaceholder: 'Search in English or your language',
    statusFilter: 'Status',
    filters: {
      '': 'All',
      due: 'Due for review',
      new: 'New',
      learning: 'Learning',
      review: 'Learned',
      suspended: 'Paused',
    },
    status: STATUS_LABELS.en,
    kinds: KIND_LABELS.en,
    loadFailed: "Couldn't load the list.",
    truncated: 'Showing the 300 most recent. Use the search to find others.',
    noMatch: 'No words match the filter.',
    empty: 'No words saved yet.',
    editTitle: 'Edit word',
    deleteTitle: 'Delete this word?',
    changeFailed: "Couldn't change it. Try again.",
    deleteText: (term, reps) => (
      <>
        <strong>{term}</strong>
        {reps > 0 ? ` and its ${p(reps, 'review', 'reviews')}` : ''} will be deleted. This can't be undone.
      </>
    ),
    deleteHint: 'If you only want it to stop coming up in practice, pause it instead.',
    deleteFailed: "Couldn't delete it. Try again.",
    deleting: 'Deleting…',
    deleteWord: 'Delete word',
    unpractised: 'Not practised yet',
    others: 'The rest',
    meaning: 'Meaning',
    reviewWhen: (when) => (when === 'now' ? 'Due now' : `Review ${when}`),
    example: 'Example',
    context: 'Context',
    notes: 'Notes',
    reps: (n) => p(n, 'review', 'reviews'),
    lapses: (n) => p(n, 'mistake', 'mistakes'),
    edit: 'Edit',
    pause: 'Pause',
    resume: 'Resume',
    delete: 'Delete',
  },

  editor: {
    fields: {
      term: { label: 'Term', hint: 'The word or expression in English.' },
      meaning: { label: 'Meaning', hint: 'A short definition, in simple English.' },
      translation: { label: 'Translation', hint: 'In your language.' },
      example: { label: 'Example', hint: 'A natural sentence that uses it.' },
      context: { label: 'Context', hint: 'What you wanted to say when it was missing.' },
      notes: { label: 'Notes', hint: 'Pronunciation, register, false friends…' },
    },
    kind: 'Kind',
    noKind: 'No kind',
    duplicate: 'You already have that word saved.',
    gone: 'This word no longer exists: you may have deleted it.',
    failed: "Couldn't save the changes. Try again.",
  },

  progress: {
    standing: 'Where your words stand',
    standingIs: (n, total) => `You've learned ${n} of your ${p(total, 'word', 'words')}`,
    rateIs: (rate) => `You get ${rate} of your reviews right`,
    soonIs: (n) => `${p(n, 'word', 'words')} due in 7 days`,
    hardestIs: (term) => `You keep missing “${term}”`,
    practiseThese: 'Practise these words',
    lessonsPassed: (n, total) => `${n} of ${total} lessons passed`,
    seeLessons: 'See lessons',
    stages: { new: 'New', learning: 'Learning', review: 'Learned' },
    paused: 'Paused',
    noWords: "No words yet. They'll appear here when your assistant saves them during your conversations.",
    perDay: 'Reviews per day',
    last30: 'Last 30 days',
    right: 'Right',
    wrong: 'Wrong',
    perDayLabel: 'Reviews per day, last 30 days',
    upcoming: 'Upcoming reviews',
    upcomingSub: 'Words due each day, next 14 days',
    words: 'Words',
    wordUnit: ['word', 'words'],
    upcomingLabel: 'Words due on each of the next 14 days',
    todayOverdue: 'Today (includes overdue)',
    hardest: 'The ones you find hardest',
    asTable: 'View as a table',
    day: 'Day',
  },

  activity: {
    title: 'Activity',
    streak: (n) => `${p(n, 'day', 'days')} in a row`,
    noStreak: 'Practise today and start a streak',
    today: (reviews, lessons) =>
      `${[reviews > 0 && p(reviews, 'review', 'reviews'), lessons > 0 && p(lessons, 'lesson', 'lessons')].filter(Boolean).join(' and ')} so far today.`,
    notToday: "You haven't practised today yet.",
    seeProgress: 'See progress',
    weekLabel: (n) => `You've practised on ${n} of the last 7 days.`,
    days: ['S', 'M', 'T', 'W', 'T', 'F', 'S'],
    totals: (saved, learned) => `${p(saved, 'word', 'words')} saved · ${learned} learned`,
    rate: (rate) => `${rate} right in 30 days`,
    activeDays: (n) => `You've practised on ${p(n, 'day', 'days')} in the past year.`,
    empty: "Here you'll see the days you practise with your assistant.",
    label: (n) => `Activity calendar: ${p(n, 'day', 'days')} with practice in the past year.`,
    weekdays: ['M', '', 'W', '', 'F', '', 'S'],
    reviewUnit: ['review', 'reviews'],
    lessonUnit: ['lesson', 'lessons'],
    less: 'Less',
    more: 'More',
  },

  settings: {
    claudeTitle: 'How your assistant talks to you',
    saved: 'Saved. Your assistant will use it from the next conversation.',
    autosave: 'Changes save themselves.',
    appTitle: 'The app',
    accountTitle: 'Your account',
    claude: 'AI assistant',
    connected: (names) => `Connected: ${names}. The guide is still here in case you connect another.`,
    notConnected: 'No assistant connected yet.',
    seeGuide: 'See the guide',
    connect: 'Connect assistant',
    language: "Lacuna's language",
    languageSub: "For the menus and text. It doesn't change the language your assistant explains things in.",
    appearance: 'Appearance',
    appearanceSub: 'By default it follows your system. What you choose is remembered in this browser.',
    yourWords: 'Your words',
    yourWordsSub: 'All of them in a CSV file, for Excel, Numbers, Google Sheets or Anki.',
    session: 'Session',
    supportTitle: 'Support Lacuna',
    supportSub: "It's free and ad-free. Donations on Ko-fi help pay for the server.",
    supportButton: 'Support on Ko-fi',
    allData: 'All your data',
    allDataSub: 'Your account, your settings, your words and their reviews, in a JSON file.',
    downloadData: 'Download my data',
    deleteTitle: 'Delete account',
    deleteSub: "Your account and all your words are deleted, and your assistant loses access. This can't be undone.",
    deleteButton: 'Delete account',
  },

  deleteAccount: {
    title: 'Delete your account?',
    text: (words) => (
      <>
        Your account, your settings{words > 0 ? ` and your ${p(words, 'word', 'words')} with their reviews` : ''} will be
        deleted, and your assistant will lose access. This can't be undone.
      </>
    ),
    gentler: (download) => (
      <>
        You can <a href={download} download>download your data</a> first. If you only want a break, just sign out: your
        words will be waiting.
      </>
    ),
    confirm: 'Delete account',
    deleting: 'Deleting…',
    failed: "Couldn't delete the account. Try again.",
    doneTitle: 'Your account has been deleted',
    doneText: "Your words, your reviews and your assistant's access are gone from Lacuna. You can also remove Lacuna from its connectors.",
    home: 'Go to the home page',
  },

  form: {
    levels: {
      beginner: { title: 'Beginner', hint: 'A1–A2 · I understand simple sentences, but find it hard to keep a conversation going.' },
      intermediate: { title: 'Intermediate', hint: "B1–B2 · I get by when I speak, but I'm missing words." },
      advanced: { title: 'Advanced', hint: 'C1–C2 · I speak fluently and want to polish nuance and expressions.' },
    },
    native: 'Your native language',
    nativeHint: 'Your assistant will give you translations and explanations in this language.',
    level: 'Your English level',
    newPerDay: (n) => (
      <>
        New words a day: <strong>{n}</strong>
      </>
    ),
    newPerDayTitle: 'New words a day',
    fewer: 'One fewer',
    more: 'One more',
    newPerDayHint: "Your assistant notes down every word you're missing; this only limits how many it starts practising with you each day.",
    newPerDayValue: (n) => `${p(n, 'new word', 'new words')} a day`,
    failed: "Couldn't save the settings. Try again.",
  },

  connect: {
    sub: 'Add Lacuna to your AI assistant as a connector so it can save and review your words. It works with Claude, ChatGPT and any assistant that connects through MCP.',
    connectedItem: (name, date) => `${name} (since ${date})`,
    connectedList: (list) => `Connected: ${list}. This guide stays here in case you connect another assistant or account.`,
    once: 'You only do it once; after that Lacuna is in that assistant on all your devices.',
    which: 'Which assistant you use',
    other: 'Other',
    where: "Where you'll connect it",
    desktop: 'On a computer',
    mobile: 'On a phone',
    copyTitle: "Copy Lacuna's address",
    address: 'Connector address',
    addTitle: (name) => `Add it to ${name} as a connector`,
    desktopAdd: (settings) => (
      <>
        On <a href={settings}>claude.ai</a> or in the desktop app, open <strong>Plugins</strong> (in older versions,{' '}
        <em>Settings → Connectors</em>), click <strong>Add</strong> and choose <strong>Add custom connector</strong>.
      </>
    ),
    desktopAddAlt: 'Claude\'s "Your plugins" page with the Add menu open and the "Add custom connector" option.',
    desktopUrl: (
      <>
        Paste the address into <strong>Server URL</strong> and click <strong>Continue</strong>. If it asks for a name,
        type <strong>Lacuna</strong>; if OAuth fields appear, leave them empty.
      </>
    ),
    desktopUrlAlt: 'The "Add custom connector" dialog with https://lacuna-app.com/mcp in "Server URL" and the Continue button.',
    signInTitle: 'Sign in and accept',
    desktopSignIn: (email) => (
      <>
        Claude opens a Lacuna page: click <strong>Continue with Google</strong>, sign in with the same account
        {email ? ` (${email})` : ''} and click <strong>Connect</strong>. When you return, Lacuna shows in Plugins as{' '}
        <strong>Connected</strong>.
      </>
    ),
    desktopConnectedAlt: "Lacuna's connector card in Claude, marked as Connected, with its address and its tools.",
    mobileShots: {
      settings: { src: '/guide/en/m1-settings.png', width: 600, height: 308 },
      add: { src: '/guide/en/m2-add.png', width: 600, height: 308 },
      form: { src: '/guide/en/m3-form.png', width: 600, height: 548 },
      continue: { src: '/guide/en/m4-continue.png', width: 600, height: 412 },
    },
    mobileSettings: (
      <>
        In the Claude app, open <strong>Settings</strong> and go to <strong>Connectors</strong>.
      </>
    ),
    mobileSettingsAlt: 'Settings in the Claude phone app, with the Connectors option.',
    mobileAdd: (
      <>
        Tap <strong>+</strong> at the top right and choose <strong>Add custom connector</strong>.
      </>
    ),
    mobileAddAlt: 'The + menu in Connectors, with "Browse connectors" and "Add custom connector".',
    mobileForm: (
      <>
        Type <strong>Lacuna</strong> in <strong>Name</strong>, paste the address into <strong>MCP server URL</strong> and
        tap <strong>Continue</strong>.
      </>
    ),
    mobileFormAlt: 'The "Add custom connector" form, with the Name and MCP server URL fields and the Continue button.',
    mobileSignIn: (email) => (
      <>
        A Lacuna page opens: tap <strong>Continue with Google</strong>, sign in with the same account
        {email ? ` (${email})` : ''} and tap <strong>Connect</strong>. When you return, Lacuna is in the list of
        connectors.
      </>
    ),
    mobileContinueAlt: 'Lacuna\'s "Connect Claude?" page on a phone, with the "Continue with Google" button.',
    permissionTitle: 'Let Claude use Lacuna without asking',
    permission: (settings) => (
      <>
        By default Claude asks for permission every time it uses a tool, and in voice mode saying yes isn't enough: you
        have to tap the prompt on the screen. To practise speaking without interruptions, on <a href={settings}>claude.ai</a>{' '}
        open Lacuna in <strong>Plugins</strong>, go to <strong>Permissions</strong> and choose <strong>Always allow</strong>{' '}
        for <strong>Read-only tools</strong>. Under <strong>Write/delete tools</strong>, set “Save a word or expression” and
        “Record how a word went” to <strong>Always allow</strong>, and leave “Edit a saved word” and “Delete a saved word” on{' '}
        <strong>Needs approval</strong>, so changing or deleting a word always asks you first.
      </>
    ),
    permissionMobile: (
      <>
        By default Claude asks for permission every time it uses a tool, and in voice mode saying yes isn't enough: you
        have to tap the prompt on the screen. To practise speaking without interruptions, open <strong>Settings</strong> in
        the Claude app, go to <strong>Connectors</strong> and tap Lacuna. Tap each tool and set “Save a word or expression”,
        “Get words to practise”, “Learning progress”, “Record how a word went” and “Search saved words” to{' '}
        <strong>Always</strong>. Leave “Edit a saved word” and “Delete a saved word” on <strong>Ask</strong>, so changing or
        deleting a word always asks you first.
      </>
    ),
    permissionMobileShot: { src: '/guide/en/m5-permissions.png', width: 600, height: 597 },
    permissionMobileAlt:
      "The tools of Lacuna's connector in the Claude app: Always for all of them except “Delete a saved word” and “Edit a saved word”, which are on Ask.",
    permissionAlt:
      "The Permissions tab of Lacuna's connector, with the tools grouped into Read-only tools and Write/delete tools, all on Needs approval.",
    practiseTitle: 'Practise',
    practise: (
      <>
        Open a new conversation, best in <strong>voice mode</strong> to practise speaking, and say for example{' '}
        <em>“Let's practise my English”</em>. Your assistant will start with the words that are due for review.
      </>
    ),
    projectSummary: 'Optional: instructions for a Project',
    projectText:
      'Claude and ChatGPT let you create Projects with their own instructions. If you create one (for example, “English speaking”) and paste this into its instructions, every conversation in that Project will start the same way. They already include your language and your level.',
    projectLabel: 'Project instructions',
    note: 'You need a Claude account that lets you add custom connectors. On the free plan you can only have one, and on business accounts (Team or Enterprise) only the owner can add them.',

    chatgptAdd: (
      <>
        On <a href="https://chatgpt.com">chatgpt.com</a> or in the ChatGPT desktop app, open settings and go to{' '}
        <strong>Plugins</strong>. Click <strong>Add</strong> and choose <strong>Add custom MCP server</strong>. You can't add
        it on the phone, but afterwards Lacuna works there too.
      </>
    ),
    chatgptAddAlt: 'The Add menu in ChatGPT\'s Plugins, with the "Add custom MCP server" option.',
    chatgptForm: (
      <>
        Type <strong>Lacuna</strong> in <strong>Name</strong>, paste the address into <strong>Server URL</strong> and leave{' '}
        <strong>OAuth</strong> in <strong>Authentication</strong>. Tick that you understand the warning and click{' '}
        <strong>Create as a plugin</strong>.
      </>
    ),
    chatgptFormAlt:
      'ChatGPT\'s "Add custom MCP server" form, with the name, the address https://lacuna-app.com/mcp, OAuth and the "Create as a plugin" button.',
    chatgptSignIn: (email) => (
      <>
        Click <strong>Continue to Lacuna</strong>. A Lacuna page opens: click <strong>Continue with Google</strong>, sign in
        with the same account{email ? ` (${email})` : ''} and click <strong>Connect</strong>. When you return, Lacuna is in
        your plugins, turned on.
      </>
    ),
    chatgptContinueAlt: 'ChatGPT\'s dialog with the "Continue to Lacuna MCP" button.',
    chatgptNote: 'Tested with ChatGPT Plus, voice mode included. Custom MCP servers are added on chatgpt.com or in the desktop app; on business accounts an administrator may have to allow them.',

    otherAdd: (
      <>
        In your assistant's settings, look for the option to add a <strong>connector</strong> or a{' '}
        <strong>custom MCP server</strong> (sometimes "remote MCP server"). Paste the address and, if it asks about
        authentication, choose <strong>OAuth</strong>.
      </>
    ),
    otherSignIn: (email) => (
      <>
        A Lacuna page opens: click <strong>Continue with Google</strong>, sign in with the same account
        {email ? ` (${email})` : ''} and click <strong>Connect</strong>.
      </>
    ),
    otherNote: 'Your assistant must support remote MCP servers with OAuth. Gemini (on the web, in English for now) and Mistral\'s Le Chat, for example, do.',

    permissionGenericTitle: 'Approve the permission on screen',
    permissionGeneric: (
      <>
        The first few times, your assistant may ask for permission before using Lacuna. In voice mode saying yes isn't
        enough: you have to tap the prompt on the screen. If your assistant lets you approve it for good, do so for the tools
        that save and review words, and let it ask before deleting.
      </>
    ),
  },
};
