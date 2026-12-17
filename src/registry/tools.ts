import type { ToolDefinition, ToolGroupId, ToolId } from './types';

export const tools: readonly ToolDefinition[] = [
  {
    id: 'json-beautify',
    name: 'JSON Beautify',
    description:
      'Format JSON with your preferred indentation, without losing big-number precision.',
    groupId: 'beautify',
    href: '/beautify/json',
    relatedToolIds: [
      'json-minify',
      'json-validation',
      'json-to-json-schema',
      'json-stringify',
    ],
  },
  {
    id: 'jsx-beautify',
    name: 'JSX Beautify',
    description:
      'Format JSX and TSX snippets with Prettier, using the options your project uses.',
    groupId: 'beautify',
    href: '/beautify/jsx',
  },
  {
    id: 'xml-beautify',
    name: 'XML Beautify',
    description:
      'Format XML with your preferred indentation, keeping comments and CDATA sections.',
    groupId: 'beautify',
    href: '/beautify/xml',
    relatedToolIds: ['xml-validation', 'xml-to-xsd'],
  },
  {
    id: 'json-minify',
    name: 'JSON Minify',
    description:
      'Strip every optional whitespace from JSON, without losing big-number precision.',
    groupId: 'minify',
    href: '/minify/json',
    relatedToolIds: ['json-beautify', 'json-validation', 'json-stringify'],
  },
  {
    id: 'json-validation',
    name: 'JSON Validation',
    description:
      'Check whether JSON is valid and jump straight to the line and column that breaks it.',
    groupId: 'validation',
    href: '/validation/json',
    relatedToolIds: [
      'json-beautify',
      'json-minify',
      'json-to-json-schema',
      'json-stringify',
    ],
  },
  {
    id: 'xml-validation',
    name: 'XML Validation',
    description:
      'Check XML well-formedness and jump straight to the line and column that breaks it.',
    groupId: 'validation',
    href: '/validation/xml',
    relatedToolIds: ['xml-beautify', 'xml-to-xsd'],
  },
  {
    id: 'sql-validation',
    name: 'SQL Validation',
    description:
      'Check SQL syntax for PostgreSQL, MySQL, Oracle, ClickHouse or SQL Server and compare dialects.',
    groupId: 'validation',
    href: '/validation/sql',
  },
  {
    id: 'xml-to-xsd',
    name: 'XML to XSD',
    description:
      'Generate an XML Schema from a sample document, with occurrence and type inference.',
    groupId: 'transformations',
    href: '/transformations/xml-to-xsd',
    relatedToolIds: ['xml-validation', 'xml-beautify'],
  },
  {
    id: 'json-to-json-schema',
    name: 'JSON to JSON Schema',
    description:
      'Generate a JSON Schema from a sample document, with required properties and format inference.',
    groupId: 'transformations',
    href: '/transformations/json-to-json-schema',
    relatedToolIds: ['json-validation', 'json-beautify'],
  },
  {
    id: 'json-stringify',
    name: 'JSON Stringify',
    description:
      'Turn a JSON.stringify string into formatted JSON, or formatted JSON into a JSON.stringify string.',
    groupId: 'transformations',
    href: '/transformations/json-stringify',
    relatedToolIds: ['json-beautify', 'json-minify', 'json-validation'],
  },
  {
    id: 'sql-aliases',
    name: 'SQL Aliases',
    description:
      'Add AS aliases to every selected column, table and join of a SQL query, keeping its formatting.',
    groupId: 'transformations',
    href: '/transformations/sql-aliases',
  },
  {
    id: 'base64',
    name: 'Base64',
    description: 'Encode text to Base64 or decode Base64 back to UTF-8 text.',
    groupId: 'transformations',
    href: '/transformations/base64',
    relatedToolIds: ['jwt-decoder'],
  },
  {
    id: 'mermaid',
    name: 'Mermaid',
    description:
      'Write or paste Mermaid and explore a live preview of any diagram, with pan, zoom and SVG or PNG export. Flowcharts can also be drawn on an optional canvas.',
    groupId: 'diagrams',
    href: '/diagrams/mermaid',
  },
  {
    id: 'connection-string',
    name: 'Connection String Builder',
    description:
      'Build database connection URIs with suggested parameters and safe percent-encoding.',
    groupId: 'helpers',
    href: '/helpers/connection-string',
    relatedToolIds: ['url'],
  },
  {
    id: 'wsdl-inspector',
    name: 'WSDL Inspector',
    description:
      'Read a SOAP WSDL: bindings, operations, endpoint URLs and a sample request envelope for each operation.',
    groupId: 'helpers',
    href: '/helpers/wsdl-inspector',
    relatedToolIds: ['xml-beautify', 'xml-validation'],
  },
  {
    id: 'jwt-decoder',
    name: 'JWT Decoder',
    description:
      'Read the header and claims of a JWT, with readable dates and expiry status.',
    groupId: 'helpers',
    href: '/helpers/jwt-decoder',
    relatedToolIds: ['base64', 'unix-timestamp'],
  },
  {
    id: 'unix-timestamp',
    name: 'UNIX Timestamp',
    description:
      'Turn a UNIX timestamp into the UTC and local date and time it represents.',
    groupId: 'helpers',
    href: '/helpers/unix-timestamp',
    relatedToolIds: ['jwt-decoder'],
  },
  {
    id: 'csv-editor',
    name: 'CSV Editor',
    description:
      'Edit a spreadsheet, choose whether the first row is a header, then import or export CSV with the separator you pick.',
    groupId: 'helpers',
    href: '/helpers/csv',
  },
  {
    id: 'url',
    name: 'URL',
    description:
      'Encode or decode a URL and edit its query string, including array parameters.',
    groupId: 'helpers',
    href: '/helpers/url',
    relatedToolIds: ['connection-string'],
  },
];

export function getTool(id: ToolId): ToolDefinition {
  const tool = tools.find((candidate) => candidate.id === id);
  if (!tool) throw new Error(`Unknown tool: ${id}`);
  return tool;
}

export function getToolByHref(href: string): ToolDefinition | undefined {
  return tools.find((tool) => tool.href === href);
}

export function getToolsByGroup(groupId: ToolGroupId): ToolDefinition[] {
  return tools.filter((tool) => tool.groupId === groupId);
}

export function getRelatedTools(id: ToolId): ToolDefinition[] {
  return (getTool(id).relatedToolIds ?? []).map(getTool);
}
