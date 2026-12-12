"""
Crop Health Monitoring System — FastAPI Backend
"""

import os
os.environ['TF_USE_LEGACY_KERAS'] = '0'
import asyncio
from concurrent.futures import ThreadPoolExecutor
import tensorflow as tf
import keras
import numpy as np

# Workaround: some saved models include a `quantization_config` key in layer
# configs (e.g. Dense) which newer Keras versions don't accept. Patch
# `Dense.from_config` to silently drop that key when present so legacy HDF5
# models can be loaded.
def _patch_keras_dense_to_ignore_quantization():
    try:
        from keras.layers import Dense as _KerasDense
        _orig = getattr(_KerasDense, "from_config", None)
        if _orig is None:
            return

        def _new_from_config(cls, config, custom_objects=None):
            try:
                if isinstance(config, dict) and 'quantization_config' in config:
                    config = dict(config)
                    config.pop('quantization_config', None)
            except Exception:
                pass

            # Try calling the original implementation using a few possible
            # signatures to remain compatible with different Keras versions.
            try:
                return _orig(cls, config, custom_objects=custom_objects)
            except TypeError:
                try:
                    return _orig(cls, config)
                except TypeError:
                    if hasattr(_orig, '__func__'):
                        try:
                            return _orig.__func__(cls, config, custom_objects=custom_objects)
                        except TypeError:
                            return _orig.__func__(cls, config)
                    raise

        _KerasDense.from_config = classmethod(_new_from_config)
    except Exception:
        # If patching fails, don't prevent the app from starting; let load_model
        # emit the original error so the user can see it.
        pass


def _patch_keras_functional_config():
    """Normalize Keras 3.13+ single-tensor input/output_layers for Keras 3.3."""
    try:
        from keras.src.models import functional as _k_func
        _orig_ffc = getattr(_k_func, "functional_from_config", None)
        if _orig_ffc is None:
            return

        def _patched_ffc(cls, config, custom_objects=None):
            if isinstance(config, dict):
                config = dict(config)
                for key in ("input_layers", "output_layers"):
                    val = config.get(key)
                    if isinstance(val, list) and len(val) == 3 and isinstance(val[0], str):
                        config[key] = [val]
            return _orig_ffc(cls, config, custom_objects=custom_objects)

        _k_func.functional_from_config = _patched_ffc
    except Exception:
        pass


# Apply patches eagerly so loading the saved HDF5 model succeeds across Keras 3.3+.
_patch_keras_dense_to_ignore_quantization()
_patch_keras_functional_config()
import base64
from pathlib import Path
from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

_executor = ThreadPoolExecutor(max_workers=2)

# Set determinism for reproducible predictions
keras.utils.set_random_seed(42)

from app.config import MODEL_PATH
from app.predict import preprocess_image, run_inference, get_treatment
from app.gradcam import compute_gradcam, heatmap_to_base64
from app.database import init_db, save_diagnosis, get_history, search_history, clear_all_history
from app.gemini_service import get_enhanced_treatment

MAX_FILE_SIZE = 10 * 1024 * 1024  # 10 MB
CONFIDENCE_THRESHOLD = 0.75

app = FastAPI(
    title="Crop Health Monitoring API",
    description="AI-powered crop disease detection for Ethiopian farmers.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class ModelState:
    model = None


@app.on_event("startup")
def load_model():
    init_db()
    if os.path.exists(MODEL_PATH):
        ModelState.model = keras.models.load_model(MODEL_PATH, compile=False)
        print(f"✅ Model loaded from {MODEL_PATH}")
    else:
        print(f"⚠️  Model not found at '{MODEL_PATH}'.")


@app.get("/api/health")
def health_check():
    return {"status": "running", "model_loaded": ModelState.model is not None}


def _low_confidence_response(class_name: str, confidence: float, img_array: np.ndarray):
    heatmap = compute_gradcam(ModelState.model, img_array, 0)
    from PIL import Image
    import io
    return {
        "class": "Unknown",
        "confidence": round(confidence, 4),
        "treatment": (
            f"⚠️ Low Confidence Detection ({confidence*100:.1f}%)\n\n"
            f"Detected '{class_name}' but confidence is too low.\n"
            "Please upload a clear photo of a supported crop leaf."
        ),
        "enhanced_treatment": None,
        "heatmap": None,
    }


@app.post("/api/predict")
async def predict(request: Request):
    content_type = request.headers.get("content-type", "")
    file_bytes: bytes

    if "application/json" in content_type:
        payload = await request.json()
        raw_b64 = payload.get("imageBase64", "")
        if "," in raw_b64:
            raw_b64 = raw_b64.split(",", 1)[1]
        if not raw_b64:
            raise HTTPException(status_code=400, detail="Missing image payload.")
        try:
            file_bytes = base64.b64decode(raw_b64)
        except Exception:
            raise HTTPException(status_code=400, detail="Invalid base64 image payload.")
    else:
        form = await request.form()
        upload = form.get("file")
        if upload is None or not hasattr(upload, "read"):
            raise HTTPException(status_code=400, detail="Uploaded file is required.")
        if not (getattr(upload, "content_type", None) or "").startswith("image/"):
            raise HTTPException(status_code=400, detail="Uploaded file must be an image.")
        file_bytes = await upload.read()

    if ModelState.model is None:
        raise HTTPException(status_code=503, detail="Model is not loaded.")

    if len(file_bytes) > MAX_FILE_SIZE:
        raise HTTPException(status_code=413, detail="File too large. Maximum size is 10MB.")

    try:
        pil_image, img_array = preprocess_image(file_bytes)
        class_name, confidence, class_idx = run_inference(ModelState.model, img_array)

        if class_name == "Unknown":
            return {
                "class": "Unknown",
                "confidence": round(confidence, 4),
                "treatment": "Model configuration error. Please retrain the model.",
                "enhanced_treatment": None,
                "heatmap": None,
            }

        if confidence < CONFIDENCE_THRESHOLD:
            parts = class_name.split("___") if "___" in class_name else class_name.split("_")
            save_diagnosis(parts[0], "_".join(parts[1:]) or "Unknown", confidence)
            heatmap_b64 = heatmap_to_base64(pil_image, compute_gradcam(ModelState.model, img_array, class_idx))
            return {
                "class": "Unknown",
                "confidence": round(confidence, 4),
                "treatment": (
                    f"⚠️ Low Confidence ({confidence*100:.1f}%)\n\n"
                    f"Detected '{class_name}' with low confidence.\n"
                    "Please upload a clear photo of a supported crop leaf."
                ),
                "enhanced_treatment": None,
                "heatmap": heatmap_b64,
            }

        treatment = get_treatment(class_name)

        parts = class_name.split("___") if "___" in class_name else class_name.split("_")
        crop_name = parts[0]
        disease_name = "_".join(parts[1:]) if len(parts) > 1 else "Unknown"

        # Save to history immediately before async operations
        try:
            saved_id = save_diagnosis(crop_name, disease_name, confidence)
            print(f"✓ Saved diagnosis id={saved_id}: {crop_name} / {disease_name}")
        except Exception as e:
            print(f"✗ save_diagnosis failed: {e}")

        loop = asyncio.get_event_loop()
        heatmap_future = loop.run_in_executor(_executor, lambda: heatmap_to_base64(pil_image, compute_gradcam(ModelState.model, img_array, class_idx)))
        gemini_future = loop.run_in_executor(_executor, lambda: get_enhanced_treatment(crop_name, disease_name, treatment))

        try:
            heatmap_b64, enhanced = await asyncio.gather(heatmap_future, gemini_future, return_exceptions=True)
            if isinstance(heatmap_b64, Exception):
                print(f"Heatmap error: {heatmap_b64}")
                heatmap_b64 = None
            if isinstance(enhanced, Exception):
                print(f"Gemini error: {enhanced}")
                enhanced = None
        except Exception as e:
            print(f"Gather error: {e}")
            heatmap_b64 = None
            enhanced = None

        return {
            "class": class_name,
            "confidence": round(confidence, 4),
            "treatment": treatment,
            "enhanced_treatment": enhanced,
            "heatmap": heatmap_b64,
        }

    except Exception as exc:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(exc))


@app.get("/api/history")
def get_diagnosis_history(limit: int = 50):
    return {"history": get_history(limit)}


@app.get("/api/search")
def search_diagnosis(query: str):
    return {"results": search_history(query)}


@app.delete("/api/history")
def delete_all_history():
    deleted = clear_all_history()
    return {"message": f"Deleted {deleted} records", "deleted": deleted}


STATIC_DIR = Path(__file__).resolve().parent.parent / "static"
if STATIC_DIR.exists():
    assets_dir = STATIC_DIR / "assets"
    if assets_dir.exists():
        app.mount("/assets", StaticFiles(directory=str(assets_dir)), name="assets")

    @app.get("/{full_path:path}", include_in_schema=False)
    def serve_spa(full_path: str):
        candidate = (STATIC_DIR / full_path).resolve()
        if full_path and candidate.is_file() and candidate.is_relative_to(STATIC_DIR.resolve()):
            return FileResponse(candidate)
        return FileResponse(STATIC_DIR / "index.html")
