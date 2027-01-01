import { EvidenceStrength } from '#source/client/family/evidence-strength';
import { escapedHtml } from '#source/client/page/dom';
import { evidenceTexts } from '#source/client/texts/evidence-texts';

const strengths = [EvidenceStrength.STRONG, EvidenceStrength.MEDIUM, EvidenceStrength.WEAK];
const strengthNames = new Map<string, EvidenceStrength>(
  strengths.map((strength) => [strength, strength]),
);

export function evidenceBarsHtml(strength: EvidenceStrength): string {
  return `<span aria-hidden="true" class="evidence-bars" data-strength="${strength}"><i class="evidence-bar"></i><i class="evidence-bar"></i><i class="evidence-bar"></i></span>`;
}

export function evidenceButtonHtml(strength: EvidenceStrength): string {
  const { short } = evidenceTexts.levels[strength];
  return `<button class="evidence-button" data-evidence="${strength}" type="button">${short}${evidenceBarsHtml(strength)}<span class="spoken">${evidenceTexts.explain}</span><span aria-hidden="true" class="evidence-mark">?</span></button>`;
}

export function evidenceHtml(chosen: string): string {
  const rows = strengths
    .map((strength) => rowHtml(strength, strength === strengthNames.get(chosen)))
    .join('');
  return `<p class="evidence-intro">${escapedHtml(evidenceTexts.intro)}</p><ul class="evidence-levels">${rows}</ul><p class="evidence-example">${evidenceTexts.weakestParent}</p>`;
}

function rowHtml(strength: EvidenceStrength, isChosen: boolean): string {
  const { example, meaning, name } = evidenceTexts.levels[strength];
  return `<li class="evidence-level" ${isChosen ? 'data-chosen="true"' : ''}>${evidenceBarsHtml(strength)}<div><b class="evidence-name">${name}</b><p class="evidence-meaning">${meaning}</p><p class="evidence-example">${example}</p></div></li>`;
}
