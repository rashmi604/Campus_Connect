import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { hashPassword } from '../utils/passwordUtils.js';
import { strongPasswordField } from '../validators/authValidators.js';

const run = async () => {
  if (!env.mongoUri) {
    throw new Error('MONGODB_URI must be configured in server/.env before seeding an admin.');
  }

  const { name, email, password } = env.admin;
  if (!name || !email || !password) {
    throw new Error('ADMIN_NAME, ADMIN_EMAIL, and ADMIN_PASSWORD must be set in server/.env.');
  }

  if (name.length < 2 || name.length > 100) {
    throw new Error('ADMIN_NAME must be between 2 and 100 characters.');
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('ADMIN_EMAIL must be a valid email address.');
  }

  const passwordCheck = strongPasswordField.safeParse(password);
  if (!passwordCheck.success) {
    throw new Error(`ADMIN_PASSWORD is invalid: ${passwordCheck.error.issues[0]?.message}`);
  }

  await mongoose.connect(env.mongoUri, { serverSelectionTimeoutMS: 5000 });

  const existing = await User.findOne({ email }).lean();
  if (existing) {
    if (existing.role === 'admin') {
      console.log('[CampusConnect] Admin account already exists for configured email. No changes made.');
    } else {
      console.error(
        '[CampusConnect] An existing non-admin account already uses ADMIN_EMAIL. Automatic promotion is forbidden.',
      );
      process.exitCode = 1;
    }
    return;
  }

  const passwordHash = await hashPassword(password);
  await User.create({
    fullName: name,
    email,
    passwordHash,
    role: 'admin',
    accountStatus: 'active',
    college: 'Campus Administration',
    course: 'Administration',
    yearOfStudy: 'Not Applicable',
  });

  console.log('[CampusConnect] Initial admin account provisioned successfully.');
};

run()
  .catch((error) => {
    console.error('[CampusConnect] Admin provisioning failed:', error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  });
