export const clean = value =>
  String(value ?? '')
    .replace(/\s+`+(?:#?(?:free|freemium|paid|opensource)|mium)?`*\s*$/i, '')
    .replace(/`([^`]+)`/g, '$1')
    .trim();
