module.exports = async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ detail: 'Method not allowed' });
  }

  return res.status(200).json({
    status: 'running',
    engine: 'gemini-vision',
    model_loaded: Boolean(process.env.GEMINI_API_KEY),
  });
};
