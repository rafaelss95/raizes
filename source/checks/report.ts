export function reportProblems(problems: ReadonlyArray<string>): number {
  for (const problem of problems) {
    process.stderr.write(`${problem}\n`);
  }
  return problems.length === 0 ? 0 : 1;
}
