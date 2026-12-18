/** Port of the legacy `capitalize` filter. */
export function capitalize(input: string | undefined): string {
  return input ? input.charAt(0).toUpperCase() + input.slice(1) : '';
}

const specialCharactersToIgnore = '?:,./\\%¤!%&;';

/** Port of the legacy `spacify` filter: "meleeDamage" becomes "melee damage". */
export function spacify(input: string | undefined): string {
  if (!input) return '';
  let result = input.charAt(0);
  for (const ch of input.slice(1)) {
    if (ch === ch.toUpperCase() && !specialCharactersToIgnore.includes(ch) && Number.isNaN(Number(ch))) {
      result += ' ' + ch.toLowerCase();
    } else {
      result += ch;
    }
  }
  return result;
}

/** Shop and bot info detail line, as the templates render `detail | capitalize | spacify`. */
export function formatDetail(detail: string): string {
  return spacify(capitalize(detail));
}
