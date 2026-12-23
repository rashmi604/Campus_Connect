import { Router } from 'express';
import {
  deleteAvatar,
  getDashboard,
  getProfile,
  updateProfile,
  uploadAvatar,
} from '../controllers/studentController.js';
import { authenticate } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';
import { verifyRequestOrigin } from '../middleware/csrfProtection.js';
import { uploadAvatarMiddleware } from '../middleware/uploadMiddleware.js';
import { validateRequest } from '../middleware/validateRequest.js';
import { updateStudentProfileSchema } from '../validators/studentValidators.js';

const router = Router();

router.use(authenticate, authorize('student'));

router.get('/me/profile', getProfile);

router.patch(
  '/me/profile',
  verifyRequestOrigin,
  validateRequest(updateStudentProfileSchema),
  updateProfile,
);

router.get('/me/dashboard', getDashboard);

router.post(
  '/me/avatar',
  verifyRequestOrigin,
  uploadAvatarMiddleware,
  uploadAvatar,
);

router.delete('/me/avatar', verifyRequestOrigin, deleteAvatar);

export default router;
