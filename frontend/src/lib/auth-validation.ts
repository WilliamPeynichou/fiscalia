export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const PASSWORD_REGEX = /^(?=.*[A-Za-z])(?=.*\d).{8,}$/;

export function normalizeEmail(value: string) {
  return value.trim().toLowerCase();
}

export function isValidEmail(value: string) {
  return EMAIL_REGEX.test(normalizeEmail(value));
}

export function isValidPassword(value: string) {
  return PASSWORD_REGEX.test(value);
}

export function getPasswordHint(value: string) {
  if (!value.length) return "Minimum 8 caracteres, avec au moins 1 lettre et 1 chiffre.";
  if (isValidPassword(value)) return "Mot de passe valide.";
  return "Le mot de passe doit contenir au moins 8 caracteres, 1 lettre et 1 chiffre.";
}
