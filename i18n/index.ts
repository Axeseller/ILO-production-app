import { getLocales } from 'expo-localization';
import i18n from 'i18next';
import { initReactI18next, useTranslation } from 'react-i18next';

import en from './en.json';
import es from './es.json';
import { blocker } from '@/modules/blocker/src';

export const languages = ['en', 'es'] as const;
export type Language = (typeof languages)[number];

const resources = { en: { translation: en }, es: { translation: es } } as const;

declare module 'i18next' {
  interface CustomTypeOptions {
    resources: (typeof resources)['en'];
  }
}

function deviceLanguage(): Language {
  const code = getLocales()[0]?.languageCode;
  return code === 'es' ? 'es' : 'en';
}

i18n.use(initReactI18next).init({
  resources,
  lng: blocker.getPreferences().language ?? deviceLanguage(),
  fallbackLng: 'en',
  initAsync: false,
  interpolation: { escapeValue: false },
});

export function useLanguage() {
  const { i18n: instance } = useTranslation();
  const language: Language = instance.language === 'es' ? 'es' : 'en';
  const setLanguage = (next: Language) => {
    instance.changeLanguage(next);
    blocker.setLanguage(next);
  };
  return { language, setLanguage };
}

export default i18n;
