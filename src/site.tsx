import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { api } from './api';
import { DEFAULT_SETTINGS, type Category, type Settings } from './types';

interface Site {
  settings: Settings;
  categories: Category[];
  ready: boolean;
  reload: () => void;
}

const Ctx = createContext<Site>({ settings: DEFAULT_SETTINGS, categories: [], ready: false, reload: () => {} });
export const useSite = () => useContext(Ctx);

export function SiteProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [categories, setCategories] = useState<Category[]>([]);
  const [ready, setReady] = useState(false);

  const reload = useCallback(() => {
    Promise.all([api.settings(), api.categories()])
      .then(([s, c]) => {
        setSettings(s);
        setCategories(c);
      })
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  useEffect(reload, [reload]);
  useEffect(() => {
    document.title = settings.storeName + ' · Catálogo';
  }, [settings.storeName]);

  return <Ctx.Provider value={{ settings, categories, ready, reload }}>{children}</Ctx.Provider>;
}
