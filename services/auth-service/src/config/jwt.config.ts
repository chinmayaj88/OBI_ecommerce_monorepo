export const jwtConfig: {
  secret: string;
  expiresIn: string | number;
} = {
  secret: process.env.JWT_SECRET || 'your-secret-key-change-in-production',
  expiresIn: process.env.JWT_EXPIRES_IN || '24h',
};

