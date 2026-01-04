export const gatewayConfig = {
  authServiceUrl: process.env.AUTH_SERVICE_URL || 'http://localhost:3003',
  customerServiceUrl: process.env.CUSTOMER_SERVICE_URL || 'http://localhost:3002',
  productOrderServiceUrl: process.env.PRODUCT_ORDER_SERVICE_URL || 'http://localhost:3001',
  jwtSecret: process.env.JWT_SECRET || 'your-secret-key-change-in-production',
};

