import { expect, test } from 'vitest';
import {
  accessDialogHtml,
  confirmationHtml,
  emailListHtml,
  retryHtml,
} from '#source/client/access/access-markup';
import { accessTexts, blockEmailText, removeEmailText } from '#source/client/texts/access-texts';

const administrator = {
  addedAt: null,
  addedBy: null,
  email: 'owner@example.test',
  isAdministrator: true,
};
const friend = {
  addedAt: '2026-03-04T15:00:00.000Z',
  addedBy: 'owner@example.test',
  email: 'friend@example.test',
  isAdministrator: false,
};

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
