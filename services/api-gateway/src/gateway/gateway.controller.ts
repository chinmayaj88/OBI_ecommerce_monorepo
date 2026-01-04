import { Controller, All, Req, Res, UseGuards } from '@nestjs/common';
import type { Request, Response } from 'express';
import { GatewayService } from './gateway.service';
import { JwtAuthGuard } from './guards/jwt-auth.guard';

@Controller()
export class GatewayController {
  constructor(private readonly gatewayService: GatewayService) {}

  @All('auth')
  async authBase(@Req() req: Request, @Res() res: Response) {
    console.log('[Gateway] Auth base route hit:', req.method, req.path);
    await this.gatewayService.proxyRequest(req, res, 'auth');
  }

  @All('auth/:path')
  async authWithPath(@Req() req: Request, @Res() res: Response) {
    console.log('[Gateway] Auth path route hit:', req.method, req.path, req.params);
    await this.gatewayService.proxyRequest(req, res, 'auth');
  }

  @All('customers')
  @UseGuards(JwtAuthGuard)
  async customerBase(@Req() req: Request, @Res() res: Response) {
    console.log('[Gateway] Customer base route hit:', req.method, req.path);
    await this.gatewayService.proxyRequest(req, res, 'customer');
  }

  @All('customers/:id')
  @UseGuards(JwtAuthGuard)
  async customerById(@Req() req: Request, @Res() res: Response) {
    console.log('[Gateway] Customer by ID route hit:', req.method, req.path, req.params);
    await this.gatewayService.proxyRequest(req, res, 'customer');
  }

  @All('order-history/customer/:customerId')
  @All('order-history/:path/:subpath')
  @All('order-history/:path')
  @All('order-history')
  @UseGuards(JwtAuthGuard)
  async orderHistoryRoutes(@Req() req: Request, @Res() res: Response) {
    console.log('[Gateway] Order history route hit:', req.method, req.path, req.params);
    await this.gatewayService.proxyRequest(req, res, 'customer');
  }

  @All('products')
  @All('products/:path')
  @All('products/:path/:subpath')
  async productRoutes(@Req() req: Request, @Res() res: Response) {
    await this.gatewayService.proxyRequest(req, res, 'product-order');
  }

  @All('orders')
  @All('orders/:path')
  @All('orders/:path/:subpath')
  @UseGuards(JwtAuthGuard)
  async orderRoutes(@Req() req: Request, @Res() res: Response) {
    await this.gatewayService.proxyRequest(req, res, 'product-order');
  }

  // Catch-all for debugging - remove after fixing
  @All('*')
  async catchAll(@Req() req: Request, @Res() res: Response) {
    console.log('[Gateway] Catch-all route hit:', req.method, req.path, req.url);
    res.status(404).json({
      message: `Route not found: ${req.method} ${req.path}`,
      error: 'Not Found',
      statusCode: 404,
      availableRoutes: ['/auth', '/auth/register', '/auth/login', '/products', '/orders', '/customers', '/order-history/customer/:customerId'],
    });
  }
}

