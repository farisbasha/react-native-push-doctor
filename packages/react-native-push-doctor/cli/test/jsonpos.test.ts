import { parseJsonWithPositions } from '../src/payload/jsonpos';

const pos = (text: string, ptr: string) =>
  parseJsonWithPositions(text).positions.get(ptr);

describe('parseJsonWithPositions', () => {
  const doc = [
    '{',
    '  "a": {',
    '    "b": 1',
    '  },',
    '  "list": [true, null, 3],',
    '  "rows": [',
    '    { "x": "y" },',
    '    [false]',
    '  ]',
    '}',
  ].join('\n');

  it('maps pointers in a multi-line, indented document to 1-based line and column', () => {
    const { positions } = parseJsonWithPositions(doc);
    expect(positions.get('')).toEqual({ line: 1, column: 1 });
    expect(positions.get('/a')).toEqual({ line: 2, column: 3 });
    expect(positions.get('/a/b')).toEqual({ line: 3, column: 5 });
    expect(positions.get('/list')).toEqual({ line: 5, column: 3 });
    expect(positions.get('/list/0')).toEqual({ line: 5, column: 12 });
    expect(positions.get('/list/1')).toEqual({ line: 5, column: 18 });
    expect(positions.get('/list/2')).toEqual({ line: 5, column: 24 });
  });

  it('points object members at the key, not the value', () => {
    // The value of "a" (the "{") is on line 2, column 8; the key is at column 3.
    expect(pos(doc, '/a')).toEqual({ line: 2, column: 3 });
    // "b": 1 -> the value 1 is at column 10, the key at column 5.
    expect(pos(doc, '/a/b')).toEqual({ line: 3, column: 5 });
  });

  it('points array elements at the element itself, including nested objects and arrays', () => {
    expect(pos(doc, '/rows')).toEqual({ line: 6, column: 3 });
    expect(pos(doc, '/rows/0')).toEqual({ line: 7, column: 5 });
    expect(pos(doc, '/rows/0/x')).toEqual({ line: 7, column: 7 });
    expect(pos(doc, '/rows/1')).toEqual({ line: 8, column: 5 });
    expect(pos(doc, '/rows/1/0')).toEqual({ line: 8, column: 6 });
  });

  it('records exactly one entry per value and nothing else', () => {
    expect([...parseJsonWithPositions(doc).positions.keys()].sort()).toEqual(
      [
        '',
        '/a',
        '/a/b',
        '/list',
        '/list/0',
        '/list/1',
        '/list/2',
        '/rows',
        '/rows/0',
        '/rows/0/x',
        '/rows/1',
        '/rows/1/0',
      ].sort()
    );
  });

  it('escapes "/" as ~1 and "~" as ~0 in pointer keys', () => {
    const text = '{"a/b": 1, "m~n": 2, "~1": 3, "c": {"d/e~f": 4}}';
    const { positions } = parseJsonWithPositions(text);
    expect(positions.get('/a~1b')).toEqual({ line: 1, column: 2 });
    expect(positions.get('/m~0n')).toEqual({ line: 1, column: 12 });
    // "~" is escaped before "/", so a literal "~1" key becomes "~01", not "/".
    expect(positions.get('/~01')).toEqual({ line: 1, column: 22 });
    expect(positions.get('/c/d~1e~0f')).toEqual({ line: 1, column: 37 });
    expect(positions.has('/a/b')).toBe(false);
    expect(positions.has('/m~n')).toBe(false);
  });

  it('decodes \\u escapes in keys before building the pointer', () => {
    // "a\u002fb" is the key "a/b".
    const text = '{"a\\u002fb": 1, "k": 2}';
    expect(pos(text, '/a~1b')).toEqual({ line: 1, column: 2 });
    expect(pos(text, '/k')).toEqual({ line: 1, column: 17 });
  });

  it('does not shift later positions for escaped quotes, backslashes and \\n inside strings', () => {
    const text = [
      '{',
      '  "q\\"k": "v\\"al\\nue\\\\",',
      '  "after": {"x": "\\\\"},',
      '  "end": 0',
      '}',
    ].join('\n');
    const { value, positions } = parseJsonWithPositions(text);
    expect(value).toEqual({
      'q"k': 'v"al\nue\\',
      'after': { x: '\\' },
      'end': 0,
    });
    expect(positions.get('/q"k')).toEqual({ line: 2, column: 3 });
    expect(positions.get('/after')).toEqual({ line: 3, column: 3 });
    expect(positions.get('/after/x')).toEqual({ line: 3, column: 13 });
    // An escaped \n is two characters in the source, not a line break.
    expect(positions.get('/end')).toEqual({ line: 4, column: 3 });
  });

  it('counts columns in UTF-16 code units for non-ASCII text', () => {
    // "é" and "日本" are one unit each per character; the emoji is a surrogate pair (two units).
    const text = '{"é": "日本", "k": 1, "e": "😀", "z": 2}';
    expect(pos(text, '/é')).toEqual({ line: 1, column: 2 });
    expect(pos(text, '/k')).toEqual({ line: 1, column: 13 });
    expect(pos(text, '/e')).toEqual({ line: 1, column: 21 });
    expect(pos(text, '/z')).toEqual({ line: 1, column: 32 });
  });

  it('handles CRLF line endings', () => {
    const text = '{\r\n  "a": {\r\n    "b": [1,\r\n      2]\r\n  }\r\n}\r\n';
    const { positions } = parseJsonWithPositions(text);
    expect(positions.get('/a')).toEqual({ line: 2, column: 3 });
    expect(positions.get('/a/b')).toEqual({ line: 3, column: 5 });
    expect(positions.get('/a/b/0')).toEqual({ line: 3, column: 11 });
    expect(positions.get('/a/b/1')).toEqual({ line: 4, column: 7 });
  });

  it('handles empty {} and [], numbers, true, false and null without throwing', () => {
    const text = [
      '{',
      '  "o": {},',
      '  "l": [],',
      '  "n": -1.5e3,',
      '  "t": true,',
      '  "f": false,',
      '  "z": null,',
      '  "nested": [{}, [], 0],',
      '  "last": 1',
      '}',
    ].join('\n');
    const { positions } = parseJsonWithPositions(text);
    expect(positions.get('/o')).toEqual({ line: 2, column: 3 });
    expect(positions.get('/l')).toEqual({ line: 3, column: 3 });
    expect(positions.get('/n')).toEqual({ line: 4, column: 3 });
    expect(positions.get('/t')).toEqual({ line: 5, column: 3 });
    expect(positions.get('/f')).toEqual({ line: 6, column: 3 });
    expect(positions.get('/z')).toEqual({ line: 7, column: 3 });
    expect(positions.get('/nested/0')).toEqual({ line: 8, column: 14 });
    expect(positions.get('/nested/1')).toEqual({ line: 8, column: 18 });
    expect(positions.get('/nested/2')).toEqual({ line: 8, column: 22 });
    expect(positions.get('/last')).toEqual({ line: 9, column: 3 });
    // Empty containers have no children.
    expect(positions.has('/o/0')).toBe(false);
    expect(positions.has('/l/0')).toBe(false);
  });

  it.each([
    ['{}', '{}'],
    ['[]', '[]'],
    ['  42', '42'],
    ['\n\t"s"', '"s"'],
    ['true', 'true'],
    ['null', 'null'],
  ])('handles the top-level document %j', (text) => {
    const { value, positions } = parseJsonWithPositions(text);
    expect(value).toEqual(JSON.parse(text));
    expect([...positions.keys()]).toEqual(['']);
  });

  it('points the root at the first non-whitespace character', () => {
    expect(pos('\n\n   {"a": 1}', '')).toEqual({ line: 3, column: 4 });
    expect(pos('\n\n   {"a": 1}', '/a')).toEqual({ line: 3, column: 5 });
  });

  it.each([
    doc,
    '{"a/b": [1, {"c~d": "\\"x\\""}], "e": null}',
    '[{"k": []}, {}, "s", -0.5, false]',
    '{\r\n  "u": "\\u00e9\\ud83d\\ude00"\r\n}',
  ])('returns value equal to JSON.parse(text) for %j', (text) => {
    expect(parseJsonWithPositions(text).value).toEqual(JSON.parse(text));
  });

  it.each(['', '{', '{"a": }', '[1, 2,]', "{'a': 1}", '{"a": 1} x'])(
    'throws the JSON.parse error for invalid JSON %j',
    (text) => {
      let expected: unknown;
      try {
        JSON.parse(text);
      } catch (e) {
        expected = e;
      }
      expect(expected).toBeInstanceOf(SyntaxError);
      expect(() => parseJsonWithPositions(text)).toThrow(SyntaxError);
      expect(() => parseJsonWithPositions(text)).toThrow(
        (expected as SyntaxError).message
      );
    }
  );
});
