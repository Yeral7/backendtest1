// Demo-only JWT settings. In real apps, load from environment variables.
// For example: process.env.JWT_SECRET and process.env.JWT_EXPIRES_IN
export const jwtConstants = {
  secret: 'CHANGE_ME_IN_ENV',
  expiresIn: '60m', // 60 minutes
};
