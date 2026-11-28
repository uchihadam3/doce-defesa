/** Opções do jogo (iguais para todas as jornadas). */
export interface Settings {
  music: number; // 0..1
  sfx: number; // 0..1
  quality: 'alta' | 'media' | 'baixa';
  shake: boolean; // tremor de tela
  hints: boolean; // dicas de tutorial
  speed2: boolean; // lembrar velocidade 2×
}
const KEY = 'doce-defesa.settings';
export const DEFAULT_SETTINGS: Settings = { music: 0.7, sfx: 0.9, quality: 'alta', shake: true, hints: true, speed2: false };

export function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch { /* armazenamento bloqueado */ }
  const touch = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) || (navigator.maxTouchPoints ?? 0) > 1;
  const weak = (navigator.hardwareConcurrency ?? 8) <= 4;
  return { ...DEFAULT_SETTINGS, quality: touch ? (weak ? 'baixa' : 'media') : 'alta' };
}
export function saveSettings(s: Settings) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* armazenamento bloqueado */ }
}
