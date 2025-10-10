// JWT settings with sensible defaults and env overrides.
// In production, set these env vars:
// - JWT_SECRET, JWT_EXPIRES_IN (e.g., '1h')
// - JWT_REFRESH_SECRET, JWT_REFRESH_EXPIRES_IN (e.g., '14d')
export const jwtConstants = {
  // Access token signing
  secret: process.env.JWT_SECRET || 'CHANGE_ME_IN_ENV',
  // Access token lifetime (default 1 hour)
  expiresIn: process.env.JWT_EXPIRES_IN || '1h',

  // Refresh token signing
  refreshSecret:
    process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET || 'CHANGE_ME_IN_ENV',
  // Refresh token lifetime (default 14 days)
  refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '14d',
};
