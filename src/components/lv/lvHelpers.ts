import { LvCheckpoint, LvModuleState } from '../../types';

export type RecencyStatus = 'pending' | 'overdue' | 'warning' | 'ok';

export function getCheckpointStatus(
  cp: LvCheckpoint,
  nowMs: number = Date.now()
) {
  if (!cp.ultimaVerificacao) {
    return {
      status: 'pending' as RecencyStatus,
      elapsedHours: Infinity,
      ratio: 0.95,
      label: 'Por verificar',
    };
  }
  const ts = Date.parse(cp.ultimaVerificacao);
  const elapsedHours = Math.max(0, (nowMs - ts) / 3600000);
  const ratio = elapsedHours / cp.frequenciaHoras;

  const formatElapsed = (h: number) => {
    if (h < 1) return `há ${Math.max(1, Math.round(h * 60))} min`;
    if (h < 24) return `há ${Math.round(h)}h`;
    const days = Math.floor(h / 24);
    return days === 1 ? 'há 1 dia' : `há ${days} dias`;
  };

  if (ratio >= 1.5) {
    return {
      status: 'overdue' as RecencyStatus,
      elapsedHours,
      ratio,
      label: formatElapsed(elapsedHours),
    };
  }
  if (ratio >= 0.75) {
    return {
      status: 'warning' as RecencyStatus,
      elapsedHours,
      ratio,
      label: formatElapsed(elapsedHours),
    };
  }
  return {
    status: 'ok' as RecencyStatus,
    elapsedHours,
    ratio,
    label: formatElapsed(elapsedHours),
  };
}

export function getLvOverdueCount(lv: LvModuleState): number {
  const now = Date.now();
  return lv.checkpoints.filter(
    (cp) => cp.comAnomalia || getCheckpointStatus(cp, now).status === 'overdue'
  ).length;
}

function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function matchManagerFromEmail(
  email: string | null | undefined,
  managers: string[]
): string | null {
  if (!email || managers.length === 0) return null;
  const localPart = normalizeText(email.split('@')[0] || '');
  if (!localPart) return null;

  const emailTokens = localPart.split(/[._\-+\d]+/).filter((t) => t.length >= 2);
  if (emailTokens.length === 0) return null;

  // 1. Exact normalized match on full manager name
  for (const mgr of managers) {
    const normMgr = normalizeText(mgr);
    if (normMgr === localPart || normMgr.replace(/\s+/g, '') === localPart.replace(/[._\-+]/g, '')) {
      return mgr;
    }
  }

  // 2. Prefix / first-name token match
  for (const mgr of managers) {
    const mgrTokens = normalizeText(mgr)
      .split(/\s+/)
      .filter((t) => t.length >= 2);
    if (mgrTokens.length === 0) continue;

    if (
      emailTokens.some((et) => et === mgrTokens[0]) ||
      (mgrTokens.length > 1 && emailTokens.includes(mgrTokens[0]) && emailTokens.includes(mgrTokens[mgrTokens.length - 1]))
    ) {
      return mgr;
    }
  }

  // 3. Fallback: email local part starts with manager's first name (>= 3 chars)
  for (const mgr of managers) {
    const first = normalizeText(mgr).split(/\s+/)[0] || '';
    if (first.length >= 3 && localPart.startsWith(first)) {
      return mgr;
    }
  }

  return null;
}
