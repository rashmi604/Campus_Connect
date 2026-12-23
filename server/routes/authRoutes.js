import { Router } from 'express';
import { login, refresh, register } from '../controllers/authController.js';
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

export default router;
