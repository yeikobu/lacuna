// The words on the pages the Worker writes itself: /authorize (what Claude opens to connect) and the
// Google sign-in notices. Plain text; the HTML around it escapes what it must. Keep the labels in step
// with the connection guide (src/client/i18n), which tells the learner which button to press.

import type { Locale } from '../shared/locale';

export interface WorkerCopy {
  connectTitle: (name: string) => string;
  /** Before the HTML-escaped client name and host are put in: `{name}`, `{origin}`, `{host}`. */
  connectIntro: string;
  publishedBy: string;
  unverified: string;
  loopback: string;
  signedInAs: string;
  yourAccount: string;
  otherAccount: string;
  connect: string;
  cancel: string;
  continueWithGoogle: string;
  ownerPassword: string;
  password: string;
  passwordOff: string;
  tooManyAttempts: string;
  wrongPassword: string;
  sessionExpired: string;
  unverifiable: string;
  googleNotConfigured: string;
  signInLinkExpired: string;
  googleFailed: string;
  backToLacuna: string;
  privacy: string;
  terms: string;
  privacyPath: string;
  termsPath: string;
}

export const WORKER_COPY: Record<Locale, WorkerCopy> = {
  es: {
    connectTitle: (name) => `¿Conectar ${name}?`,
    connectIntro: '{name} quiere leer y cambiar tus palabras de Lacuna. {origin} El acceso se enviará a {host}.',
    publishedBy: 'Lo publica {domain}.',
    unverified: 'Esta app se registró sola; su nombre no está verificado.',
    loopback: 'Esto envía el acceso a una app de tu ordenador. Sigue solo si acabas de empezar a conectarla desde ella.',
    signedInAs: 'Has entrado como {who}.',
    yourAccount: 'tu cuenta',
    otherAccount: 'Usar otra cuenta de Google',
    connect: 'Conectar',
    cancel: 'Cancelar',
    continueWithGoogle: 'Continuar con Google',
    ownerPassword: 'Contraseña de administrador',
    password: 'Contraseña',
    passwordOff: 'El acceso con contraseña está desactivado. Continúa con Google.',
    tooManyAttempts: 'Demasiados intentos. Espera un minuto y vuelve a intentarlo.',
    wrongPassword: 'Contraseña incorrecta. Inténtalo de nuevo.',
    sessionExpired: 'Tu sesión ha caducado. Vuelve a Claude y conecta de nuevo.',
    unverifiable: 'No se pudo verificar esta app.',
    googleNotConfigured: 'El inicio de sesión con Google no está configurado en este servidor.',
    signInLinkExpired: 'Este enlace para entrar caducó o se abrió en otro navegador. Empieza de nuevo.',
    googleFailed: 'No se pudo entrar con Google. Empieza de nuevo.',
    backToLacuna: 'Volver a Lacuna',
    privacy: 'Privacidad',
    terms: 'Términos de uso',
    privacyPath: '/privacidad',
    termsPath: '/terminos',
  },
  en: {
    connectTitle: (name) => `Connect ${name}?`,
    connectIntro: '{name} wants to read and change your Lacuna words. {origin} Access will be sent to {host}.',
    publishedBy: 'Published by {domain}.',
    unverified: 'This app registered itself; its name is not verified.',
    loopback: 'This sends access to an app on your computer. Continue only if you just started connecting from it.',
    signedInAs: 'Signed in as {who}.',
    yourAccount: 'your account',
    otherAccount: 'Use another Google account',
    connect: 'Connect',
    cancel: 'Cancel',
    continueWithGoogle: 'Continue with Google',
    ownerPassword: 'Administrator password',
    password: 'Password',
    passwordOff: 'Password sign-in is turned off. Continue with Google.',
    tooManyAttempts: 'Too many attempts. Wait a minute and try again.',
    wrongPassword: 'Wrong password. Try again.',
    sessionExpired: 'Your session expired. Go back to Claude and connect again.',
    unverifiable: 'This app could not be verified.',
    googleNotConfigured: 'Google sign-in is not configured on this server.',
    signInLinkExpired: 'This sign-in link expired or was opened in another browser. Start again.',
    googleFailed: "Couldn't sign in with Google. Start again.",
    backToLacuna: 'Back to Lacuna',
    privacy: 'Privacy',
    terms: 'Terms of use',
    privacyPath: '/en/privacy',
    termsPath: '/en/terms',
  },
};

/** Fills `{key}` slots with HTML that is already safe. */
export const fill = (template: string, values: Record<string, string>) =>
  template.replace(/\{(\w+)\}/g, (slot, key: string) => values[key] ?? slot);
