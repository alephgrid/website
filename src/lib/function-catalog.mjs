// The function catalog of the product, sorted into what the site shows. The reference pages
// (scripts/make-function-docs.mjs), the docs sidebar and the home page all read it here.
import catalog from '../data/function-catalog.json' with { type: 'json' };

export const root = 'docs/reference/functions';
export { catalog };

const byName = (/** @type {{ name: string }} */ a, /** @type {{ name: string }} */ b) => (a.name < b.name ? -1 : 1);
export const functions = [...catalog.functions].sort(byName);

export const isCalculated = (f) => f.sheet_status === 'registered';
export const isUnavailable = (f) => f.sheet_status === 'not_available';
export const isReviewed = (f) => isCalculated(f) && f.argument_modes !== 'Not reviewed.';
export const inTables = (f) => f.table_status === 'supported';

/** NETWORKDAYS.INTL has the address networkdays-intl. INDEX is index-function: index is the page of the folder. */
export const slugOf = (/** @type {string} */ name) => (name === 'INDEX' ? 'index-function' : name.toLowerCase().replace(/[^a-z0-9]+/g, '-'));

// Most names of categories are used as they are. These say more to a reader.
const labels = { Date: 'Date and time', Filter: 'Filter and sort', Google: 'Query and online', Info: 'Information', Parser: 'Conversion' };

/** Categories with at least one function that the engine knows, by label; "Other" comes last. */
export const categories = [...new Set(functions.filter((f) => isCalculated(f) || isUnavailable(f)).map((f) => f.category))]
  .map((id) => {
    const label = labels[id] ?? id;
    const known = functions.filter((f) => f.category === id);
    return {
      label,
      title: `${label} functions`,
      // The ending keeps these apart from the functions DATE, FILTER, LOOKUP and TEXT.
      slug: `${slugOf(label)}-functions`,
      calculated: known.filter(isCalculated),
      reviewed: known.filter(isReviewed),
      unavailable: known.filter(isUnavailable),
    };
  })
  .sort((a, b) => Number(a.label === 'Other') - Number(b.label === 'Other') || (a.label < b.label ? -1 : 1));

/** The sidebar group: the index, then one closed group a category with its page and its reviewed functions. */
export const functionReference = {
  label: 'Function reference',
  collapsed: true,
  items: [
    { label: 'About the reference', slug: root },
    ...categories.map(({ label, title, slug, reviewed }) => {
      const page = { label: reviewed.length ? `All ${title[0].toLowerCase()}${title.slice(1)}` : label, slug: `${root}/${slug}` };
      if (!reviewed.length) return page;
      return { label, collapsed: true, items: [page, ...reviewed.map(({ name }) => ({ label: name, slug: `${root}/${slugOf(name)}` }))] };
    }),
  ],
};
