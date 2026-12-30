const DOCUMENT_TYPE = 'application/vnd.google-apps.document';
const FOLDER_NAME = 'Árvore Genealógica';
const FOLDER_TYPE = 'application/vnd.google-apps.folder';
const PDF_TYPE = 'application/pdf';
const TREE_TYPE = 'application/x-gedcom';

function doPost(event) {
  try {
    const request = JSON.parse(event.postData.contents);
    const actions = { file: saveFile, index: saveIndex, list: listFiles, tree: saveTree };
    return answer({ isSaved: true, ...actions[request.action](request) });
  } catch (error) {
    console.error(error);
    return answer({ isSaved: false });
  }
}

function prepare() {
  const folder = Drive.Files.get(folderId(), { fields: 'webViewLink' });
  console.log(`Pasta pronta: ${folder.webViewLink}`);
}

function answer(content) {
  return ContentService.createTextOutput(JSON.stringify(content)).setMimeType(
    ContentService.MimeType.JSON,
  );
}

function filesWith(key, value) {
  const files = [];
  let pageToken;
  do {
    const page = Drive.Files.list({
      fields: 'nextPageToken, files(id, appProperties)',
      pageSize: 1000,
      ...(pageToken ? { pageToken } : {}),
      q: `trashed = false and appProperties has { key='${key}' and value='${value}' }`,
    });
    files.push(...page.files);
    pageToken = page.nextPageToken;
  } while (pageToken);
  return files;
}

function folderId() {
  const [folder] = filesWith('kind', 'folder');
  return (
    folder ??
    Drive.Files.create({
      appProperties: { kind: 'folder' },
      mimeType: FOLDER_TYPE,
      name: FOLDER_NAME,
    })
  ).id;
}

function listFiles() {
  const files = {};
  for (const { appProperties, id } of filesWith('kind', 'document')) {
    files[appProperties.document] = { digest: appProperties.digest, driveId: id };
  }
  return { files };
}

function save(existing, description, blob) {
  return existing
    ? Drive.Files.update(description, existing.id, blob)
    : Drive.Files.create({ ...description, parents: [folderId()] }, blob);
}

function saveFile({ content, digest, id, name }) {
  if (!/^[\w-]+$/.test(id)) {
    throw new Error('The id of the document is not valid.');
  }
  const blob = Utilities.newBlob(Utilities.base64Decode(content), PDF_TYPE, name);
  const [existing] = filesWith('document', id);
  const file = save(
    existing,
    { appProperties: { digest, document: id, kind: 'document' }, mimeType: PDF_TYPE, name },
    blob,
  );
  return { driveId: file.id };
}

function saveIndex({ html, name }) {
  const [existing] = filesWith('kind', 'index');
  save(
    existing,
    { appProperties: { kind: 'index' }, mimeType: DOCUMENT_TYPE, name: `00 ${name}` },
    Utilities.newBlob(html, 'text/html', name),
  );
  return {};
}

function saveTree({ content, name }) {
  const [existing] = filesWith('kind', 'tree');
  save(
    existing,
    { appProperties: { kind: 'tree' }, mimeType: TREE_TYPE, name },
    Utilities.newBlob(content, TREE_TYPE, name),
  );
  return {};
}
