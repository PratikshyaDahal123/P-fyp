import express from 'express';
import { body } from 'express-validator';
import multer from 'multer';
import { register, login, getMe, updateMe, changePassword, updateSettings, deleteMe, uploadProfilePicture, deleteProfilePicture } from '../controllers/authController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// Multer config for profile picture uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB max
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'), false);
    }
  },
});

const VALID_GOALS = ['weight_loss', 'maintenance', 'weight_gain'];
const VALID_ACTIVITY_LEVELS = ['sedentary', 'lightly_active', 'moderately_active', 'very_active', 'extra_active'];
const VALID_GENDERS = ['male', 'female', 'other'];

router.post(
  '/register',
  [
    body('name')
      .trim()
      .notEmpty().withMessage('Name is required')
      .isLength({ max: 100 }).withMessage('Name must be at most 100 characters'),
    body('email')
      .trim()
      .isEmail().withMessage('Valid email is required')
      .normalizeEmail(),
    body('password')
      .isLength({ min: 6 }).withMessage('Password must be at least 6 characters')
      .isLength({ max: 128 }).withMessage('Password must be at most 128 characters'),
    body('role')
      .optional()
      .isIn(['user', 'dietitian']).withMessage('Role must be user or dietitian'),
    body('age')
      .optional()
      .isInt({ min: 1, max: 120 }).withMessage('Age must be between 1 and 120'),
    body('gender')
      .optional()
      .isIn(VALID_GENDERS).withMessage(`Gender must be one of: ${VALID_GENDERS.join(', ')}`),
    body('height')
      .optional()
      .isFloat({ min: 50, max: 300 }).withMessage('Height must be between 50 and 300 cm'),
    body('weight')
      .optional()
      .isFloat({ min: 1, max: 700 }).withMessage('Weight must be between 1 and 700 kg'),
    body('goal')
      .optional()
      .isIn(VALID_GOALS).withMessage(`Goal must be one of: ${VALID_GOALS.join(', ')}`),
    body('activityLevel')
      .optional()
      .isIn(VALID_ACTIVITY_LEVELS).withMessage(`Activity level must be one of: ${VALID_ACTIVITY_LEVELS.join(', ')}`),
    body('dailyCalorieGoal')
      .optional()
      .isInt({ min: 500, max: 10000 }).withMessage('Daily calorie goal must be between 500 and 10000'),
    body('dietitianProfile.specialization')
      .optional()
      .isString().trim().isLength({ max: 200 }).withMessage('Specialization must be a string under 200 characters'),
    body('dietitianProfile.bio')
      .optional()
      .isString().trim().isLength({ max: 1000 }).withMessage('Bio must be under 1000 characters'),
    body('dietitianProfile.yearsOfExperience')
      .optional()
      .isInt({ min: 0, max: 70 }).withMessage('Years of experience must be between 0 and 70'),
  ],
  register
);

router.post(
  '/login',
  [
    body('email')
      .trim()
      .isEmail().withMessage('Valid email is required')
      .normalizeEmail(),
    body('password')
      .notEmpty().withMessage('Password is required')
      .isLength({ max: 128 }).withMessage('Password must be at most 128 characters'),
  ],
  login
);

router.get('/me', protect, getMe);
router.put(
  '/me',
  protect,
  [
    body('name')
      .optional()
      .trim()
      .notEmpty().withMessage('Name cannot be empty')
      .isLength({ max: 100 }).withMessage('Name must be at most 100 characters'),
    body('age')
      .optional()
      .isInt({ min: 1, max: 120 }).withMessage('Age must be between 1 and 120'),
    body('gender')
      .optional()
      .isIn(VALID_GENDERS).withMessage(`Gender must be one of: ${VALID_GENDERS.join(', ')}`),
    body('height')
      .optional()
      .isFloat({ min: 50, max: 300 }).withMessage('Height must be between 50 and 300 cm'),
    body('weight')
      .optional()
      .isFloat({ min: 1, max: 700 }).withMessage('Weight must be between 1 and 700 kg'),
    body('goal')
      .optional()
      .isIn(VALID_GOALS).withMessage(`Goal must be one of: ${VALID_GOALS.join(', ')}`),
    body('activityLevel')
      .optional()
      .isIn(VALID_ACTIVITY_LEVELS).withMessage(`Activity level must be one of: ${VALID_ACTIVITY_LEVELS.join(', ')}`),
    body('dietaryPreferences')
      .optional()
      .isArray().withMessage('Dietary preferences must be an array'),
    body('dietaryPreferences.*')
      .optional()
      .isString().trim().isLength({ max: 50 }).withMessage('Each dietary preference must be a string under 50 characters'),
    body('dailyCalorieGoal')
      .optional()
      .isInt({ min: 500, max: 10000 }).withMessage('Daily calorie goal must be between 500 and 10000'),
    body('dailyWaterGoal')
      .optional()
      .isFloat({ min: 0.1, max: 20 }).withMessage('Daily water goal must be between 0.1 and 20 litres'),
  ],
  updateMe
);
router.delete('/me', protect, deleteMe);

// Password change route
router.put(
  '/password',
  protect,
  [
    body('currentPassword')
      .notEmpty().withMessage('Current password is required'),
    body('newPassword')
      .isLength({ min: 6 }).withMessage('New password must be at least 6 characters')
      .isLength({ max: 128 }).withMessage('New password must be at most 128 characters'),
  ],
  changePassword
);

// Settings update route
router.put(
  '/settings',
  protect,
  [
    body('notifications.mealReminders').optional().isBoolean(),
    body('notifications.waterReminders').optional().isBoolean(),
    body('notifications.progressUpdates').optional().isBoolean(),
    body('notifications.emailNotifications').optional().isBoolean(),
    body('notifications.consultationReminders').optional().isBoolean(),
    body('preferences.units').optional().isIn(['metric', 'imperial']),
    body('preferences.theme').optional().isIn(['light', 'dark', 'system']),
    body('preferences.language').optional().isString(),
    body('privacy.profileVisibility').optional().isIn(['public', 'friends', 'private']),
    body('privacy.showActivityStatus').optional().isBoolean(),
    body('privacy.allowDietitianContact').optional().isBoolean(),
    body('privacy.shareProgressWithDietitian').optional().isBoolean(),
  ],
  updateSettings
);

// Profile picture routes
router.put('/profile-picture', protect, upload.single('image'), uploadProfilePicture);
router.delete('/profile-picture', protect, deleteProfilePicture);

export default router;
