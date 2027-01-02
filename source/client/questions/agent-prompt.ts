import type { FamilyDocument, Hypothesis } from '#source/client/family/family-types';
import type { TextCheck } from '#source/client/guest/private-texts';
import type { Question } from '#source/client/questions/questions';
import type { AgentPrompt } from '#source/client/texts/agent-prompt-text';
import { family, findPerson, personOf } from '#source/client/family/family-store';
import { readableDocuments } from '#source/client/family/readable-documents';
import { childIds, partnerIds } from '#source/client/family/relatives';
import { privateTextCheck } from '#source/client/guest/private-texts';
import { plainHtml } from '#source/client/page/plain-html';
import { deceasedIds } from '#source/client/questions/gaps';
import { gapText, knownFacts, routeText } from '#source/client/questions/question-title';
import { namesToSearch } from '#source/client/questions/spellings';
import { agentPromptText } from '#source/client/texts/agent-prompt-text';
import { withoutHealth } from '#source/client/texts/health-texts';

const SENTENCE_END_PATTERN = /[.!?]$/u;
const SHEET_PATTERN = /, (?:folha|imagem) .*$/u;
const SITE_START = 'https://';

export function agentPrompt(question: Question): string {
  return agentPromptText(promptOf(question));
}

export function promptOf({ gaps, hypotheses, personId, routes, title }: Question): AgentPrompt {
  const isPrivate = privateTextCheck(family());
  const person = findPerson(personId);
  const facts = person == null ? [] : knownFacts(person);
  return {
    consulted: openTexts(
      documentsAbout(personId).map((document) => documentText(document)),
      isPrivate,
    ),
    facts: facts.map(({ label, text }) => `${label}: ${withoutHealth(text)}`),
    hypotheses: openTexts(
      hypotheses.map((hypothesis) => hypothesisText(hypothesis)),
      isPrivate,
    ),
    missing: gaps.map((gap) => gapText(gap)),
    names: personId == null ? [] : namesToTry(personId),
    notes: openTexts(person?.notes ?? [], isPrivate),
    question: title,
    routes: routes.map((route) => {
      const { collections, reason, title: record, where } = routeText(route);
      const shelf = collections.length === 0 ? '' : ` ${collections}.`;
      return `${record}: ${where}.${shelf} ${reason}`;
    }),
    searchHints: openTexts([person?.searchHint ?? []].flat(), isPrivate),
  };
}

export function documentsAbout(personId: string | null): ReadonlyArray<FamilyDocument> {
  const titles = new Set<string>();
  return readableDocuments().filter(({ ownerIds, people, title }) => {
    const isAbout = personId != null && [ownerIds, people].flat().includes(personId);
    const stem = documentStem(title);
    const isNew = isAbout && !titles.has(stem);
    if (isNew) {
      titles.add(stem);
    }
    return isNew;
  });
}

export function areDeceased(ids: ReadonlyArray<string>): boolean {
  return deceasedIds(ids).length === ids.length;
}

export function documentStem(title: string): string {
  return title.replace(SHEET_PATTERN, '');
}

function documentText({ address, location, title }: FamilyDocument): string {
  const link = address.startsWith(SITE_START) ? ` ${address}` : '';
  return `${documentStem(title)}. ${location}.${link}`;
}

function healthlessText(text: string): ReadonlyArray<string> {
  const shown = withoutHealth(text);
  return shown.length === 0 ? [] : [shown];
}

function hypothesisText({ badge, bodyHtml, title }: Hypothesis): string {
  const heading = SENTENCE_END_PATTERN.test(title) ? title : `${title}.`;
  return `[${badge}] ${heading} ${plainHtml(bodyHtml)}`;
}

function namesToTry(id: string): ReadonlyArray<string> {
  const { father, mother } = personOf(id);
  const relatives = deceasedIds([[father, mother], partnerIds(id), childIds(id)].flat());
  return [id, ...relatives].map((each) => namesToSearch(personOf(each)).join(', '));
}

function openTexts(texts: ReadonlyArray<string>, isPrivate: TextCheck): ReadonlyArray<string> {
  return texts.flatMap((text) => (isPrivate(text) ? [] : healthlessText(text)));
}
