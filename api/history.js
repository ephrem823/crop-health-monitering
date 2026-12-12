module.exports = async function handler(req, res) {
  if (req.method === 'GET') {
    return res.status(200).json({ history: [], storage: 'client' });
  }
  if (req.method === 'DELETE') {
    return res.status(200).json({ message: 'Cleared client history', deleted: 0, storage: 'client' });
  }
  res.setHeader('Allow', 'GET, DELETE');
  return res.status(405).json({ detail: 'Method not allowed' });
};
