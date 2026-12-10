import React, { useState, useRef, useCallback } from 'react';

interface SetupFormProps {
  onGenerate: (playerCount: number, theme: string) => void;
}

const FALLBACK_THEMES = [
  'Mistero in villa vittoriana',
  'Intrigo in una stazione spaziale futuristica',
  'Delitto sul red carpet di Hollywood',
  'Cospirazione in un ballo in maschera',
  'Segreti in un maniero inglese',
  'Enigma a bordo di un treno notturno'
];

const CUSTOM_THEME_VALUE = 'custom';
const THEMES_REQUESTED = 6;

const sanitizeThemes = (rawThemes: unknown): string[] => {
  if (!Array.isArray(rawThemes)) {
    return [];
  }

  const cleaned = rawThemes
    .map((theme) => (typeof theme === 'string' ? theme : ''))
    .map((theme) => theme.replace(/\s+/g, ' ').trim())
    .filter((theme) => theme.length > 0)
    .filter((theme) => theme.split(' ').length <= 5);

  return Array.from(new Set(cleaned)).slice(0, THEMES_REQUESTED);
};

const SetupForm: React.FC<SetupFormProps> = ({ onGenerate }) => {
  const [playerCount, setPlayerCount] = useState<number>(5);
  const [themes, setThemes] = useState<string[]>(FALLBACK_THEMES);
  const [themeSelection, setThemeSelection] = useState<string>(FALLBACK_THEMES[0]);
  const [customTheme, setCustomTheme] = useState<string>('');
  const [formError, setFormError] = useState<string | null>(null);
  const [themeError, setThemeError] = useState<string | null>(null);
  const [isFetchingThemes, setIsFetchingThemes] = useState<boolean>(false);
  const errorRef = useRef<HTMLParagraphElement | null>(null);

  const isCustomTheme = themeSelection === CUSTOM_THEME_VALUE;

  const refreshThemes = useCallback(async () => {
    setIsFetchingThemes(true);
    setThemeError(null);

    try {
      const prompt = `Genera ${THEMES_REQUESTED} temi sintetici per una cena con delitto.\n` +
        'Ogni tema deve essere in italiano, creativo, adatto a un pubblico generale e privo di contenuti vietati.\n' +
        'Scrivi frasi diverse fra loro, con massimo cinque parole ciascuna.\n' +
        'Restituisci solamente un JSON con la chiave "themes" contenente una lista di stringhe.';

      let response = await fetch('/api/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          prompt,
          model: 'openai/gpt-oss-20b',
          phase: 'themes',
          temperature: 0.9,
          top_p: 0.9,
          response_format: { type: 'json_object' },
        }),
      });

      if (!response.ok && response.status !== 429) {
        await new Promise((resolve) => setTimeout(resolve, 1000));
        response = await fetch('/api/generate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            prompt,
            model: 'openai/gpt-oss-20b',
            phase: 'themes',
            temperature: 0.7,
            response_format: { type: 'json_object' },
          }),
        });
      }

      if (!response.ok) {
        throw new Error(`Impossibile generare temi (HTTP ${response.status})`);
      }

      const { content } = await response.json();
      const parsed = typeof content === 'string' ? JSON.parse(content) : content;
      const generatedThemes = sanitizeThemes(parsed?.themes);

      if (generatedThemes.length === 0) {
        throw new Error('Temi generati non validi.');
      }

      setThemes(generatedThemes);
      setThemeSelection((previousSelection) => {
        if (previousSelection === CUSTOM_THEME_VALUE) {
          return previousSelection;
        }

        if (generatedThemes.includes(previousSelection)) {
          return previousSelection;
        }

        return generatedThemes[0] ?? FALLBACK_THEMES[0] ?? CUSTOM_THEME_VALUE;
      });
    } catch (error) {
      console.error('AI theme generation failed:', error);
      setThemes(FALLBACK_THEMES);
      setThemeSelection((previousSelection) => (
        previousSelection === CUSTOM_THEME_VALUE ? previousSelection : FALLBACK_THEMES[0]
      ));
      setThemeError('Temi AI non disponibili. Usati temi di base.');
    } finally {
      setIsFetchingThemes(false);
    }
  }, []);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const finalTheme = isCustomTheme ? customTheme.trim() : themeSelection;

    if (finalTheme.length < 5) {
      setFormError('Inserisci un tema descrittivo di almeno 5 caratteri.');
      requestAnimationFrame(() => {
        errorRef.current?.focus();
      });
      return;
    }

    setFormError(null);
    onGenerate(playerCount, finalTheme);
  };

  const handleThemeRefresh = () => {
    if (!isFetchingThemes) {
      refreshThemes();
    }
  };

  return (
    <form onSubmit={handleSubmit} className="setup-form" noValidate>
      <h2>Crea la tua partita</h2>
      <div className="setup-count">
        <span id="player-count-label" className="field-label">Partecipanti</span>
        <div role="group" aria-labelledby="player-count-label" className="stepper">
          <button type="button" aria-label="Meno partecipanti" disabled={playerCount === 4} onClick={() => setPlayerCount(count => count - 1)}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M5 12h14" /></svg>
          </button>
          <output aria-live="polite" aria-label="Numero di partecipanti">{playerCount}</output>
          <button type="button" aria-label="Più partecipanti" disabled={playerCount === 12} onClick={() => setPlayerCount(count => count + 1)}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M5 12h14M12 5v14" /></svg>
          </button>
        </div>
      </div>
      <div className="setup-theme">
        <label className="field-label" htmlFor="theme">Tema della serata</label>
        <div className="select-field">
          <select id="theme" value={themeSelection} aria-busy={isFetchingThemes}
            onChange={event => { setThemeSelection(event.target.value); setFormError(null); }}>
            {themes.map(theme => <option key={theme} value={theme}>{theme}</option>)}
            <option value={CUSTOM_THEME_VALUE}>Tema personalizzato...</option>
          </select>
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
        </div>
      </div>
      {isCustomTheme && <div className="setup-custom">
        <label className="field-label" htmlFor="customTheme">Inserisci un tema personalizzato</label>
        <input id="customTheme" type="text" maxLength={100} placeholder="Es. Mistero durante una missione artica"
          value={customTheme} onChange={event => { setCustomTheme(event.target.value); setFormError(null); }}
          aria-invalid={Boolean(formError)} aria-describedby={formError ? 'setup-form-error' : undefined} />
      </div>}
      <div className="setup-suggestions">
        <button type="button" className="link-button" disabled={isFetchingThemes} onClick={handleThemeRefresh}>
          {isFetchingThemes ? 'Ricerca temi…' : 'Suggerisci temi'}
        </button>
        {themeError && <p role="status">{themeError}</p>}
      </div>
      {formError && <p id="setup-form-error" ref={errorRef} className="notice notice-error setup-error" role="alert" tabIndex={-1}>{formError}</p>}
      <button type="submit" className="button button-primary setup-submit">Genera il mistero</button>
    </form>
  );
};

export default SetupForm;
