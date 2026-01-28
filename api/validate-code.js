import { sql } from '@vercel/postgres';
import crypto from 'crypto';

// Rate limiting map (in production, use Redis/KV)
const rateLimitMap = new Map();
const RATE_LIMIT_ATTEMPTS = 5;
const RATE_LIMIT_WINDOW = 15 * 60 * 1000; // 15 minutes

function checkRateLimit(ip) {
  const now = Date.now();
  const record = rateLimitMap.get(ip);

  if (!record) {
    rateLimitMap.set(ip, { attempts: 1, firstAttempt: now });
    return { allowed: true, remaining: RATE_LIMIT_ATTEMPTS - 1 };
  }

  // Reset if window has passed
  if (now - record.firstAttempt > RATE_LIMIT_WINDOW) {
    rateLimitMap.set(ip, { attempts: 1, firstAttempt: now });
    return { allowed: true, remaining: RATE_LIMIT_ATTEMPTS - 1 };
  }

  // Check if over limit
  if (record.attempts >= RATE_LIMIT_ATTEMPTS) {
    const resetTime = Math.ceil((record.firstAttempt + RATE_LIMIT_WINDOW - now) / 1000 / 60);
    return { allowed: false, remaining: 0, resetMinutes: resetTime };
  }

  // Increment attempts
  record.attempts++;
  return { allowed: true, remaining: RATE_LIMIT_ATTEMPTS - record.attempts };
}

function clearRateLimit(ip) {
  rateLimitMap.delete(ip);
}

// Generate session token
function generateSessionToken() {
  return crypto.randomBytes(32).toString('hex');
}

export default async function handler(req, res) {
  // Only accept POST requests
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const ip = req.headers['x-forwarded-for']?.split(',')[0] ||
             req.headers['x-real-ip'] ||
             'unknown';

  try {
    // Check rate limit
    const rateCheck = checkRateLimit(ip);
    if (!rateCheck.allowed) {
      return res.status(429).json({
        error: 'Too many attempts',
        message: `Please try again in ${rateCheck.resetMinutes} minutes`,
        retryAfter: rateCheck.resetMinutes * 60
      });
    }

    const { code } = req.body;

    if (!code || typeof code !== 'string') {
      return res.status(400).json({
        error: 'Invalid code format',
        remaining: rateCheck.remaining
      });
    }

    // Normalize code (uppercase, trim)
    const normalizedCode = code.toUpperCase().trim();

    // Look up the code
    const result = await sql`
      SELECT id, code, email, redeemed_at, revoked_at
      FROM access_codes
      WHERE code = ${normalizedCode}
    `;

    if (result.rows.length === 0) {
      return res.status(401).json({
        error: 'Invalid access code',
        remaining: rateCheck.remaining
      });
    }

    const accessCode = result.rows[0];

    // Check if code is revoked
    if (accessCode.revoked_at) {
      return res.status(401).json({
        error: 'This access code has been revoked',
        remaining: rateCheck.remaining
      });
    }

    // Mark as redeemed if first time
    if (!accessCode.redeemed_at) {
      await sql`
        UPDATE access_codes
        SET redeemed_at = NOW(), redeemed_ip = ${ip}
        WHERE id = ${accessCode.id}
      `;
    }

    // Update last accessed
    await sql`
      UPDATE access_codes
      SET last_accessed_at = NOW()
      WHERE id = ${accessCode.id}
    `;

    // Clear rate limit on success
    clearRateLimit(ip);

    // Generate session token
    const sessionToken = generateSessionToken();
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // 30 days

    // Store session (optional - for tracking)
    await sql`
      INSERT INTO access_sessions (access_code_id, session_token, ip_address, expires_at, created_at)
      VALUES (${accessCode.id}, ${sessionToken}, ${ip}, ${expiresAt.toISOString()}, NOW())
    `;

    return res.status(200).json({
      success: true,
      sessionToken,
      expiresAt: expiresAt.toISOString()
    });

  } catch (error) {
    console.error('Code validation error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}
