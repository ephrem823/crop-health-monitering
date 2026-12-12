const GEMINI_MODELS = ['gemini-2.5-flash', 'gemini-2.0-flash', 'gemini-1.5-flash'];
const CONFIDENCE_THRESHOLD = 0.65;

const ANALYSIS_PROMPT = `You are a senior plant pathologist specializing in crops grown in Ethiopia and East Africa (including Coffee, Enset, Maize, Potato, Tomato, Apple, Grape, Pepper, Peach, Orange, Strawberry, Squash, Blueberry, Cherry, Raspberry, and Soybean).

Inspect the uploaded image carefully and return ONLY valid JSON with this exact structure:
{
  "is_plant": true,
  "crop": "Coffee",
  "disease": "Leaf Rust",
  "is_healthy": false,
  "confidence": 0.91,
  "symptom_summary": "2 sentences describing the visible spots, lesions, yellowing, or healthy tissue on the leaf.",
  "treatment_summary": "2-3 concise sentences of immediate practical care in English.",
  "enhanced_treatment": {
    "english": "3-5 clear sentences covering the likely pathogen/cause and practical field treatment steps.",
    "amharic": "3-4 clear, natural Amharic (አማርኛ) sentences with practical care steps for Ethiopian farmers.",
    "oromoo": "3-4 clear, natural Afaan Oromoo sentences with practical care steps for farmers.",
    "traditional": "3-4 sentences describing safe local/traditional practices (such as pruning, wood ash, neem extract, garlic/chili spray, or sanitation).",
    "organic": "3-4 sentences on organic and agroecological management.",
    "prevention": "3-4 sentences on preventing spread across the field, crop rotation, spacing, and moisture management."
  }
}

Rules:
- If the image is NOT a plant leaf or crop, set "is_plant": false, "crop": "Unknown", "disease": "Not a plant leaf", "confidence": 0.2, and explain politely in "treatment_summary".
- If the leaf looks healthy, set "is_healthy": true, "disease": "Healthy", and give preventive care advice across the sections.
- Use plain, accurate, farmer-friendly language in every section.
- Return raw JSON only (no markdown fences).`;

function parseBody(req) {
  if (!req.body) return {};
  if (typeof req.body === 'string') {
    try {
      return JSON.parse(req.body);
    } catch {
      return {};
    }
  }
  return req.body;
}

function extractJson(text) {
  const trimmed = String(text || '').trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  return JSON.parse(candidate);
}

async function callGeminiVision(apiKey, imageBase64, mimeType) {
  let lastError = 'Gemini API request failed.';

  for (const model of GEMINI_MODELS) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: ANALYSIS_PROMPT },
              {
                inline_data: {
                  mime_type: mimeType,
                  data: imageBase64,
                },
              },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.25,
          maxOutputTokens: 2048,
          responseMimeType: 'application/json',
        },
      }),
    });

    if (response.ok) {
      const payload = await response.json();
      const rawText = payload?.candidates?.[0]?.content?.parts
        ?.map((p) => p.text || '')
        .join('\n');
      if (rawText) {
        return extractJson(rawText);
      }
      lastError = 'Empty response returned by Gemini Vision.';
      continue;
    }

    const errData = await response.json().catch(() => null);
    lastError = errData?.error?.message || `Gemini HTTP ${response.status}`;

    // Retry next model only on model-not-found / unsupported errors; fail fast on auth/quota
    if (response.status !== 404 && response.status !== 400) {
      break;
    }
  }

  throw new Error(lastError);
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ detail: 'Method not allowed' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(503).json({
      detail: 'GEMINI_API_KEY is not configured. Add it in your Vercel project Environment Variables.',
    });
  }

  const body = parseBody(req);
  const rawBase64 = typeof body.imageBase64 === 'string' ? body.imageBase64 : '';
  const mimeType =
    typeof body.mimeType === 'string' && body.mimeType.startsWith('image/')
      ? body.mimeType
      : 'image/jpeg';

  const cleanBase64 = rawBase64.replace(/^data:image\/[a-zA-Z0-9.+-]+;base64,/, '');
  if (!cleanBase64) {
    return res.status(400).json({ detail: 'Missing image payload.' });
  }

  try {
    const result = await callGeminiVision(apiKey, cleanBase64, mimeType);
    const confidence = Number.isFinite(Number(result.confidence))
      ? Math.max(0, Math.min(1, Number(result.confidence)))
      : 0.75;

    if (!result.is_plant || confidence < CONFIDENCE_THRESHOLD) {
      return res.status(200).json({
        class: 'Unknown',
        crop: 'Unknown',
        disease: result.is_plant ? 'Unclear' : 'Not a plant leaf',
        confidence: Number(confidence.toFixed(4)),
        treatment:
          result.treatment_summary ||
          'Could not clearly identify a crop leaf. Please upload a sharp, well-lit photo of a single leaf.',
        symptom_summary: result.symptom_summary || null,
        enhanced_treatment: null,
        heatmap: null,
      });
    }

    const crop = String(result.crop || 'Crop').trim();
    const disease = result.is_healthy
      ? 'Healthy'
      : String(result.disease || 'Condition Detected').trim();
    const classLabel = `${crop}___${disease.replace(/\s+/g, '_')}`;

    return res.status(200).json({
      class: classLabel,
      crop,
      disease,
      confidence: Number(confidence.toFixed(4)),
      treatment:
        result.treatment_summary ||
        result.enhanced_treatment?.english ||
        'Review the care instructions below.',
      symptom_summary: result.symptom_summary || null,
      enhanced_treatment: result.enhanced_treatment || null,
      heatmap: null,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Leaf analysis failed.';
    return res.status(502).json({ detail: message });
  }
};
