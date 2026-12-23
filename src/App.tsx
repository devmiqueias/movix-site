import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ToastProvider } from './components/ui/Toast';
import { Closing } from './sections/Closing';
import { Plans } from './sections/Plans';
import { Questions } from './sections/Questions';
import { Quote } from './sections/Quote';
import { Lessons, Safety } from './sections/Safety';
import { Screens } from './sections/Screens';
import { Stores, Summary } from './sections/Stores';
import { Shift, type ShiftHandle } from './shift/Shift';
import { setSound } from './shift/sound';
import { TakeOver } from './shift/TakeOver';
import { Header } from './ui/Header';
import { getSiteContent } from './utils/siteData';

const THEME = 'movix_site_theme';
const PLACE = 'movix_site_altura';

function savedDark(): boolean {
  try {
    return localStorage.getItem(THEME) === 'dark';
  } catch {
    return false;
  }
}

export default function App() {
  const data = useMemo(getSiteContent, []);
  const shift = useRef<ShiftHandle>(null);
  const [dark, setDark] = useState(savedDark);
  const [sound, setSoundOn] = useState(false);
  const [moment, setMoment] = useState(-1);
  const [area, setArea] = useState<string | null>(null);
  const [taken, setTaken] = useState(false);
  const [plan, setPlan] = useState<{ plan: string; nonce: number }>();

  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    try {
      localStorage.setItem(THEME, dark ? 'dark' : 'light');
    } catch {
      /* sem armazenamento, vale só nesta visita */
    }
  }, [dark]);

  // O conteúdo nasce depois da página: ao recarregar ou voltar, retoma a altura em que o visitante estava;
  // em uma visita nova, leva ao endereço pedido (#planos, #orcamento...).
  useEffect(() => {
    const [visit] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
    const kept = /reload|back_forward/.test(visit?.type) ? Number(sessionStorage.getItem(PLACE)) : 0;
    if (kept) window.scrollTo({ top: kept, behavior: 'instant' });
    else if (location.hash.length > 1) document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView({ behavior: 'instant' });
    const keep = () => sessionStorage.setItem(PLACE, String(Math.round(window.scrollY)));
    window.addEventListener('pagehide', keep);
    return () => window.removeEventListener('pagehide', keep);
  }, []);

  // Nome da seção no cabeçalho, depois que o turno termina.
  useEffect(() => {
    const areas = [...document.querySelectorAll<HTMLElement>('[data-area]')];
    const inView = new Set<Element>();
    const watch = new IntersectionObserver(
      (entries) => {
        for (const e of entries) inView[e.isIntersecting ? 'add' : 'delete'](e.target);
        setArea(([...inView].at(-1) as HTMLElement | undefined)?.dataset.area ?? null);
      },
      { rootMargin: '-45% 0px -54% 0px' },
    );
    areas.forEach((el) => watch.observe(el));
    return () => watch.disconnect();
  }, []);

  const toggleSound = () => {
    setSound(!sound);
    setSoundOn(!sound);
  };
  const takeOver = useCallback(() => setTaken(true), []);
  const giveBack = useCallback(() => setTaken(false), []);
  const choosePlan = useCallback((name: string) => setPlan((p) => ({ plan: name, nonce: (p?.nonce ?? 0) + 1 })), []);
  const planNames = useMemo(() => data.plans.items.map((p) => p.name), [data]);
  const quote = useCallback(() => document.getElementById('orcamento')?.scrollIntoView(), []);

  return (
    <ToastProvider>
      <Header
        data={data} moment={moment} area={area} dark={dark} onTheme={() => setDark(!dark)} sound={sound} onSound={toggleSound}
        onGo={(j) => shift.current?.goTo(j)} onTakeOver={takeOver}
      />
      <main>
        <Shift ref={shift} data={data} onMoment={setMoment} onTakeOver={takeOver} onQuote={quote} />
        <Summary items={data.strip} />
        <Stores audiences={data.audiences} />
        <Screens tour={data.tour} />
        <Safety security={data.security} />
        {data.lessons && <Lessons lessons={data.lessons} />}
        <Plans data={data} onChoose={data.quote && choosePlan} />
        {data.quote && <Quote quote={data.quote} contact={data.contact} company={data.site.company} planNames={planNames} planRequest={plan} />}
        <Questions faq={data.faq} contact={data.contact} />
        <Closing data={data} />
      </main>
      <TakeOver data={data} open={taken} onClose={giveBack} />
    </ToastProvider>
  );
}
