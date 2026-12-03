// ─────────────────────────────────────────────────────────────
// Numéros de téléphone : une seule forme canonique
// ─────────────────────────────────────────────────────────────
// « 55 000 000 », « 55000000 », « +216 55 000 000 », « +21655000000 » et
// « 0021655000000 » désignent le même client. On les ramène tous à la même
// forme avant d'écrire ou de chercher en base :
//   - numéro tunisien  → les 8 chiffres locaux          (« 55000000 »)
//   - numéro étranger  → « + » suivi des chiffres       (« +33612345678 »)
//
// Les commerçants étrangers n'ont pas de +216 : un numéro saisi avec « + » ou
// « 00 » et un autre indicatif est accepté tel quel. Sans indicatif, un numéro
// de 8 chiffres est considéré comme tunisien.
//
// Les lignes créées avant cette normalisation peuvent contenir des espaces ou
// le préfixe +216 : les recherches passent donc par PHONE_DIGITS_SQL et
// phoneLookupKeys(), qui comparent sur les seuls chiffres.

const TN_PREFIX = '216';

/** Forme canonique à stocker, ou null si le numéro n'est pas plausible. */
export function canonicalPhone(raw: unknown): string | null {
  let s = String(raw ?? '').trim();
  if (!s) return null;
  let international = s.startsWith('+');
  let digits = s.replace(/\D/g, '');
  if (!international && digits.startsWith('00')) {
    international = true;
    digits = digits.slice(2);
  }

  // Tunisien : 8 chiffres, précédés ou non de l'indicatif 216.
  if (digits.length === 8 && !international) return digits;
  if (digits.length === 11 && digits.startsWith(TN_PREFIX)) return digits.slice(3);

  // Étranger : longueur E.164 (indicatif compris), 15 chiffres au plus.
  if (digits.length >= 8 && digits.length <= 15) return `+${digits}`;
  return null;
}

/** Numéro au format international, pour l'envoi de SMS. */
export function toE164(phone: string): string {
  const canon = canonicalPhone(phone) ?? phone;
  return canon.startsWith('+') ? canon : `+${TN_PREFIX}${canon}`;
}

/** Colonne `phone` réduite à ses chiffres, pour comparer aux anciennes lignes. */
export const PHONE_DIGITS_SQL = (col = 'phone') =>
  `REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(${col}, ' ', ''), '-', ''), '.', ''), '+', ''), '(', ''), ')', '')`;

/**
 * Toutes les écritures « chiffres seuls » sous lesquelles ce numéro a pu être
 * enregistré. À utiliser avec `${PHONE_DIGITS_SQL()} IN (?)`.
 */
export function phoneLookupKeys(canon: string): string[] {
  const digits = canon.replace(/\D/g, '');
  if (!canon.startsWith('+')) {
    return [digits, `${TN_PREFIX}${digits}`, `00${TN_PREFIX}${digits}`];
  }
  return [digits, `00${digits}`];
}

export const INVALID_PHONE_MESSAGE =
  'Numéro de téléphone invalide. Exemple : 55 000 000 ou +216 55 000 000 (ou +33… pour un numéro étranger).';
