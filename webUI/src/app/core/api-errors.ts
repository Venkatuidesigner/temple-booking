import { RULE_CODES, RuleError, type RuleCode } from './rules.ts';

/** What the server sends when it refuses, such as { code: 'slot_full', detail: '2' }. */
interface ApiError {
  code: string;
  detail?: string;
}

/** For a refusal without a code the app knows, for example from a proxy in between. */
const CODE_FOR_STATUS: Record<number, RuleCode> = {
  0: 'offline',
  401: 'signed_out',
  403: 'not_allowed',
  404: 'not_found',
  408: 'slow',
  413: 'bad_image',
  429: 'too_many',
  502: 'offline',
  503: 'offline',
  504: 'slow',
};

const isKnown = (code: unknown): code is RuleCode => RULE_CODES.includes(code as RuleCode);

/** Turns any failed request into a RuleError, so every screen shows it in Tamil or English. */
export function toRuleError(problem: unknown): RuleError {
  if (problem instanceof RuleError) return problem;
  const { name, status, error } = problem as {
    name?: string;
    status?: number;
    error?: Partial<ApiError> | null;
  };
  if (name === 'TimeoutError') return new RuleError('slow');
  if (isKnown(error?.code)) return new RuleError(error.code, error.detail ?? '');
  return new RuleError(CODE_FOR_STATUS[status ?? -1] ?? 'server_error');
}

/** The connection or the server was away for a moment, so reading again may work. */
export function isPassing(problem: unknown): boolean {
  const { status, error } = problem as { status?: number; error?: Partial<ApiError> | null };
  return !isKnown(error?.code) && [0, 502, 503, 504].includes(status ?? -1);
}
