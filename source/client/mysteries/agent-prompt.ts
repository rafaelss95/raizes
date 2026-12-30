import type { FamilyDocument, Hypothesis } from '#source/client/family/family-types';
import type { TextCheck } from '#source/client/guest/private-texts';
import type { Mystery } from '#source/client/mysteries/mysteries';
import { family, findPerson, personOf } from '#source/client/family/family-store';
import { searchedNames } from '#source/client/family/names';
import { childIds, partnerIds } from '#source/client/family/relatives';
import { privateTextCheck } from '#source/client/guest/private-texts';
import { deceasedIds } from '#source/client/mysteries/gaps';
import { gapText, knownFacts, routeText } from '#source/client/mysteries/mystery-question';
import { agentPromptText } from '#source/client/texts/agent-prompt-text';

const BLOCK_TAG_PATTERN = /<\/?(?:br|dd|details|div|dl|dt|li|p|summary|ul)\b[^>]*>/gu;
const SENTENCE_END_PATTERN = /[.!?]$/u;
const SHEET_PATTERN = /, (?:folha|imagem) .*$/u;
const SITE_START = 'https://';
const SPACES_PATTERN = /\s+/gu;
const TAG_PATTERN = /<[^>]*>/gu;

export function agentPrompt({ gaps, hypotheses, personId, question, routes }: Mystery): string {
  const isPrivate = privateTextCheck(family());
  const person = findPerson(personId);
  return agentPromptText({
    consulted: documentsAbout(personId).map((document) => documentText(document)),
    facts: person == null ? [] : knownFacts(person).map(({ label, text }) => `${label}: ${text}`),
    hypotheses: openTexts(
      hypotheses.map((hypothesis) => hypothesisText(hypothesis)),
      isPrivate,
    ),
    missing: gaps.map((gap) => gapText(gap)),
    names: personId == null ? [] : namesToTry(personId),
    notes: openTexts(person?.notes ?? [], isPrivate),
    question,
    routes: routes.map((route) => {
      const { collections, reason, title, where } = routeText(route);
      const shelf = collections.length === 0 ? '' : ` ${collections}.`;
      return `${title}: ${where}.${shelf} ${reason}`;
    }),
  });
}

export function documentsAbout(personId: string | null): ReadonlyArray<FamilyDocument> {
  const titles = new Set<string>();
  return family().documents.filter(({ partnerId, people, personId: ownerId, title }) => {
    const isAbout =
      personId != null && [ownerId, partnerId, ...people].some((id) => id === personId);
    const stem = documentStem(title);
    const isNew = isAbout && !titles.has(stem);
    if (isNew) {
      titles.add(stem);
    }
    return isNew;
  });
}

export function documentStem(title: string): string {
  return title.replace(SHEET_PATTERN, '');
}

function documentText({ address, location, title }: FamilyDocument): string {
  const link = address.startsWith(SITE_START) ? ` ${address}` : '';
  return `${documentStem(title)}. ${location}.${link}`;
}

function hypothesisText({ badge, bodyHtml, title }: Hypothesis): string {
  const text = bodyHtml
    .replaceAll(BLOCK_TAG_PATTERN, ' ')
    .replaceAll(TAG_PATTERN, '')
    .replaceAll(SPACES_PATTERN, ' ')
    .trim();
  const heading = SENTENCE_END_PATTERN.test(title) ? title : `${title}.`;
  return `[${badge}] ${heading} ${text}`;
}

function namesToTry(id: string): ReadonlyArray<string> {
  const { father, mother } = personOf(id);
  const relatives = deceasedIds([[father, mother], partnerIds(id), childIds(id)].flat());
  return [id, ...relatives].map((each) => [...new Set(searchedNames(personOf(each)))].join(', '));
}

function openTexts(texts: ReadonlyArray<string>, isPrivate: TextCheck): ReadonlyArray<string> {
  return texts.filter((text) => !isPrivate(text));
}
