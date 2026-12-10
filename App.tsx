import React, { useState, useRef, useEffect } from 'react';
import type { GenerationCheckpoint, GenerationProgress } from './services/generationTypes';
import { loadGeneration, saveGeneration, deleteGeneration } from './services/generationStorage';
import type { StoryData } from './types';
import { generateMurderMysteryStory } from './services/adapter';
import SetupForm from './components/SetupForm';
import LoadingSpinner from './components/LoadingSpinner';
import StoryDisplay from './components/StoryDisplay';
import ArticlesSection from './components/ArticlesSection';
const App: React.FC = () => {
  const [restored] = useState(() => loadGeneration());
  const [checkpoint, setCheckpoint] = useState<GenerationCheckpoint | undefined>(restored.checkpoint);
  const [warning, setWarning] = useState<string | undefined>(restored.warning);
  const [story, setStory] = useState<StoryData | null>(restored.checkpoint?.status === 'complete' ? restored.checkpoint.finalStory! : null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<GenerationProgress>();
  const [now, setNow] = useState(Date.now());
  const menu = useRef<HTMLDetailsElement>(null);
  const generator = useRef<HTMLElement>(null);
  const moveFocus = useRef(false);

  useEffect(() => {
    if ((story || error) && moveFocus.current) {
      generator.current?.focus();
      moveFocus.current = false;
    }
  }, [story, error]);
  const running = useRef(false);
  const controller = useRef<AbortController | null>(null);
  useEffect(() => { const timer = setInterval(() => setNow(Date.now()), 1000); return () => { clearInterval(timer); controller.current?.abort(); }; }, []);

  const handleGenerateStory = async (playerCount: number, theme: string, resume?: GenerationCheckpoint) => {
    if (running.current) return;
    running.current = true;
    moveFocus.current = true;
    setIsLoading(true); setError(null); setStory(null);
    const abort = new AbortController(); controller.current = abort;
    const execute = async () => {
      const generatedStory = await generateMurderMysteryStory(playerCount, theme, {
        checkpoint: resume, signal: abort.signal, onProgress: setProgress,
        onCheckpoint: value => { setCheckpoint(value); const issue = saveGeneration(value); if (issue) setWarning(issue); },
      });
      if (!abort.signal.aborted) setStory(generatedStory);
    };
    let leaseTimer: ReturnType<typeof setInterval> | undefined;
    const leaseKey = 'murder-mystery:generation:lease';
    const owner = globalThis.crypto?.randomUUID?.() ?? String(Math.random());
    let ownedLease = false;
    try {
      const locks = (navigator as any).locks;
      if (locks) {
        await locks.request('murder-mystery:generation', { ifAvailable: true }, async (lock: unknown) => {
          if (!lock) throw new Error('Una generazione è già attiva in un’altra scheda.');
          await execute();
        });
      } else {
        try {
          const old = JSON.parse(localStorage.getItem(leaseKey) || 'null');
          if (old?.expires > Date.now()) throw new Error('Una generazione è già attiva in un’altra scheda.');
          localStorage.setItem(leaseKey, JSON.stringify({ owner, expires: Date.now() + 15000 }));
          ownedLease = true;
          // Allow competing tabs to observe the lease before beginning any request.
          await new Promise(resolve => setTimeout(resolve, 100));
          if (JSON.parse(localStorage.getItem(leaseKey) || 'null')?.owner !== owner) throw new Error('Una generazione è già attiva in un’altra scheda.');
          leaseTimer = setInterval(() => {
            try {
              if (JSON.parse(localStorage.getItem(leaseKey) || 'null')?.owner !== owner) { abort.abort(); return; }
              localStorage.setItem(leaseKey, JSON.stringify({ owner, expires: Date.now() + 15000 }));
            } catch { abort.abort(); }
          }, 4000);
        } catch (issue) {
          if (issue instanceof Error && issue.message.includes('altra scheda')) throw issue;
          setWarning('Salvataggio locale non disponibile: i progressi restano in questa pagina. La protezione dalle generazioni duplicate è limitata a questa scheda.');
        }
        await execute();
      }
    } catch (err: any) {
      if (!abort.signal.aborted) setError(err.message || 'Generazione interrotta. Puoi riprendere i progressi salvati.');
    } finally {
      if (leaseTimer) clearInterval(leaseTimer);
      if (ownedLease) { try { if (JSON.parse(localStorage.getItem(leaseKey) || 'null')?.owner === owner) localStorage.removeItem(leaseKey); } catch {} }
      running.current = false; controller.current = null; setIsLoading(false);
    }
  };

  const handleReset = () => {
    if (running.current) return;
    const issue = deleteGeneration(); setWarning(issue); setCheckpoint(undefined);
    setStory(null); setError(null); setProgress(undefined);
    requestAnimationFrame(() => generator.current?.focus());
  };
  const retrySeconds = Math.max(0, Math.ceil(((checkpoint?.retryAt ?? 0) - now) / 1000));

  const closeMenu = () => { if (menu.current) menu.current.open = false; };

  return (
    <div className="site-shell">
      <header className="site-header">
        <nav className="site-wrap header-row" aria-label="Navigazione principale">
          <a href="/" className="wordmark">Cene con Delitto</a>
          <div className="desktop-nav">
            <a href="#generator">Generatore</a>
            <a href="#guide-section">Guide</a>
          </div>
          <a className="button button-primary header-cta" href="#generator">{story ? 'Vai alla partita' : 'Crea una partita'}</a>
          <details className="mobile-menu" ref={menu} onKeyDown={event => {
            if (event.key === 'Escape') { closeMenu(); menu.current?.querySelector('summary')?.focus(); }
          }}>
            <summary aria-label="Menu">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="M3 6h18M3 12h18M3 18h18" /></svg>
            </summary>
            <div className="mobile-nav">
              <a onClick={closeMenu} href="#generator">Generatore</a>
              <a onClick={closeMenu} href="#guide-section">Guide</a>
              <a href="/about.html">Chi siamo</a>
              <a href="/contattaci.html">Contatti</a>
            </div>
          </details>
        </nav>
      </header>

      <main className="site-wrap site-main" id="main-content">
        {!story && <section className="site-hero" aria-labelledby="hero-title">
          <div className="hero-copy">
            <h1 id="hero-title">La cena è servita.<br />Il mistero anche.</h1>
            <p>Crea una cena con delitto su misura, con schede e indizi da stampare.</p>
            <a className="button button-primary" href="#generator">Crea una partita</a>
          </div>
          <picture className="hero-media">
            <source media="(max-width: 640px)" srcSet="/cena-in-villa-mobile.webp" />
            <img src="/cena-in-villa.webp" width="1200" height="800" alt="Un invito sigillato su una tavola apparecchiata a lume di candela" fetchPriority="high" />
          </picture>
        </section>}

        <div className={story ? 'site-workspace has-story' : 'site-workspace'}>
          <section id="generator" className={story ? 'generator generator-result' : 'generator generator-setup'} tabIndex={-1} ref={generator}
            aria-label={story ? 'Partita generata' : 'Generatore'}>
            {!story && !isLoading && !checkpoint && <SetupForm onGenerate={handleGenerateStory} />}

            {warning && <div role="status" className="notice">
              <p>{warning}</p>
              <button type="button" className="link-button" onClick={handleReset} disabled={isLoading}>Elimina salvataggio</button>
            </div>}
            {checkpoint && !story && !isLoading && <div className="status-panel">
              <h2>Riprendi la partita</h2>
              <p>{checkpoint.input.theme} · {checkpoint.input.playerCount} partecipanti</p>
              {retrySeconds > 0 && <p role="status">Ripresa disponibile tra {retrySeconds} secondi.</p>}
              <div className="action-row">
                <button className="button button-primary" type="button" disabled={retrySeconds > 0} onClick={() => handleGenerateStory(checkpoint.input.playerCount, checkpoint.input.theme, checkpoint)}>Riprendi</button>
                <button className="button button-outline" type="button" onClick={handleReset}>Crea una partita</button>
              </div>
            </div>}
            {isLoading && <div className="status-panel status-loading">
              <LoadingSpinner progress={progress} />
              <button type="button" className="link-button" onClick={() => controller.current?.abort()}>Annulla e conserva i progressi</button>
            </div>}
            {error && <div className="notice notice-error" role="alert">
              <p>{error}</p>
            </div>}
            {story && !isLoading && <>
              {story.verificationWarning && <p className="notice" role="status">{story.verificationWarning}</p>}
              <StoryDisplay story={story} onReset={handleReset} />
            </>}
          </section>
          <ArticlesSection />
        </div>
      </main>

      <footer className="site-footer">
        <div className="site-wrap footer-row">
          <a href="/" className="wordmark">Cene con Delitto</a>
          <nav aria-label="Informazioni legali e di supporto">
            <a href="/about.html">Chi siamo</a>
            <a href="/contattaci.html">Contatti</a>
            <a href="/privacy-policy.html">Privacy</a>
            <a href="/cookie-policy.html">Cookie</a>
            <a href="/termini-e-condizioni.html">Termini</a>
            <button type="button" className="link-button" onClick={() => document.getElementById('cookie-consent-manage')?.click()}>Preferenze cookie</button>
          </nav>
        </div>
      </footer>
    </div>
  );
};

export default App;
