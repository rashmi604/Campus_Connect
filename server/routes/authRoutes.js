import { Router } from 'express';
import {
  getCurrentUser,
  login,
  logout,
  logoutAll,
  refresh,
  register,
} from '../controllers/authController.js';
import { authenticate } from '../middleware/authenticate.js';
import { verifyRequestOrigin } from '../middleware/csrfProtection.js';
import { authRateLimiter, refreshRateLimiter } from '../middleware/rateLimiters.js';
import { validateRequest } from '../middleware/validateRequest.js';
import { loginSchema, registerSchema } from '../validators/authValidators.js';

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

export default router;
