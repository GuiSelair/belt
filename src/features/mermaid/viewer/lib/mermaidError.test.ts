import { describe, expect, it } from 'vitest';

import { toMermaidError } from './mermaidError';

const code = 'flowchart TD\n  A --> B\n  B -->';

describe('toMermaidError', () => {
  it('uses the jison location and drops the code excerpt', () => {
    const error = Object.assign(
      new Error(
        "Parse error on line 3:\n...A --> B  B -->\n---------------^\nExpecting 'AMP', 'ALPHA', got 'EOF'",
      ),
      { hash: { loc: { first_line: 3, first_column: 6 } } },
    );

    expect(toMermaidError(code, error)).toEqual({
      message: "Parse error: Expecting 'AMP', 'ALPHA', got 'EOF'",
      position: {
        message: "Parse error: Expecting 'AMP', 'ALPHA', got 'EOF'",
        line: 3,
        column: 7,
        offset: 29,
      },
    });
  });

  it('falls back to the line written in the message', () => {
    const result = toMermaidError(code, new Error('Lexical error on line 2.'));

    expect(result.message).toBe('Lexical error');
    expect(result.position).toMatchObject({ line: 2, column: 1 });
    expect(result.position?.offset).toBe(code.indexOf('  A'));
  });

  it('has no position when the error does not point to a line', () => {
    expect(toMermaidError(code, new Error('No diagram type detected'))).toEqual(
      { message: 'No diagram type detected', position: null },
    );
  });
});
