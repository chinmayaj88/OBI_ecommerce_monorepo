import { Injectable, ExecutionContext } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Observable, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  canActivate(
    context: ExecutionContext,
  ): boolean | Promise<boolean> | Observable<boolean> {
    const request = context.switchToHttp().getRequest();
    const token = request.headers?.authorization?.replace('Bearer ', '');
    
    // If no token, allow request to pass (downstream service will handle auth)
    if (!token) {
      console.log('[Gateway] JWT Guard: No token provided, allowing request');
      return true;
    }
    
    // If token exists, try to validate it, but don't block if it fails
    const result = super.canActivate(context);
    
    if (result instanceof Observable) {
      return result.pipe(
        map(() => true),
        catchError(() => {
          console.log('[Gateway] JWT Guard: Token validation failed, allowing request to pass through');
          return of(true);
        })
      );
    }
    
    if (result instanceof Promise) {
      return result.catch(() => {
        console.log('[Gateway] JWT Guard: Token validation failed, allowing request to pass through');
        return true;
      });
    }
    
    return result as boolean;
  }

  handleRequest<TUser = any>(
    err: any,
    user: any,
    info: any,
    context: ExecutionContext,
    status?: any,
  ): TUser {
    // If token is invalid or missing, allow request to pass through
    // The downstream service will handle authentication
    if (err || !user) {
      console.log('[Gateway] JWT Guard: Token invalid or missing, allowing request to pass through');
      return null as TUser;
    }
    return user as TUser;
  }
}

