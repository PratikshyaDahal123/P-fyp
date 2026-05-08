import express from 'express';
import multer from 'multer';
import { predictFood, mlHealth, getCategories } from '../controllers/foodRecognitionController.js';
import { protect } from '../middleware/auth.js';
import { requireFeature } from '../middleware/subscription.js';

const router = express.Router();

// Store file in memory so we can forward the buffer to Flask
const upload = multer({
  storage: multer.memoryStorage(),
  limits:  { fileSize: 10 * 1024 * 1024 }, // 10 MB
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) cb(null, true);
    else cb(new Error('Only image files are allowed'), false);
  },
});

router.get('/health',     mlHealth);
router.get('/categories', getCategories);
router.post('/predict',   protect, requireFeature('foodScan'), upload.single('image'), predictFood);

export default router;
