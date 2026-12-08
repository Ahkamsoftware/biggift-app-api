/** Mirrors AuthService.validate_password_complexity on the backend. */
export const passwordProblem = (password: string): string | null => {
  if (password.length < 8) return "Use at least 8 characters.";
  if (!/[A-Z]/.test(password)) return "Add an uppercase letter.";
  if (!/[a-z]/.test(password)) return "Add a lowercase letter.";
  if (!/\d/.test(password)) return "Add a number.";
  if (!/[!@#$%^&*(),.?":{}|<>]/.test(password)) return "Add a special character such as ! @ # or $.";
  return null;
};
