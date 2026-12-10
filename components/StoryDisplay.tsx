import React, { useRef } from 'react';
import type { StoryData, Character, EvidenceClue } from '../types';
import { DocumentIcon, LockIcon, ArrowUturnLeftIcon, UserIcon } from './icons';

import { documentBlocks, makeTextPdf } from '../services/pdfExport';

interface StoryDisplayProps {
  story: StoryData;
  onReset: () => void;
}

const A4_CSS_WIDTH = 794;
const A4_CSS_HEIGHT = 1123;
const pdfPageStyle: React.CSSProperties = {
  boxSizing: 'border-box',
  width: `${A4_CSS_WIDTH}px`,
  height: `${A4_CSS_HEIGHT}px`,
  padding: '58px 64px 78px',
  background: '#fff',
  color: '#111827',
  fontFamily: 'Arial, sans-serif',
  fontSize: '15px',
  lineHeight: 1.55,
};

const Page: React.FC<{ children: React.ReactNode; compact?: boolean; round?: number }> = ({ children, compact = false, round }) => (
  <section className="pdf-page" data-round={round} style={compact ? { ...pdfPageStyle, padding: '48px 54px 70px', fontSize: '14px', lineHeight: 1.4 } : pdfPageStyle}>{children}</section>
);

const PageTitle: React.FC<{ children: React.ReactNode; continued?: boolean }> = ({ children, continued }) => (
  <h1 data-pdf-skip={continued ? '' : undefined} style={{ fontSize: 30, lineHeight: 1.2, textAlign: 'center', margin: '0 0 26px' }}>{children}</h1>
);

const SectionTitle: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <h2 style={{ fontSize: 20, borderBottom: '2px solid #9ca3af', paddingBottom: 6, margin: '18px 0 10px' }}>{children}</h2>
);

const Text: React.FC<{ children?: React.ReactNode; keepTogether?: boolean }> = ({ children, keepTogether }) => (
  <p data-pdf-keep-together={keepTogether ? '' : undefined} style={{ whiteSpace: 'pre-wrap', margin: '0 0 14px' }}>{children || 'Informazione non disponibile'}</p>
);

const groupsOf = <T,>(items: T[], size: number): T[][] => {
  if (items.length === 0) return [[]];
  const groups: T[][] = [];
  for (let index = 0; index < items.length; index += size) groups.push(items.slice(index, index + size));
  return groups;
};

const overviewParagraphs = (overview: string): string[] =>
  overview.split(/\r?\n\s*\r?\n|\r?\n/).map((paragraph) => paragraph.trim()).filter(Boolean);

const getEvidence = (story: StoryData): EvidenceClue[] =>
  (story.evidence ?? []).filter((clue) => clue && Array.isArray(clue.recipients));

const roundLabel = (round: number | string) => {
  const match = String(round).match(/[1-3]/);
  return match ? `Round ${match[0]}` : String(round);
};

const clueTypeLabel = (type: EvidenceClue['type']) => ({
  decisive: 'Indizio decisivo',
  corroborating: 'Conferma',
  'red-herring': 'Pista fuorviante',
}[type] || 'Indizio');

const Chevron = () => (
  <svg className="chevron" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
);

const StoryDisplay: React.FC<StoryDisplayProps> = ({ story, onReset }) => {
  const commonDocRef = useRef<HTMLDivElement>(null);
  const rulesRef = useRef<HTMLDivElement>(null);
  const solutionRef = useRef<HTMLDivElement>(null);
  const characterRefs = useRef<(HTMLDivElement | null)[]>([]);

  if (!story || !story.commonDocument || !story.characters || !story.solution) {
    return (
      <div className="status-panel notice-error">
        <h2>Errore nella struttura della storia</h2>
        <p>La storia generata non è valida o è incompleta. Riprova.</p>
        <button onClick={onReset} type="button" className="button button-primary">Torna indietro</button>
      </div>
    );
  }

  const handleDownload = async (type: 'rules' | 'solution' | 'character' | 'common', index?: number, selection?: number | 'all') => {
    let element: HTMLElement | null = null;
    let filename = '';
    if (type === 'rules') {
      element = rulesRef.current;
      filename = 'Regole_Cena_Con_Delitto.pdf';
    } else if (type === 'solution') {
      element = solutionRef.current;
      filename = 'Soluzione_Cena_Con_Delitto.pdf';
    } else if (type === 'common') {
      element = commonDocRef.current;
      filename = 'Documento_Comune_Cena_Con_Delitto.pdf';
    } else if (type === 'character' && index !== undefined) {
      element = characterRefs.current[index];
      const suffix = selection === 'all' ? 'Completo' : selection === undefined ? 'Inizio' : 'Round_' + selection;
      filename = `Personaggio_${story.characters[index].name.trim().replace(/\s+/g, '_')}_${suffix}.pdf`;
    }

    if (!element || !filename) return;
    try {
      const blocks = documentBlocks(element, selection);
      if (!blocks.length) throw new Error('Documento vuoto.');
      const pdf = await makeTextPdf(blocks, { organizer: type === 'rules' || type === 'solution', compact: type === 'character' });
      pdf.save(filename);
    } catch (error) {
      console.error('PDF generation failed', error);
      window.alert('Non è stato possibile creare il PDF. Riprova tra poco.');
    }
  };

  return (
    <div className="story-view">
      <h1 className="story-title">{story.title}</h1>
      <div className="material-grid">
        <details className="paper-disclosure">
          <summary><DocumentIcon aria-hidden="true" /><span>Materiale della partita</span><Chevron /></summary>
          <div className="disclosure-body story-intro">
            <h2>Introduzione</h2>
            <p className="paragraphs">{story.commonDocument.introduction}</p>
            <button type="button" className="button button-outline" onClick={() => handleDownload('common')}>Scarica introduzione, scena e personaggi</button>
          </div>
        </details>
        <details className="paper-disclosure organizer-disclosure">
          <summary><LockIcon aria-hidden="true" /><span>Area riservata all’organizzatore</span><Chevron /></summary>
          <div className="disclosure-body action-stack">
            <button type="button" className="button button-outline" onClick={() => handleDownload('rules')}>Scarica guida riservata (spoiler)</button>
            <button type="button" className="button button-outline" onClick={() => handleDownload('solution')}>Scarica soluzione e indizi (spoiler)</button>
          </div>
        </details>
      </div>

      <section className="characters" aria-labelledby="characters-title">
        <h2 id="characters-title">Personaggi</h2>
        <div className="character-list">
          {story.characters.map((char, index) => {
            const role = story.casePlan?.participants?.find(person => person.name === char.name)?.role;
            return (
              <details key={char.name} name="character-sheet" className="paper-disclosure character-disclosure">
                <summary><UserIcon aria-hidden="true" /><span>{char.name}</span><Chevron /></summary>
                <div className="disclosure-body">
                  {role && <p className="character-role">{role}</p>}
                  <div className="character-actions">
                    <button type="button" className="button button-primary" aria-label={char.name + ' – Scheda completa con tutti e tre i round'} onClick={() => handleDownload('character', index, 'all')}><DocumentIcon aria-hidden="true" /> Scheda completa (PDF)</button>
                    <details className="round-disclosure">
                      <summary className="button button-outline">I suoi round<Chevron /></summary>
                      <div className="round-files">
                        <button className="button button-outline round-initial" type="button" aria-label={char.name + ' – Scheda iniziale'} onClick={() => handleDownload('character', index)}>Scheda iniziale</button>
                        {[1, 2, 3].map(round => <button key={round} className="button button-outline" type="button" aria-label={char.name + ' – Round ' + round} onClick={() => handleDownload('character', index, round)}>Round {round}</button>)}
                      </div>
                    </details>
                  </div>
                  <details className="reading-disclosure">
                    <summary>Anteprima scheda riservata<Chevron /></summary>
                    <div className="character-reading">
                      <section><h3>Descrizione pubblica</h3><p className="paragraphs">{char.initialDescription}</p></section>
                      <section><h3>Il tuo punto di vista</h3><p className="paragraphs">{char.relationships}</p></section>
                      <section><h3>Cosa pensi degli altri</h3>
                        <ul>{char.opinionsOnOthers?.map(op => <li key={op.characterName}><strong>{op.characterName}: </strong>{op.opinion}</li>)}</ul>
                      </section>
                      <section><h3>Segreti e motivazioni</h3><p className="paragraphs">{char.secretsAndMotives}</p></section>
                    </div>
                  </details>
                </div>
              </details>
            );
          })}
        </div>
      </section>

      <button type="button" onClick={onReset} className="button button-outline reset-story">
        <ArrowUturnLeftIcon aria-hidden="true" /> Crea un’altra storia
      </button>

      <div hidden aria-hidden="true">
        <div ref={commonDocRef}><CommonPdfContent story={story} /></div>
        <div ref={rulesRef}><RulesPdfContent story={story} /></div>
        <div ref={solutionRef}><SolutionPdfContent story={story} /></div>
        {story.characters.map((char, index) => (
          <div key={`${char.name}-${index}`} ref={(el) => { characterRefs.current[index] = el; }}>
            <CharacterPdfContent character={char} story={story} />
          </div>
        ))}
      </div>
    </div>
  );
};

const CommonPdfContent: React.FC<{ story: StoryData }> = ({ story }) => {
  const overviewGroups = groupsOf(overviewParagraphs(story.commonDocument.characterOverviews), 4);
  return <>
    <Page>
      <PageTitle>{story.title}</PageTitle>
      <SectionTitle>Introduzione al mistero</SectionTitle>
      <Text>{story.commonDocument.introduction}</Text>
    </Page>
    <Page>
      <PageTitle>{story.title}</PageTitle>
      <SectionTitle>La scena del crimine</SectionTitle>
      <Text>{story.commonDocument.crimeSceneMapDescription}</Text>
    </Page>
    {overviewGroups.map((group, index) => <Page key={index}>
      <PageTitle continued={index > 0}>Personaggi e relazioni note</PageTitle>
      {group.map((paragraph, paragraphIndex) => <Text key={paragraphIndex}>{paragraph}</Text>)}
      {index === overviewGroups.length - 1 && <p style={{ marginTop: 36, color: '#4b5563', fontStyle: 'italic' }}>Questo documento contiene solo informazioni pubbliche. Le schede individuali e gli indizi riservati vanno consegnati separatamente.</p>}
    </Page>)}
  </>;
};

const RulesPdfContent: React.FC<{ story: StoryData }> = ({ story }) => {
  const motiveClueId = story.casePlan?.motiveClueId;
  const recoveryClues = getEvidence(story)
    .filter(clue => clue.type === 'decisive' || clue.id === motiveClueId)
    .sort((a, b) => roundLabel(a.round).localeCompare(roundLabel(b.round), 'it'));
  return <>
    <Page>
      <PageTitle>Guida dell’organizzatore (SPOILER)</PageTitle>
      <SectionTitle>Obiettivo e preparazione</SectionTitle>
      <Text>L’obiettivo è ricostruire il delitto attraverso domande, interpretazione dei personaggi e confronto degli indizi. La partita dura circa 60 minuti. Aggiungi a parte il tempo per cena e pause.</Text>
      <ol style={{ paddingLeft: 24 }}>
        <li>Stampa una copia del documento comune e una scheda riservata per ciascun partecipante.</li>
        <li>Conserva per te la guida e la soluzione: contengono spoiler e collegamenti tra le prove.</li>
        <li>Consegna all’inizio la scheda iniziale di ciascuno, poi soltanto il PDF personale del round annunciato.</li>
        <li>Concorda che i giocatori possono proteggere i segreti del personaggio, ma non modificare i fatti riportati nelle prove.</li>
      </ol>
      <SectionTitle>Scansione consigliata</SectionTitle>
      <ul style={{ paddingLeft: 24 }}>
        <li><strong>Accoglienza e lettura comune — 7 minuti:</strong> presenta il caso, la scena e i personaggi.</li>
        <li><strong>Preparazione dei ruoli — 5 minuti:</strong> distribuisci le schede; ognuno legge in silenzio la parte pubblica e i propri obiettivi.</li>
        <li><strong>Round 1 — 12 minuti:</strong> presentazioni, relazioni e primi alibi. Incoraggia tutti a parlare con almeno tre persone.</li>
      </ul>
    </Page>
    <Page>
      <PageTitle>Conduzione dei round</PageTitle>
      <ul style={{ paddingLeft: 24 }}>
        <li><strong>Round 2 — 12 minuti:</strong> annuncia il round, poi consegna o fai leggere solo le nuove informazioni e gli indizi assegnati. Lascia tempo per interrogatori mirati.</li>
        <li><strong>Round 3 — 12 minuti:</strong> distribuisci le ultime rivelazioni e gli indizi. Invita il gruppo a confrontare orari, moventi e prove.</li>
        <li><strong>Accuse e confronto — 7 minuti:</strong> ogni persona indica un sospetto e motiva l’accusa con almeno una prova. Concedi una breve replica ai sospettati.</li>
        <li><strong>Rivelazione — 5 minuti:</strong> leggi la soluzione e ricostruisci la catena di deduzioni, chiarendo anche i depistaggi.</li>
      </ul>
      <SectionTitle>Gestire gli indizi privati</SectionTitle>
      <Text>Le prove con destinatario specifico restano inizialmente private: il proprietario decide quando mostrarle o raccontarle, salvo che la scheda dica diversamente. Se la partita si blocca, invita i giocatori a condividere un fatto concreto invece di rivelare direttamente la conclusione. Controlla che nessun round venga distribuito in anticipo.</Text>
    </Page>
    <Page>
      <PageTitle>Consigli e chiusura</PageTitle>
      <SectionTitle>Aiutare il tavolo senza svelare il caso</SectionTitle>
      <ul style={{ paddingLeft: 24 }}>
        <li>Fai domande aperte ai giocatori rimasti in disparte e richiama l’attenzione su dettagli verificabili.</li>
        <li>Non confermare né smentire teorie prima delle accuse finali.</li>
        <li>Se emerge un’incoerenza nelle schede, privilegia gli indizi espliciti e annotala per la revisione della storia.</li>
        <li>Lascia ai giocatori libertà di interpretazione, senza imporre dialoghi o scene prestabilite.</li>
      </ul>
      <SectionTitle>Discussione finale</SectionTitle>
      <Text>Dopo la soluzione, chiedi quali indizi sono stati decisivi, quali sospetti erano plausibili e quali informazioni sono state comunicate troppo tardi o troppo presto. Il confronto aiuta a chiudere la storia e a migliorare le partite successive.</Text>
      <p style={{ marginTop: 38, borderTop: '1px solid #d1d5db', paddingTop: 14, color: '#4b5563' }}>Durata prevista: circa 60 minuti di gioco, esclusi pasto ed eventuali pause.</p>
    </Page>
    {recoveryClues.length > 0 && <Page compact>
      <PageTitle>Recupero degli indizi (SPOILER)</PageTitle>
      <Text>Se il gruppo si blocca dopo la distribuzione, o se l’indizio non è ancora emerso alla fine del round indicato, invita il destinatario a leggere la prova ad alta voce. Se il destinatario è assente o la prova resta privata, leggi al tavolo il testo riportato qui. Usa soltanto gli indizi dei round già annunciati.</Text>
      {recoveryClues.map(clue => <div key={clue.id}>
        <h3>{clue.title || 'Indizio'} · {roundLabel(clue.round)} · {clue.recipients.join(', ')}</h3>
        <Text keepTogether>{clue.content}</Text>
      </div>)}
    </Page>}
  </>;
};

const SolutionPdfContent: React.FC<{ story: StoryData }> = ({ story }) => {
  const evidence = getEvidence(story);
  const clueGroups = groupsOf(evidence, 2);
  const deductionChain = story.solution.deductionChain ?? [];
  return (
    <>
      <Page>
        <PageTitle>Soluzione — {story.title} (SPOILER)</PageTitle>
        {story.verificationWarning && <Text>{story.verificationWarning}</Text>}
        <Text>Riservato all’organizzatore fino alla rivelazione finale.</Text>
        <SectionTitle>{story.solution.culprits?.length > 1 ? 'I colpevoli' : 'Il colpevole'}</SectionTitle>
        <Text>{story.solution.culprits?.join(' e ')}</Text>
        <SectionTitle>Movente</SectionTitle>
        <Text>{story.solution.motive}</Text>
        <SectionTitle>Come è stato commesso il delitto</SectionTitle>
        <Text>{story.solution.how}</Text>
      </Page>
      <Page>
        <SectionTitle>Retroscena completo</SectionTitle>
        <Text>{story.solution.backstory}</Text>
      </Page>
      {deductionChain.length > 0 && <Page>
        <SectionTitle>Catena di deduzioni (SPOILER)</SectionTitle>
        <ol style={{ paddingLeft: 24 }}>{deductionChain.map((step, index) => <li key={`${index}-${step}`} style={{ marginBottom: 10 }}>{step}</li>)}</ol>
      </Page>}
      {clueGroups.map((clues, pageIndex) => <Page key={pageIndex} compact>
        <PageTitle continued={pageIndex > 0}>Mappa degli indizi (SPOILER)</PageTitle>
        {evidence.length === 0 ? <Text>Questa storia non include ancora indizi strutturati.</Text> : clues.map((clue) => (
          <div key={clue.id || clue.title} style={{ border: '1px solid #9ca3af', padding: 12, marginBottom: 12, breakInside: 'avoid' }}>
            <h2 style={{ fontSize: 17, margin: '0 0 6px' }}>{clue.title || clue.id} · {roundLabel(clue.round)} · {clueTypeLabel(clue.type)}</h2>
            <Text keepTogether>{`Destinatari: ${clue.recipients.join(', ')}\n${clue.content}\n\nCollegamento alla soluzione: ${clue.solutionLink}\nNota organizzatore: ${clue.organizerNote}`}</Text>
          </div>
        ))}
      </Page>)}
    </>
  );
};

const CharacterPdfContent: React.FC<{ character: Character; story: StoryData }> = ({ character, story }) => {
  const receivedClues = getEvidence(story).filter((clue) => clue.recipients.includes(character.name));
  const roundClues = [1, 2, 3].map((round) => receivedClues.filter((clue) => roundLabel(clue.round) === `Round ${round}`));
  const opinions = character.opinionsOnOthers || [];
  return (
    <>
      <Page compact>
        <PageTitle>{character.name} — Scheda iniziale</PageTitle>
        <p>Scheda riservata. Condividi le informazioni indicate come pubbliche.</p>
        <SectionTitle>Descrizione pubblica</SectionTitle>
        <Text>{character.initialDescription}</Text>
        <SectionTitle>Il tuo punto di vista</SectionTitle>
        <Text>{character.relationships}</Text>
      </Page>
      <Page compact>
        <SectionTitle>Le tue opinioni sugli altri</SectionTitle>
        {opinions.length ? <ul>
          {opinions.map(op => <li key={op.characterName}><strong>{op.characterName}: </strong>{op.opinion}</li>)}
        </ul> : <Text>Non hai ancora un’opinione particolare sugli altri personaggi.</Text>}
      </Page>
      <Page compact>
        <SectionTitle>Segreti e motivazioni</SectionTitle>
        <Text>{character.secretsAndMotives}</Text>
      </Page>
      {[1, 2, 3].map((round, index) => (
        <Page key={round} round={round} compact>
          <PageTitle>{character.name} — Round {round}</PageTitle>
          <p style={{ color: '#4b5563', fontStyle: 'italic' }}>Leggi questa sezione soltanto quando l’organizzatore annuncia il round.</p>
          <Text>{[character.round1Info, character.round2Info, character.round3Info][index]}</Text>
          {roundClues[index].length > 0 && <>
            <SectionTitle>Indizi che possiedi</SectionTitle>
            {roundClues[index].map((clue) => (
              <div key={clue.id || clue.title} style={{ borderLeft: '4px solid #b45309', padding: '8px 12px', margin: '12px 0', background: '#fffbeb', breakInside: 'avoid' }}>
                <h3>{clue.title || 'Indizio'}</h3>
                <Text keepTogether>{clue.content}</Text>
              </div>
            ))}
          </>}
        </Page>
      ))}
    </>
  );
};

export default StoryDisplay;
