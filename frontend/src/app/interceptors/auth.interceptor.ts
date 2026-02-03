import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthService } from '../services/auth.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
    const authService = inject(AuthService);
    const credentials = authService.getCredentials();

    if (credentials && !req.url.includes('/auth/login')) {
        const authReq = req.clone({
            setHeaders: {
                Authorization: credentials
            }
        });
        return next(authReq);
    }

    return next(req);
};
