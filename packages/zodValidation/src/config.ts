// packages/zodValidation/src/config.ts
function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set`);
  return value;
}

export const WS_JWT_SECRET = required("WS_JWT_SECRET");