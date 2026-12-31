import { readString, writeString } from './storage';

const FONT_KEY = 'app:taille_police';
const CHAT_BG_KEY = 'app:fond_conversation';
const THEME_KEY = 'app:theme';
const LANG_KEY = 'app:langue';
const NOTIF_KEY = 'app:notifications';

export const TAILLES_POLICE = [
  { id: 'petite', label: 'Petite', echelle: 0.9 },
  { id: 'moyenne', label: 'Moyenne', echelle: 1 },
  { id: 'grande', label: 'Grande', echelle: 1.15 },
  { id: 'tres-grande', label: 'Très grande', echelle: 1.3 },
] as const;

export const FONDS_CONVERSATION = [
  { id: 'cream', label: 'Crème (défaut)', couleur: '#F7F4EF' },
  { id: 'blanc', label: 'Blanc', couleur: '#FFFFFF' },
  { id: 'noir', label: 'Noir', couleur: '#0A0A0A' },
  { id: 'or', label: 'Or doux', couleur: '#FDE7EA' },
] as const;

export type ThemeName = 'clair' | 'sombre';
export type LangCode = 'fr' | 'ln' | 'en';

export const LANGUES: { code: LangCode; label: string }[] = [
  { code: 'fr', label: 'Français' },
  { code: 'ln', label: 'Lingala' },
  { code: 'en', label: 'English' },
];

export const preferencesService = {
  getTaillePolice(): (typeof TAILLES_POLICE)[number] {
    const stored = readString(FONT_KEY);
    return TAILLES_POLICE.find((t) => t.id === stored) || TAILLES_POLICE[1];
  },
  setTaillePolice(id: string) {
    writeString(FONT_KEY, id);
  },
  getFondConversation(): (typeof FONDS_CONVERSATION)[number] {
    const stored = readString(CHAT_BG_KEY);
    return FONDS_CONVERSATION.find((f) => f.id === stored) || FONDS_CONVERSATION[0];
  },
  setFondConversation(id: string) {
    writeString(CHAT_BG_KEY, id);
  },
  getTheme(): ThemeName {
    return readString(THEME_KEY) === 'sombre' ? 'sombre' : 'clair';
  },
  setTheme(theme: ThemeName) {
    writeString(THEME_KEY, theme);
  },
  getLangue(): LangCode {
    const stored = readString(LANG_KEY);
    return LANGUES.some((langue) => langue.code === stored) ? (stored as LangCode) : 'fr';
  },
  setLangue(lang: LangCode) {
    writeString(LANG_KEY, lang);
  },
  getNotifications(): boolean {
    return readString(NOTIF_KEY) !== 'off';
  },
  setNotifications(enabled: boolean) {
    writeString(NOTIF_KEY, enabled ? 'on' : 'off');
  },
  reinitialiser() {
    writeString(FONT_KEY, '');
    writeString(CHAT_BG_KEY, '');
    writeString(THEME_KEY, '');
    writeString(LANG_KEY, '');
    writeString(NOTIF_KEY, '');
  },
};
