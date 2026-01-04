import { Injectable, HttpException, HttpStatus } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import type { Request, Response } from 'express';
import { firstValueFrom } from 'rxjs';

interface User {
  id: string;
  email: string;
}

@Injectable()
export class GatewayService {
  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {}

  private getServiceUrl(service: string): string {
    switch (service) {
      case 'auth':
        return this.configService.get<string>('AUTH_SERVICE_URL') || 'http://localhost:3003';
      case 'customer':
        return this.configService.get<string>('CUSTOMER_SERVICE_URL') || 'http://localhost:3002';
      case 'product-order':
        return this.configService.get<string>('PRODUCT_ORDER_SERVICE_URL') || 'http://localhost:3001';
      default:
        throw new HttpException('Unknown service', HttpStatus.BAD_GATEWAY);
    }
  }

  private getServicePath(service: string, originalPath: string): string {
    // Remove leading slash and get the path
    let path = originalPath.startsWith('/') ? originalPath.substring(1) : originalPath;
    
    // Map gateway paths to service paths
    // The gateway receives paths like: /products, /products/:id, /auth/login, etc.
    // We need to map them to the correct service endpoints
    
    if (service === 'product-order') {
      // Gateway: /products -> Service: /products
      // Gateway: /products/:id -> Service: /products/:id
      // Gateway: /orders -> Service: /orders
      // Gateway: /orders/:id -> Service: /orders/:id
      if (path.startsWith('products')) {
        // Remove 'products' prefix and add it back with leading slash
        const servicePath = path.substring('products'.length);
        return '/products' + (servicePath ? servicePath : '');
      }
      if (path.startsWith('orders')) {
        const servicePath = path.substring('orders'.length);
        return '/orders' + (servicePath ? servicePath : '');
      }
    }
    
    if (service === 'auth') {
      // Gateway: /auth/login -> Service: /auth/login
      // Gateway: /auth/register -> Service: /auth/register
      // Gateway: /auth/profile -> Service: /auth/profile
      if (path.startsWith('auth')) {
        const servicePath = path.substring('auth'.length);
        return '/auth' + (servicePath ? servicePath : '');
      }
    }
    
    if (service === 'customer') {
      // Gateway: /customers -> Service: /customers
      // Gateway: /customers/:id -> Service: /customers/:id
      // Gateway: /order-history/customer/:id -> Service: /order-history/customer/:id
      if (path.startsWith('customers')) {
        const servicePath = path.substring('customers'.length);
        return '/customers' + (servicePath ? servicePath : '');
      }
      if (path.startsWith('order-history')) {
        const servicePath = path.substring('order-history'.length);
        return '/order-history' + (servicePath ? servicePath : '');
      }
    }
    
    // Default: return the path as is
    return '/' + path;
  }

  async proxyRequest(req: Request, res: Response, service: string) {
    try {
      const serviceUrl = this.getServiceUrl(service);
      const servicePath = this.getServicePath(service, req.path);
      const queryString = req.url.includes('?') ? req.url.substring(req.url.indexOf('?')) : '';
      const targetUrl = `${serviceUrl}${servicePath}${queryString}`;

      console.log(`[Gateway] ${req.method} ${req.path} -> ${targetUrl}`);

      // Prepare headers
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };

      // Forward authorization header if present
      if (req.headers.authorization) {
        headers['Authorization'] = req.headers.authorization;
      }

      // Forward user ID from JWT if available
      if (req.user && typeof req.user === 'object' && 'id' in req.user) {
        headers['X-User-Id'] = (req.user as User).id;
      }

      // Prepare request options for axios
      const config = {
        method: req.method as any,
        url: targetUrl,
        headers,
        data: req.body || undefined,
        validateStatus: () => true, // Don't throw on any status
      };

      console.log(`[Gateway] Request config:`, {
        method: config.method,
        url: config.url,
        hasBody: !!config.data,
        headers: Object.keys(config.headers),
      });

      // Make request to downstream service using axios
      const response = await firstValueFrom(this.httpService.request(config));

      console.log(`[Gateway] Response: ${response.status} ${response.statusText}`);

      // Forward response
      res.status(response.status).json(response.data);
    } catch (error) {
      console.error('[Gateway] Error details:', error);
      if (error instanceof Error) {
        console.error('[Gateway] Error message:', error.message);
        console.error('[Gateway] Error stack:', error.stack);
      }
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      res.status(HttpStatus.BAD_GATEWAY).json({
        message: 'Service unavailable',
        error: errorMessage,
      });
    }
  }
}

