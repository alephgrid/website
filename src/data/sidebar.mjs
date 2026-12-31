// The docs, in reading order. The sidebar of the docs and the page lists of llms.txt both come from here.
import { functionReference } from '../lib/function-catalog.mjs';

export const sidebar = [
  {
    label: 'Getting started',
    items: [
      { label: 'Install and first workbook', slug: 'docs/getting-started' },
      { label: 'Importing and exporting', slug: 'docs/importing-data' },
      { label: 'Which tool for which job', slug: 'docs/which-tool' },
    ],
  },
  {
    label: 'Guides',
    items: [
      { label: 'Clean a big file', slug: 'docs/guides/clean-a-big-file' },
      { label: 'From a database to a report', slug: 'docs/guides/database-to-report' },
      { label: 'Let an agent fix a column', slug: 'docs/guides/agent-fixes-a-column' },
      { label: 'A monthly report', slug: 'docs/guides/monthly-report' },
      { label: 'Your own function', slug: 'docs/guides/own-function' },
    ],
  },
  {
    label: 'Connect your data',
    items: [
      { label: 'Overview', slug: 'docs/connect/overview' },
      { label: 'Files', slug: 'docs/connect/files' },
      { label: 'Postgres', slug: 'docs/connect/postgres' },
      { label: 'MySQL and MariaDB', slug: 'docs/connect/mysql' },
      { label: 'ADBC drivers', slug: 'docs/connect/adbc' },
      { label: 'Redshift', slug: 'docs/connect/redshift' },
      { label: 'Snowflake', slug: 'docs/connect/snowflake' },
      { label: 'BigQuery', slug: 'docs/connect/bigquery' },
      { label: 'Salesforce', slug: 'docs/connect/salesforce' },
      { label: 'Online spreadsheets', slug: 'docs/connect/online-spreadsheets' },
      { label: 'S3', slug: 'docs/connect/s3' },
      { label: 'Lake connections', slug: 'docs/connect/lake-connections' },
    ],
  },
  {
    label: 'Spreadsheets',
    items: [
      { label: 'Spreadsheets and formulas', slug: 'docs/spreadsheets' },
      { label: 'Table formulas', slug: 'docs/table-formulas' },
      { label: 'Your own functions', slug: 'docs/functions' },
      { label: 'Python functions', slug: 'docs/python-functions' },
    ],
  },
  {
    label: 'Everyday tools',
    items: [
      { label: 'Enter and check data', slug: 'docs/tools/enter-data' },
      { label: 'Format cells', slug: 'docs/tools/format-cells' },
      { label: 'Conditional formatting', slug: 'docs/tools/conditional-formatting' },
      { label: 'Sort, filter and find', slug: 'docs/tools/sort-filter-find' },
      { label: 'Clean up data', slug: 'docs/tools/clean-data' },
      { label: 'Tables on a sheet', slug: 'docs/tools/tables' },
      { label: 'Pivot tables', slug: 'docs/tools/pivot-tables' },
      { label: 'Charts and sparklines', slug: 'docs/tools/charts' },
      { label: 'Subtotals and groups', slug: 'docs/tools/subtotals-groups' },
      { label: 'What-if tools', slug: 'docs/tools/what-if' },
      { label: 'Check formulas', slug: 'docs/tools/check-formulas' },
      { label: 'Locks and protection', slug: 'docs/tools/protect' },
      { label: 'Versions and templates', slug: 'docs/tools/versions-templates' },
      { label: 'Notes, links and pictures', slug: 'docs/tools/notes-links-pictures' },
      { label: 'Print and page setup', slug: 'docs/tools/print' },
      { label: 'Views and panes', slug: 'docs/tools/views' },
    ],
  },
  {
    label: 'Data',
    items: [
      { label: 'Big tables', slug: 'docs/big-tables' },
      { label: 'Analyze without SQL', slug: 'docs/analyze' },
      { label: 'The SQL workspace', slug: 'docs/sql-workspace' },
    ],
  },
  {
    label: 'Running Alephgrid',
    items: [
      { label: 'Self-hosting', slug: 'docs/self-hosting' },
      { label: 'Collaboration and teams', slug: 'docs/teams' },
      { label: 'Operations', slug: 'docs/operations' },
      { label: 'Agents over MCP', slug: 'docs/agents-mcp' },
    ],
  },
  {
    label: 'Reference',
    items: [
      { label: 'CLI and configuration', slug: 'docs/reference/cli' },
      { label: 'Every server option', slug: 'docs/reference/options' },
      { label: 'Formula compatibility', slug: 'docs/reference/formulas' },
      { label: 'Keyboard shortcuts', slug: 'docs/reference/keyboard' },
      { label: 'File compatibility', slug: 'docs/reference/files' },
      { label: 'Limits and systems', slug: 'docs/reference/limits' },
      { label: 'Versioning policy', slug: 'docs/reference/versioning' },
      { label: 'Read these docs from your agent', slug: 'docs/docs-mcp' },
      functionReference,
    ],
  },
];
