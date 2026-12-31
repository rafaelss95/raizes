const browserPatterns = [
  { name: 'Edge', pattern: /\bEdg(?:A|iOS)?\/(?<version>\d+)/u },
  { name: 'Samsung Internet', pattern: /\bSamsungBrowser\/(?<version>\d+)/u },
  { name: 'Firefox', pattern: /\b(?:Firefox|FxiOS)\/(?<version>\d+)/u },
  { name: 'Chrome', pattern: /\b(?:Chrome|CriOS)\/(?<version>\d+)/u },
  { name: 'Safari', pattern: /\bVersion\/(?<version>\d+)/u },
] as const;
const systemPatterns = [
  { name: 'iPhone', pattern: /\biPhone\b/u },
  { name: 'iPad', pattern: /\biPad\b/u },
  { name: 'Android', pattern: /\bAndroid\b/u },
  { name: 'Windows', pattern: /\bWindows\b/u },
  { name: 'Mac', pattern: /\bMacintosh\b/u },
  { name: 'Linux', pattern: /\bLinux\b/u },
] as const;

export function deviceKind(userAgent: string): string {
  const system = systemPatterns.find(({ pattern }) => pattern.test(userAgent))?.name;
  return [system, browserIn(userAgent)].filter((part) => part != null).join(', ');
}

function browserIn(userAgent: string): string | null {
  for (const { name, pattern } of browserPatterns) {
    const version = pattern.exec(userAgent)?.groups?.version;
    if (version != null) {
      return `${name} ${version}`;
    }
  }
  return null;
}
