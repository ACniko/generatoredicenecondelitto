import test from 'node:test';
import assert from 'node:assert/strict';
import Module from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { makeTextPdf } from '../services/pdfExport.ts';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const componentPath = path.join(projectRoot, 'components', 'StoryDisplay.tsx');
const compiled = await build({
  entryPoints: [componentPath],
  bundle: true,
  platform: 'node',
  format: 'cjs',
  packages: 'external',
  write: false,
});
const componentModule = new Module(componentPath);
componentModule.filename = componentPath;
componentModule.paths = Module._nodeModulePaths(path.dirname(componentPath));
componentModule._compile(compiled.outputFiles[0].text, componentPath);
const StoryDisplay = componentModule.exports.default;

function makeStory(count) {
  const names = Array.from({ length: count }, (_, i) => `Ospite ${i + 1}`);
  const detail = Array.from({ length: 45 }, (_, i) => `dettaglio${i + 1}`).join(' ');
  const characterOverviews = names.map((name, i) => `${name}: ritratto pubblico ${i + 1} con una relazione visibile. ${detail}`);
  const evidence = names.flatMap((name, i) => [1, 2, 3].map((round) => ({
    id: `prova-${i + 1}-${round}`,
    title: `Prova ${i + 1} round ${round}`,
    round,
    recipients: [name],
    type: 'corroborating',
    content: `Contenuto integrale della prova ${i + 1}-${round}. ${detail}`,
    solutionLink: `Collegamento unico ${i + 1}-${round}.`,
    organizerNote: `Nota riservata ${i + 1}-${round}.`,
  })));
  return {
    title: 'Il caso della villa',
    commonDocument: {
      introduction: 'Introduzione comune.',
      crimeSceneMapDescription: 'Scena del crimine.',
      characterOverviews: characterOverviews.join('\n\n'),
    },
    characters: names.map((name, i) => ({
      name,
      isCulprit: i === 0,
      initialDescription: `Profilo pubblico ${name}.`,
      relationships: `Relazioni di ${name}.`,
      opinionsOnOthers: names.filter((other) => other !== name).map((characterName) => ({ characterName, opinion: `Opinione di ${name} su ${characterName}.` })),
      secretsAndMotives: `Segreto di ${name}.`,
      round1Info: `Round uno di ${name}.`,
      round2Info: `Round due di ${name}.`,
      round3Info: `Round tre di ${name}.`,
    })),
    evidence,
    solution: { culprits: [names[0]], motive: 'Movente.', how: 'Metodo.', backstory: 'Retroscena.', deductionChain: Array.from({ length: 4 }, (_, i) => `Passaggio deduttivo ${i + 1}.`) },
  };
}

const pagesFrom = (markup) => [...markup.matchAll(/<section class="pdf-page"[^>]*>([\s\S]*?)<\/section>/g)].map((match) => match[1]);

const pdfPagesFrom = (pdf) => pdf.internal.pages.slice(1).map((page) => page.join('\n'));

test('consecutive headings stay with the first lines of their content', async () => {
  const pdf = await makeTextPdf([
    { type: 'text', text: Array.from({ length: 42 }, (_, index) => `Linea ${index}`).join('\n') },
    { type: 'heading', text: 'Ricostruzione verificata' },
    { type: 'heading', text: 'Retroscena completo' },
    { type: 'text', text: 'Il primo fatto\nIl secondo fatto.' },
  ]);
  const page = pdfPagesFrom(pdf).find((text) => text.includes('Ricostruzione verificata'));
  assert.match(page, /Retroscena completo/);
  assert.match(page, /Il primo fatto/);
});

test('a long paragraph does not leave a single stranded line on its final page', async () => {
  const lines = Array.from({ length: 50 }, (_, index) => `Passaggio ${index + 1}`);
  const pdf = await makeTextPdf([{ type: 'text', text: lines.join('\n') }]);
  const finalPage = pdfPagesFrom(pdf).at(-1);
  for (const line of lines.slice(-3)) assert.ok(finalPage.includes(`(${line})`));
});

test('a short clue card stays intact on the same page as its heading', async () => {
  const contents = Array.from({ length: 10 }, (_, index) => `Fatto verificabile ${index + 1}`);
  const pdf = await makeTextPdf([
    { type: 'text', text: Array.from({ length: 40 }, (_, index) => `Linea ${index}`).join('\n') },
    { type: 'heading', text: 'Registro della biblioteca' },
    { type: 'text', text: contents.join('\n'), keepTogether: true },
  ]);
  const page = pdfPagesFrom(pdf).find(text => text.includes('Registro della biblioteca'));
  for (const line of contents) assert.ok(page?.includes(`(${line})`));
});

test('the full player export starts each round on a fresh page', async () => {
  const titles = ['Scheda iniziale', 'Round 1', 'Round 2', 'Round 3'];
  const pdf = await makeTextPdf(titles.flatMap((text, index) => [
    { type: 'title', text, breakBefore: index > 0 },
    { type: 'text', text: `I fatti della scheda ${index + 1}` },
  ]), { compact: true });
  const pages = pdfPagesFrom(pdf);
  assert.equal(pages.length, 4);
  titles.forEach((title, index) => assert.equal(pages.findIndex(page => page.includes(`(${title})`)), index));
});

test('organizer recovery identifies assigned evidence without exposing instructions to players', () => {
  const story = makeStory(4);
  const decisiveClue = story.evidence.find(({ round, recipients }) => round === 2 && recipients[0] === 'Ospite 2');
  decisiveClue.type = 'decisive';
  const motiveClue = story.evidence.find(({ round, recipients }) => round === 3 && recipients[0] === 'Ospite 3');
  story.casePlan = { motiveClueId: motiveClue.id };

  const markup = renderToStaticMarkup(React.createElement(StoryDisplay, { story, onReset() {} }));
  const pages = pagesFrom(markup);
  const recovery = pages.find((page) => page.includes('Recupero degli indizi'));
  assert.ok(recovery);
  assert.match(recovery, /SPOILER/);
  assert.match(recovery, /si blocca/);
  assert.match(recovery, /fine del round/);
  for (const clue of [decisiveClue, motiveClue]) {
    assert.ok(recovery.includes(clue.title));
    assert.ok(recovery.includes(clue.recipients[0]));
    assert.ok(recovery.includes(clue.content));
  }
  assert.equal(pages.filter((page) => page.includes('Recupero degli indizi')).length, 1);
  const publicPages = pages.slice(0, pages.findIndex((page) => page.includes('Guida dell’organizzatore')));
  assert.ok(publicPages.length > 0);
  assert.ok(publicPages.every((page) => !page.includes(decisiveClue.content) && !page.includes('SPOILER')));
  const unrelatedRound = pages.find((page) => page.includes('Ospite 1 — Round 2'));
  assert.ok(unrelatedRound && !unrelatedRound.includes(decisiveClue.content));
});

test('older saved stories without structured clues still offer all character round materials', () => {
  const story = makeStory(4);
  delete story.evidence;
  delete story.solution.deductionChain;
  delete story.characters[0].opinionsOnOthers;
  const pages = pagesFrom(renderToStaticMarkup(React.createElement(StoryDisplay, { story, onReset() {} })));
  assert.ok(pages.some((page) => page.includes('Questa storia non include ancora indizi strutturati.')));
  for (const round of [1, 2, 3]) assert.ok(pages.some((page) => page.includes(`Ospite 1 — Round ${round}`)));
});

for (const count of [4, 5, 8, 12]) {
  test(`${count} guests retain six character pages and bounded common and clue pages`, () => {
    const story = makeStory(count);
    const pages = pagesFrom(renderToStaticMarkup(React.createElement(StoryDisplay, { story, onReset() {} })));
    const commonCount = 2 + Math.ceil(count / 4);
    const clueCount = Math.ceil(story.evidence.length / 2);
    const solutionStart = commonCount + 3;
    const characterStart = solutionStart + 3 + clueCount;
    assert.equal(pages.length, characterStart + count * 6);

    const overviewPages = pages.slice(2, commonCount);
    for (const page of overviewPages) {
      const entries = story.characters.filter(({ name }) => page.includes(`ritratto pubblico ${Number(name.split(' ')[1])} con`));
      assert.ok(entries.length > 0 && entries.length <= 4, `cast page contains ${entries.length} entries`);
    }
    for (const overview of story.commonDocument.characterOverviews.split('\n\n')) {
      assert.equal(overviewPages.filter((page) => page.includes(overview)).length, 1);
    }

    const cluePages = pages.slice(solutionStart + 3, characterStart);
    for (const page of cluePages) {
      assert.match(page, /SPOILER/);
      const cards = (page.match(/Nota organizzatore:/g) || []).length;
      assert.ok(cards > 0 && cards <= 2, `clue page contains ${cards} cards`);
    }
    const clueMarkup = cluePages.join('');
    for (const clue of story.evidence) {
      for (const value of [clue.title, clue.content, clue.recipients[0], clue.solutionLink, clue.organizerNote]) {
        assert.ok(clueMarkup.includes(value), `missing ${value}`);
      }
    }

    for (let i = 0; i < count; i += 1) {
      const packet = pages.slice(characterStart + i * 6, characterStart + (i + 1) * 6);
      assert.equal(packet.length, 6);
      assert.match(packet[0], /Descrizione pubblica/);
      assert.match(packet[1], /Le tue opinioni sugli altri/);
      assert.match(packet[2], /Segreti e motivazioni/);
      for (let round = 1; round <= 3; round += 1) assert.match(packet[round + 2], new RegExp(`Round ${round}`));
    }
  });
}
