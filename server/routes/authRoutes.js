import { Router } from 'express';
import {
  forgotPassword,
  getCurrentUser,
  login,
  logout,
  logoutAll,
  refresh,
  register,
  resetPassword,
} from '../controllers/authController.js';
import { authenticate } from '../middleware/authenticate.js';
import { verifyRequestOrigin } from '../middleware/csrfProtection.js';
import {
  authRateLimiter,
  passwordResetRateLimiter,
  refreshRateLimiter,
} from '../middleware/rateLimiters.js';
import { validateRequest } from '../middleware/validateRequest.js';
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordParamsSchema,
  resetPasswordSchema,
} from '../validators/authValidators.js';

const router = Router();

router.post(
  '/register',
  verifyRequestOrigin,
  authRateLimiter,
  validateRequest(registerSchema),
  register,
);

router.post(
  '/login',
  verifyRequestOrigin,
  authRateLimiter,
  validateRequest(loginSchema),
  login,
);

router.post('/refresh', verifyRequestOrigin, refreshRateLimiter, refresh);

router.post('/logout', verifyRequestOrigin, logout);

router.post('/logout-all', verifyRequestOrigin, authenticate, logoutAll);

router.get('/me', authenticate, getCurrentUser);

router.post(
  '/forgot-password',
  verifyRequestOrigin,
  passwordResetRateLimiter,
  validateRequest(forgotPasswordSchema),
  forgotPassword,
);

router.post(
  '/reset-password/:token',
  verifyRequestOrigin,
  passwordResetRateLimiter,
  validateRequest(resetPasswordParamsSchema, 'params'),
  validateRequest(resetPasswordSchema),
  resetPassword,
);

export default router;
