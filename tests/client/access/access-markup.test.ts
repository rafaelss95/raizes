import { beforeEach, expect, test } from 'vitest';
import {
  accessDialogHtml,
  confirmationHtml,
  emailListHtml,
  retryHtml,
} from '#source/client/access/access-markup';
import { setFamily } from '#source/client/family/family-store';
import {
  accessTexts,
  blockEmailText,
  removeEmailText,
  savedTermText,
} from '#source/client/texts/access-texts';
import { AccessKind } from '#source/infrastructure/access-kind';
import { sampleFamily } from '#tests/support/sample-family';

const administrator = {
  addedAt: null,
  addedBy: null,
  email: 'owner@example.test',
  expiresAt: null,
  isAdministrator: true,
  kind: AccessKind.FAMILY,
  personId: null,
};
const friend = {
  addedAt: '2026-03-04T15:00:00.000Z',
  addedBy: 'owner@example.test',
  email: 'friend@example.test',
  expiresAt: null,
  isAdministrator: false,
  kind: AccessKind.FAMILY,
  personId: 'aunt',
};

beforeEach(() => {
  setFamily(sampleFamily);
});

test('lists who manages the access without a remove button', () => {
  const html = emailListHtml([administrator]);
  expect(html).toContain(accessTexts.administrator);
  expect(html).not.toContain('<button');
  expect(html).not.toContain(accessTexts.addedAt);
});

test('lists an e-mail with its date, its author, and a remove button', () => {
  const html = emailListHtml([friend]);
  expect(html).toContain(`${accessTexts.addedAt} 04/03/2026 ${accessTexts.addedBy} owner@`);
  expect(html).toContain(`aria-label="${removeEmailText(friend.email)}"`);
  expect(html).toContain(`data-access-remove="${friend.email}"`);
});

test('offers the living people and marks the linked one', () => {
  const html = emailListHtml([friend]);
  expect(html).toContain('aria-labelledby="access-person-label access-address-0"');
  expect(html).toContain('<option selected value="aunt">Eva do Bosque</option>');
  expect(html).toContain(`<option value="">${accessTexts.nobody}</option>`);
  expect(html).not.toContain('Gil Lago');
});

test('keeps a linked person who has died and forgets one who left the tree', () => {
  const kept = emailListHtml([{ ...friend, personId: 'grandfather' }]);
  const gone = emailListHtml([{ ...friend, personId: 'stranger' }]);
  expect(kept).toContain('<option selected value="grandfather">');
  expect(gone).not.toContain('selected value="stranger"');
});

test('shows the term of a guest in the place of the person', () => {
  const guest = { ...friend, kind: AccessKind.GUEST, personId: null };
  const open = emailListHtml([guest]);
  const ended = emailListHtml([{ ...guest, expiresAt: '2026-03-04T15:00:00.000Z' }]);
  const running = emailListHtml([{ ...guest, expiresAt: '2999-03-04T15:00:00.000Z' }]);
  expect(open).not.toContain('data-access-person');
  expect(open).toContain(`<option selected value="kept">${accessTexts.openTerm}</option>`);
  expect(ended).toContain(savedTermText('04/03/2026', true));
  expect(running).toContain(savedTermText('04/03/2999', false));
});

test('leaves out the author when nobody knows who added the e-mail', () => {
  const html = emailListHtml([{ ...friend, addedBy: null }]);
  expect(html).toContain(`${accessTexts.addedAt} 04/03/2026</span>`);
});

test('escapes what people typed', () => {
  const email = `"<img/src='x'>&"@example.test`;
  const html = emailListHtml([{ ...friend, addedBy: email, email }]);
  const confirmation = confirmationHtml(blockEmailText(email));
  expect(html).not.toContain('<img');
  expect(confirmation).not.toContain('<img');
  expect(confirmation).toContain('&quot;&lt;img/src=&#39;x&#39;&gt;&amp;&quot;@example.test');
});

test('says that the list is empty, is loading, or can be loaded again', () => {
  expect(emailListHtml([])).toContain(accessTexts.emptyList);
  expect(accessDialogHtml()).toContain(accessTexts.loading);
  expect(retryHtml()).toContain(accessTexts.retry);
});
