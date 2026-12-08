/**
 * Server action result helpers.
 * All mutations return a flat ActionResult so client forms can render
 * errors without try/catch plumbing.
 *
 * Union shape so `fail()` (which never carries data) is assignable to
 * any `ActionResult<T>` regardless of the success payload type.
 */

export type ActionResult<T = undefined> =
  | { ok: true; data?: T; error?: never; fieldErrors?: never }
  | { ok: false; error: string; fieldErrors?: Record<string, string>; data?: never };

export function ok<T>(data?: T): ActionResult<T> {
  return { ok: true, data };
}

export function fail<T = undefined>(
  error: string,
  fieldErrors?: Record<string, string>
): ActionResult<T> {
  return { ok: false, error, fieldErrors };
}
