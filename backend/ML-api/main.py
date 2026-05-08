"""
NutriTrack Food Classification – FastAPI Microservice
Loads the trained MobileNetV2 model and serves predictions + USDA nutrition via REST.
"""

import csv
import io
import json
import os
from collections import defaultdict

import numpy as np
from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from PIL import Image
import tensorflow as tf

# ── Config ────────────────────────────────────────────────────────────────────
MODEL_PATH = os.path.join(os.path.dirname(__file__), "nutritrack_food_classifier.h5")
CLASS_MAP_PATH = os.path.join(os.path.dirname(__file__), "class_mapping.json")
USDA_CSV_PATH = os.path.join(
    os.path.dirname(__file__),
    "..", "..", "ML-model-traning", "USDA-National-Nutrient-Database", "train.csv"
)
IMG_SIZE = 224

# Maps each ML food category to one or more USDA FoodGroup values
ML_TO_USDA = {
    "Bread":           ["Baked Products"],
    "Dairy product":   ["Dairy and Egg Products"],
    "Dessert":         ["Sweets"],
    "Egg":             ["Dairy and Egg Products"],
    "Fried food":      ["Fast Foods", "Snacks"],
    "Meat":            ["Beef Products", "Pork Products", "Poultry Products",
                        "Lamb, Veal, and Game Products", "Sausages and Luncheon Meats"],
    "Noodles-Pasta":   ["Cereal Grains and Pasta"],
    "Rice":            ["Cereal Grains and Pasta"],
    "Seafood":         ["Finfish and Shellfish Products"],
    "Soup":            ["Soups, Sauces, and Gravies"],
    "Vegetable-Fruit": ["Vegetables and Vegetable Products", "Fruits and Fruit Juices"],
}

# ── Load model & data once at startup ────────────────────────────────────────
app = FastAPI(title="NutriTrack ML API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

model = None
class_mapping = {}
usda_nutrition = {}   # { "Bread": { calories, protein, fat, carbs, fiber, sugar } }


def _load_usda(csv_path: str) -> dict:
    """Read USDA CSV and build averaged nutrition per ML category."""
    group_rows = defaultdict(list)
    try:
        with open(csv_path, newline="", encoding="utf-8") as f:
            for row in csv.DictReader(f):
                group_rows[row["FoodGroup"]].append(row)
    except FileNotFoundError:
        print(f"⚠️  USDA CSV not found at {csv_path} – nutrition will be zeroed")
        return {}

    nutrition = {}
    for ml_class, usda_groups in ML_TO_USDA.items():
        items = []
        for g in usda_groups:
            items.extend(group_rows.get(g, []))
        if not items:
            continue

        def avg(field):
            vals = [float(r[field]) for r in items if r.get(field) not in ("", None)]
            return round(sum(vals) / len(vals), 2) if vals else 0.0

        nutrition[ml_class] = {
            "calories": avg("Energy_kcal"),
            "protein":  avg("Protein_g"),
            "fat":      avg("Fat_g"),
            "carbs":    avg("Carb_g"),
            "fiber":    avg("Fiber_g"),
            "sugar":    avg("Sugar_g"),
        }
    return nutrition


@app.on_event("startup")
def load_resources():
    global model, class_mapping, usda_nutrition
    if not os.path.exists(MODEL_PATH):
        raise RuntimeError(f"Model file not found: {MODEL_PATH}")
    model = tf.keras.models.load_model(MODEL_PATH)
    with open(CLASS_MAP_PATH, "r") as f:
        class_mapping = json.load(f)
    usda_nutrition = _load_usda(USDA_CSV_PATH)
    print(f"✅ Model loaded – {len(class_mapping)} classes")
    print(f"✅ USDA nutrition loaded – {len(usda_nutrition)} categories")


# ── Helpers ───────────────────────────────────────────────────────────────────
ALLOWED_TYPES = {"image/jpeg", "image/png", "image/webp", "image/jpg"}


def preprocess_image(image_bytes: bytes) -> np.ndarray:
    """Read bytes → PIL → resize → normalise → batch dimension."""
    img = Image.open(io.BytesIO(image_bytes)).convert("RGB")
    img = img.resize((IMG_SIZE, IMG_SIZE))
    arr = np.array(img, dtype=np.float32) / 255.0
    return np.expand_dims(arr, axis=0)


# ── Routes ────────────────────────────────────────────────────────────────────
@app.get("/")
def root():
    return {"message": "NutriTrack ML API running"}


@app.get("/health")
def health():
    return {
        "status": "ok",
        "model_loaded": model is not None,
        "classes": len(class_mapping),
        "usda_categories": len(usda_nutrition),
    }


@app.post("/predict")
async def predict(image: UploadFile = File(...)):
    # Validate file type
    if image.content_type not in ALLOWED_TYPES:
        raise HTTPException(status_code=400, detail="Only JPEG/PNG/WebP images are accepted.")

    image_bytes = await image.read()
    if len(image_bytes) == 0:
        raise HTTPException(status_code=400, detail="Empty image file.")

    # Preprocess & predict
    tensor = preprocess_image(image_bytes)
    predictions = model.predict(tensor, verbose=0)[0]

    # Build top-5 results
    top_indices = predictions.argsort()[::-1][:5]
    top5 = []
    for idx in top_indices:
        top5.append({
            "class": class_mapping.get(str(idx), f"Unknown-{idx}"),
            "confidence": round(float(predictions[idx]) * 100, 2),
        })

    predicted_class = top5[0]["class"]
    nutrition = usda_nutrition.get(predicted_class, {
        "calories": 0, "protein": 0, "fat": 0, "carbs": 0, "fiber": 0, "sugar": 0
    })

    return {
        "success": True,
        "prediction": predicted_class,
        "confidence": top5[0]["confidence"],
        "top5": top5,
        "nutrition": nutrition,
    }


@app.get("/categories")
def categories():
    return {
        "success": True,
        "categories": list(class_mapping.values()),
    }


# ── Run ───────────────────────────────────────────────────────────────────────
if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=5001, reload=True)
