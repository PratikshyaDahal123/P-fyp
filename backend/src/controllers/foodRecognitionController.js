const ML_API_URL = process.env.ML_API_URL || 'http://localhost:5001';

// @desc  Recognize food in an uploaded image using the ML model
// @route POST /api/food-recognition/predict
// Expects: multipart/form-data  { image: <file> }
const predictFood = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No image file provided.' });
    }

    const blob = new Blob([req.file.buffer], { type: req.file.mimetype });
    const form = new FormData();
    form.append('image', blob, req.file.originalname || 'image.jpg');

    const mlResponse = await fetch(`${ML_API_URL}/predict`, {
      method: 'POST',
      body: form,
      // Do NOT set Content-Type — fetch sets it automatically with the correct boundary
    });

    if (!mlResponse.ok) {
      const err = await mlResponse.text();
      return res.status(502).json({ success: false, message: 'ML API error', detail: err });
    }

    const mlResult = await mlResponse.json();
    const nutrition = mlResult.nutrition || {};

    res.json({
      success: true,
      mlPrediction: {
        prediction: mlResult.prediction,
        confidence: mlResult.confidence,
        top5: mlResult.top5,
      },
      foods: mlResult.prediction ? [{
        name: mlResult.prediction,
        serving: '100g (USDA average)',
        calories: nutrition.calories || 0,
        protein:  nutrition.protein  || 0,
        carbs:    nutrition.carbs    || 0,
        fats:     nutrition.fat      || 0,
        fiber:    nutrition.fiber    || 0,
        sugar:    nutrition.sugar    || 0,
        confidence: mlResult.confidence,
      }] : [],
      total: {
        calories: nutrition.calories || 0,
        protein:  nutrition.protein  || 0,
        carbs:    nutrition.carbs    || 0,
        fats:     nutrition.fat      || 0,
      },
    });
  } catch (err) {
    console.error('Food Recognition Error:', err);
    next(err);
  }
};

// @desc  Health check for ML service
// @route GET /api/food-recognition/health
const mlHealth = async (req, res, next) => {
  try {
    let mlApiStatus = 'unavailable';
    try {
      const mlRes = await fetch(`${ML_API_URL}/health`);
      if (mlRes.ok) mlApiStatus = 'operational';
    } catch (_) { /* ML API not reachable */ }

    res.json({
      success: true,
      services: {
        mlModel: { url: ML_API_URL, status: mlApiStatus },
      }
    });
  } catch (err) {
    res.status(503).json({ success: false, message: 'Service check failed.' });
  }
};

// @desc  List supported food categories
// @route GET /api/food-recognition/categories
const getCategories = async (req, res, next) => {
  try {
    // Return common food categories
    const categories = {
      success: true,
      categories: [
        'Fruits', 'Vegetables', 'Grains', 'Protein', 'Dairy', 
        'Beverages', 'Snacks', 'Desserts', 'Fast Food', 'Home Cooked'
      ]
    };
    res.json(categories);
  } catch (err) {
    next(err);
  }
};

export { predictFood, mlHealth, getCategories };
