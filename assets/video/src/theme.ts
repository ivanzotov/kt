/**
 * The look of the video. This is the only file with colours, fonts and shapes.
 * The values below are a neutral placeholder: replace them with the project's own design system.
 */
import '@fontsource-variable/inter'
import '@fontsource-variable/jetbrains-mono'

export const theme = {
  font: {text: "'Inter Variable'", mono: "'JetBrains Mono Variable'", titleWeight: 650, titleSpacing: '-0.025em'},
  /** A file in public/, or an empty string. */
  logo: '',
  /** Brand marks keep their own colours. On a dark background set one light colour here. */
  logoColor: '',
  radius: 12,
  color: {
    bg: '#F7F7F8',
    surface: '#FFFFFF',
    ink: '#16181D',
    mute: '#555B66',
    line: '#D5D8DE',
    accent: '#2456C7',
    ok: '#15803D',
    warn: '#92400E',
    bad: '#B91C1C',
  },
  /** One colour per part of the module, the same in every scene (and in the PDF). */
  module: {service: '#2456C7'} as Record<string, string>,
  code: {
    bg: '#1E2127',
    bar: '#282C34',
    text: '#D7DAE0',
    mute: '#9AA1AF',
    lit: 'rgba(250,204,21,0.16)',
    mark: '#FACC15',
    keyword: '#C678DD',
    string: '#98C379',
    type: '#E5C07B',
    fn: '#61AFEF',
    number: '#D19A66',
  },
}

export type Tone = 'ink' | 'accent' | 'ok' | 'warn' | 'bad' | (string & {})
export const tone = (t?: Tone): string =>
  !t ? theme.color.line : (theme.module[t] ?? (theme.color as Record<string, string>)[t] ?? theme.color.ink)
