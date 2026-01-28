import crypto from 'crypto';
import { sql } from '@vercel/postgres';

// Generate a unique access code
function generateAccessCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // Removed confusing chars (0,O,1,I,L)
  let code = 'CEO-';
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 4; j++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    if (i < 3) code += '-';
  }
  return code; // Format: CEO-XXXX-XXXX-XXXX-XXXX
}

// Verify Shopify webhook signature
function verifyShopifyWebhook(body, signature, secret) {
  if (!secret) return true; // Skip verification if no secret configured
  const hmac = crypto.createHmac('sha256', secret);
  hmac.update(body, 'utf8');
  const hash = hmac.digest('base64');
  return crypto.timingSafeEqual(Buffer.from(hash), Buffer.from(signature));
}

// Send email with access code via Resend
async function sendAccessEmail(email, code, customerName, orderId) {
  const resendApiKey = process.env.RESEND_API_KEY;
  if (!resendApiKey) {
    console.error('RESEND_API_KEY not configured');
    return false;
  }

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${resendApiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM || 'CEO Personal OS <noreply@yourdomain.com>',
      to: email,
      subject: 'Your CEO Personal OS Access Code',
      html: `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; padding: 40px 20px;">
          <h1 style="color: #1a1a1a; font-size: 24px; margin-bottom: 24px;">Welcome to CEO Personal OS</h1>

          <p style="color: #4a4a4a; font-size: 16px; line-height: 1.6;">
            Hi${customerName ? ` ${customerName}` : ''},
          </p>

          <p style="color: #4a4a4a; font-size: 16px; line-height: 1.6;">
            Thank you for your purchase. Here is your personal access code:
          </p>

          <div style="background: #f5f5f5; border-radius: 8px; padding: 24px; text-align: center; margin: 32px 0;">
            <code style="font-size: 28px; font-weight: 600; color: #1a1a1a; letter-spacing: 2px;">${code}</code>
          </div>

          <p style="color: #4a4a4a; font-size: 16px; line-height: 1.6;">
            <strong>To access your CEO Personal OS:</strong>
          </p>
          <ol style="color: #4a4a4a; font-size: 16px; line-height: 1.8;">
            <li>Go to <a href="${process.env.SITE_URL || 'https://your-site.vercel.app'}/access.html" style="color: #0066cc;">CEO Personal OS</a></li>
            <li>Enter your access code</li>
            <li>Start using your personal operating system</li>
          </ol>

          <p style="color: #4a4a4a; font-size: 16px; line-height: 1.6;">
            This code is for your personal use only. Please keep it secure.
          </p>

          <hr style="border: none; border-top: 1px solid #e5e5e5; margin: 32px 0;">

          <p style="color: #888; font-size: 14px;">
            Order #${orderId}<br>
            If you have any questions, reply to this email.
          </p>
        </div>
      `,
    }),
  });

  return response.ok;
}

export default async function handler(req, res) {
  // Only accept POST requests
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    // Get raw body for signature verification
    const rawBody = JSON.stringify(req.body);
    const signature = req.headers['x-shopify-hmac-sha256'];
    const shopifySecret = process.env.SHOPIFY_WEBHOOK_SECRET;

    // Verify webhook signature (if secret is configured)
    if (shopifySecret && !verifyShopifyWebhook(rawBody, signature, shopifySecret)) {
      console.error('Invalid Shopify webhook signature');
      return res.status(401).json({ error: 'Invalid signature' });
    }

    const order = req.body;
    const orderId = order.id?.toString() || order.order_number?.toString();
    const email = order.email || order.customer?.email;
    const customerName = order.customer?.first_name;

    if (!orderId || !email) {
      console.error('Missing order ID or email', { orderId, email });
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Check for idempotency - don't process same order twice
    const existing = await sql`
      SELECT code FROM access_codes WHERE shopify_order_id = ${orderId}
    `;

    if (existing.rows.length > 0) {
      console.log(`Order ${orderId} already processed, code exists`);
      return res.status(200).json({
        success: true,
        message: 'Order already processed',
        code: existing.rows[0].code
      });
    }

    // Generate unique access code
    let code = generateAccessCode();
    let attempts = 0;

    // Ensure code is unique (retry if collision)
    while (attempts < 5) {
      const codeExists = await sql`SELECT 1 FROM access_codes WHERE code = ${code}`;
      if (codeExists.rows.length === 0) break;
      code = generateAccessCode();
      attempts++;
    }

    // Store the access code
    await sql`
      INSERT INTO access_codes (code, email, shopify_order_id, customer_name, created_at)
      VALUES (${code}, ${email}, ${orderId}, ${customerName || null}, NOW())
    `;

    // Send email with access code
    const emailSent = await sendAccessEmail(email, code, customerName, orderId);

    console.log(`Order ${orderId} processed: code=${code}, emailSent=${emailSent}`);

    return res.status(200).json({
      success: true,
      code,
      emailSent
    });

  } catch (error) {
    console.error('Webhook processing error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

export const config = {
  api: {
    bodyParser: true,
  },
};
