import { Platform } from 'react-native';
import { getLocales } from 'expo-localization';
import i18n from 'i18next';
import { initReactI18next, useTranslation } from 'react-i18next';

import en from './en.json';
import es from './es.json';
import { blocker } from '@/modules/blocker/src';

export const languages = ['en', 'es'] as const;
export type Language = (typeof languages)[number];

type Tree = { [key: string]: string | Tree };

/** On iOS the texts under "ios" replace the ones at the same place. */
function forPlatform<T extends { ios: object }>(texts: T): T {
  if (Platform.OS !== 'ios') return texts;
  const merge = (base: Tree, over: Tree): Tree => {
    const result = { ...base };
    for (const [key, value] of Object.entries(over)) {
      result[key] = typeof value === 'string' ? value : merge((base[key] ?? {}) as Tree, value);
    }
    return result;
  };
  return merge(texts as unknown as Tree, texts.ios as Tree) as unknown as T;
}

const resources = { en: { translation: forPlatform(en) }, es: { translation: forPlatform(es) } };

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
