// Makes the pictures of /docs/tools/versions-templates/. See tools.mjs.
import { capture } from './tools.mjs';

await capture('versions-templates', async (t) => {
  await t.book('Plan', { Budget: [['Item', 'Plan'], ['Rent', '900'], ['Food', '400'], ['Travel', '150']] }, { width: 760, height: 900 });
  await t.menu('File', 'Save a version…');
  const save = t.dialog();
  await save.getByRole('textbox').first().fill('Before the new prices');
  await t.saveDialog('save-version', 'The dialog that saves a version, with the name Before the new prices', save);
  await t.button('Save version', save);
  await t.wait(1200); await t.closeMessages();
  await t.go('B2'); await t.type('950'); await t.press('Enter');
  await t.menu('File', 'Versions'); await t.wait(700);
  await t.saveDialog('versions', 'The list of versions, with Open, Restore and Delete', t.dialog('Versions'), 620);
  await t.press('Escape');
  await t.menu('File', 'New from template…'); await t.wait(700);
  await t.saveDialog('templates', 'The seven built-in templates, and the place of your own', t.dialog(), 620);
});
