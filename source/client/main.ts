import '#source/client/access/access-dialog.css';
import '#source/client/styles/main.css';
import { loadLinkedPersonId } from '#source/client/access/access-client';
import { startPage } from '#source/client/app/page';

startPage(await loadLinkedPersonId());
