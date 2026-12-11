// Sends a booking request to the hotel's inbox through a Gmail account.
// Needs two environment variables in Vercel: GMAIL_USER and GMAIL_APP_PASSWORD.
// Optional: HOTEL_EMAIL (defaults to info@hayatgrand.com).
const nodemailer = require('nodemailer');

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const clip = (s, n = 300) => String(s ?? '').slice(0, n);

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ok: false, error: 'POST only'});
  const {GMAIL_USER, GMAIL_APP_PASSWORD} = process.env;
  const to = process.env.HOTEL_EMAIL || 'info@hayatgrand.com';
  if (!GMAIL_USER || !GMAIL_APP_PASSWORD) return res.status(503).json({ok: false, error: 'Email is not set up yet'});
  let b = req.body;
  if (typeof b === 'string') { try { b = JSON.parse(b); } catch (e) { b = {}; } }
  b = b || {};
  if (b._honey) return res.status(200).json({ok: true});
  const fields = b.fields && typeof b.fields === 'object' ? b.fields : {};
  const name = clip(fields['Guest name'], 120), phone = clip(fields['Phone / WhatsApp'], 60);
  if (!phone || phone === '(not given)') return res.status(400).json({ok: false, error: 'Phone is required'});
  const rows = Object.entries(fields).slice(0, 20).map(([k, v]) => `<tr><td style="padding:8px 14px;border-bottom:1px solid #eee;color:#7C7166;font:13px Arial">${esc(clip(k, 60))}</td><td style="padding:8px 14px;border-bottom:1px solid #eee;font:600 14px Arial;color:#1E1A16">${esc(clip(v, 500))}</td></tr>`).join('');
  const html = `<div style="max-width:600px;margin:auto;font-family:Arial"><div style="background:#1E1A16;color:#E6C98E;padding:18px 20px;font:600 18px Georgia">Hayat Grand · New booking request</div><table style="width:100%;border-collapse:collapse;background:#fff">${rows}</table><p style="font:12px Arial;color:#7C7166;padding:12px 4px">Sent automatically from the Hayat Grand website. Reply to the guest by phone or WhatsApp.</p></div>`;
  const text = Object.entries(fields).map(([k, v]) => `${k}: ${v}`).join('\n');
  try {
    const t = nodemailer.createTransport({service: 'gmail', auth: {user: GMAIL_USER, pass: GMAIL_APP_PASSWORD}});
    const email = clip(fields['Email'], 120);
    await t.sendMail({from: `"Hayat Grand Website" <${GMAIL_USER}>`, to, subject: clip(b.subject || `New booking request: ${name || 'Guest'}`, 200), text, html, ...(email && email.includes('@') ? {replyTo: email} : {})});
    return res.status(200).json({ok: true});
  } catch (e) {
    console.error('sendMail failed', e && e.message);
    return res.status(502).json({ok: false, error: 'Could not send'});
  }
};
