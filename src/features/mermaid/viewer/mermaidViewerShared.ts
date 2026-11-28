export const MERMAID_SAMPLE = `flowchart TD
  start([Paste or write Mermaid]) --> parse{Valid syntax?}
  parse -->|Yes| preview[Live preview]
  parse -->|No| error[Error with line and column]
  error --> start
  preview --> explore[Pan and zoom]
  explore --> export[(Download SVG or PNG)]`;
