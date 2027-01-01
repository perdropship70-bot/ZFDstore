import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { dict, type Dict, type Lang } from '@/lib/i18n';

interface LangContextValue {
  lang: Lang;
  t: Dict;
  setLang: (l: Lang) => void;
}

const LangContext = createContext<LangContextValue>({
  lang: 'uz',
  t: dict('uz'),
  setLang: () => {},
});

const STORAGE_KEY = 'qb_lang';

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => {
    const saved = localStorage.getItem(STORAGE_KEY) || localStorage.getItem('lang');
    return saved === 'ru' || saved === 'en' || saved === 'uz' ? saved : 'uz';
  });

  const setLang = (l: Lang) => {
    setLangState(l);
    localStorage.setItem(STORAGE_KEY, l);
    document.documentElement.lang = l;
  };

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  return (
    <LangContext.Provider value={{ lang, t: dict(lang), setLang }}>
      {children}
    </LangContext.Provider>
  );
}

export function useLang() {
  return useContext(LangContext);
}
