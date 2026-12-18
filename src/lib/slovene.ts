/** Slovenian 4-form plural, same buckets as gettext: 1 / 2 / 3–4 / other. */
export function sloCount(n: number, one: string, two: string, few: string, other: string): string {
  const mod = Math.abs(Math.trunc(n)) % 100;
  const word = mod === 1 ? one : mod === 2 ? two : mod === 3 || mod === 4 ? few : other;
  return `${n} ${word}`;
}

export function tocke(n: number): string {
  return sloCount(n, "točka", "točki", "točke", "točk");
}

export function zavrnitve(n: number): string {
  return sloCount(n, "zavrnitev", "zavrnitvi", "zavrnitve", "zavrnitev");
}

export function igralci(n: number): string {
  return sloCount(n, "igralec", "igralca", "igralci", "igralcev");
}
