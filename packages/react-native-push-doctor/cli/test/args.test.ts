import { parseArgs, UsageError, type OptionSpec } from '../src/args';

const spec: Record<string, OptionSpec> = {
  json: { type: 'boolean', short: 'j' },
  verbose: { type: 'boolean' },
  platform: { type: 'string', short: 'p' },
  rules: { type: 'string', multiple: true },
};

describe('parseArgs', () => {
  it('parses boolean flags, --no-<flag> and false-y values', () => {
    expect(parseArgs(['--json'], spec).values.json).toBe(true);
    expect(parseArgs(['--no-json'], spec).values.json).toBe(false);
    expect(parseArgs(['--json=false'], spec).values.json).toBe(false);
    expect(parseArgs(['--json=0'], spec).values.json).toBe(false);
    expect(parseArgs(['--json=no'], spec).values.json).toBe(false);
    expect(parseArgs(['--json=true'], spec).values.json).toBe(true);
  });

  it('parses --key value and --key=value the same for strings', () => {
    expect(parseArgs(['--platform', 'android'], spec).values.platform).toBe('android');
    expect(parseArgs(['--platform=android'], spec).values.platform).toBe('android');
  });

  it('collects multiple options and splits comma lists', () => {
    const { values } = parseArgs(
      ['--rules', 'a, b,,c', '--rules=d, e'],
      spec,
    );
    expect(values.rules).toEqual(['a', 'b', 'c', 'd', 'e']);
  });

  it('supports short aliases for boolean and string options', () => {
    const { values } = parseArgs(['-j', '-p', 'ios'], spec);
    expect(values.json).toBe(true);
    expect(values.platform).toBe('ios');
  });

  it('treats everything after -- as positionals', () => {
    const { positionals, values } = parseArgs(
      ['--json', '--', '--platform', '-j', 'file.ts'],
      spec,
    );
    expect(values.json).toBe(true);
    expect(positionals).toEqual(['--platform', '-j', 'file.ts']);
  });

  it('collects plain positionals', () => {
    expect(parseArgs(['check', '--verbose'], spec).positionals).toEqual(['check']);
  });

  it('throws UsageError with exact message for unknown long option', () => {
    expect(() => parseArgs(['--nope'], spec)).toThrow(UsageError);
    expect(() => parseArgs(['--nope'], spec)).toThrow('Unknown option --nope');
  });

  it('throws UsageError with exact message for unknown short option', () => {
    expect(() => parseArgs(['-x'], spec)).toThrow(UsageError);
    expect(() => parseArgs(['-x'], spec)).toThrow('Unknown option -x');
  });

  it('throws when a string option has no value', () => {
    expect(() => parseArgs(['--platform'], spec)).toThrow(
      'Option --platform needs a value',
    );
    expect(() => parseArgs(['--platform', '--json'], spec)).toThrow(
      'Option --platform needs a value',
    );
  });
});
