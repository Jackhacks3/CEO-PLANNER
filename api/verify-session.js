import { sql } from '@vercel/postgres';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { sessionToken } = req.body;

    if (!sessionToken) {
      return res.status(401).json({ valid: false, error: 'No session token' });
    }

    // Check if session exists and is valid
    const result = await sql`
      SELECT s.id, s.expires_at, s.revoked_at, c.revoked_at as code_revoked
      FROM access_sessions s
      JOIN access_codes c ON s.access_code_id = c.id
      WHERE s.session_token = ${sessionToken}
    `;

    if (result.rows.length === 0) {
      return res.status(401).json({ valid: false, error: 'Invalid session' });
    }

    const session = result.rows[0];

    // Check if session or code is revoked
    if (session.revoked_at || session.code_revoked) {
      return res.status(401).json({ valid: false, error: 'Session revoked' });
    }

    // Check if session is expired
    if (new Date(session.expires_at) < new Date()) {
      return res.status(401).json({ valid: false, error: 'Session expired' });
    }

    return res.status(200).json({ valid: true });

  } catch (error) {
    console.error('Session verification error:', error);
    return res.status(500).json({ valid: false, error: 'Internal server error' });
  }
}
