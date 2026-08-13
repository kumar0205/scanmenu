/**
 * Vercel Serverless Function: /api/whatsapp/twilio
 *
 * Receives incoming WhatsApp messages from Twilio Sandbox,
 * processes them through the ScanMenu conversation engine,
 * and replies via the Twilio REST API.
 *
 * Architecture:
 *   Twilio WhatsApp Sandbox
 *     ↓ POST (application/x-www-form-urlencoded)
 *   This function
 *     ↓ normalise phone + resolve restaurant
 *   Firestore (Firebase Admin SDK — server-side only)
 *     ↓ load/save session + menu + orders
 *   ScanMenu conversation engine (api/_lib/conversation.js)
 *     ↓ Meta-shaped message object
 *   Twilio adapter (api/_lib/twilio.js) → plain text
 *     ↓ Twilio REST API
 *   Customer WhatsApp
 *
 * Security:
 *   - TWILIO_ACCOUNT_SID and TWILIO_AUTH_TOKEN never leave the server
 *   - Firebase Admin credentials never leave the server
 *   - Prices always come from Firestore — never trusted from the customer
 *   - restaurantId is resolved server-side from the Twilio receiving number
 *   - No credentials in logs
 */

import { normalisePhone, normaliseTo, messageToText, resolveInput, sendTwilioMessage, emptyTwiML } from '../_lib/twilio.js';
import { getRoutingByNumber } from '../_lib/firestore.js';
import { handleMessage }      from '../_lib/conversation.js';
import { log, logError }      from '../_lib/logger.js';

export default async function handler(req, res) {
  // ── Only accept POST ───────────────────────────────────────────────────────
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).send('Method Not Allowed');
  }

  // ── Respond immediately with empty TwiML ───────────────────────────────────
  // Twilio expects a response within 15 seconds. We reply instantly and then
  // send the real message asynchronously via the REST API.
  res.setHeader('Content-Type', 'text/xml');
  res.status(200).send(emptyTwiML());

  // ── Parse Twilio webhook fields ────────────────────────────────────────────
  const body       = req.body ?? {};
  const rawFrom    = body.From  ?? '';  // "whatsapp:+919876543210"
  const rawTo      = body.To    ?? '';  // "whatsapp:+14155238886"
  const msgBody    = body.Body  ?? '';  // raw text from the customer
  const messageSid = body.MessageSid ?? '';

  if (!rawFrom || !rawTo) {
    logError('twilio.handler', new Error('Missing From or To in Twilio webhook'));
    return;
  }

  const customerPhone  = normalisePhone(rawFrom);   // "+919876543210"
  const twilioNumber   = normaliseTo(rawTo);         // "+14155238886"

  log('incoming', {
    provider: 'twilio',
    from:     customerPhone,
    to:       twilioNumber,
    sid:      messageSid,
    body:     msgBody.slice(0, 120), // never log more than needed
  });

  try {
    // ── Resolve restaurant from Twilio number ────────────────────────────────
    const routing = await getRoutingByNumber(twilioNumber);
    if (!routing || !routing.active) {
      log('info', {
        context: 'twilio.routing',
        twilioNumber,
        message:  'No active restaurant mapping found. Add a document to whatsappNumbers/' + twilioNumber,
      });
      // Respond gracefully to customer
      await sendTwilioMessage(customerPhone, '⚠️ This WhatsApp number is not linked to a restaurant yet. Please contact support.');
      return;
    }

    const restaurantId = routing.restaurantId;
    log('info', { context: 'twilio.routing', twilioNumber, restaurantId, businessName: routing.businessName });

    // ── Map numbered reply back to button ID (if applicable) ────────────────
    // We track lastMsg in session so the user can reply "1", "2", "3" instead of button IDs.
    // For now, pass the raw text; resolveInput will handle it.
    // (lastMsg tracking is a Phase 2 enhancement — for the sandbox test the
    //  conversation engine accepts typed keyword inputs like "action_menu" or
    //  recognises hi/menu/hello globally.)
    const { input, inputType } = resolveInput(msgBody, null);

    // ── Run the conversation engine ──────────────────────────────────────────
    const replyMsg = await handleMessage({
      phone:        customerPhone,
      restaurantId,
      input,
      inputType,
      profileName:  null, // Twilio sandbox doesn't provide profile names
    });

    // ── Convert Meta message → plain text for Twilio ─────────────────────────
    const replyText = messageToText(replyMsg);

    log('outgoing', {
      provider:   'twilio',
      to:         customerPhone,
      restaurant: restaurantId,
      textLen:    replyText.length,
    });

    // ── Send via Twilio REST API ───────────────────────────────────────────────
    await sendTwilioMessage(customerPhone, replyText);

  } catch (err) {
    logError('twilio.handler', err);
    // Try to send a safe fallback message (best-effort)
    try {
      await sendTwilioMessage(customerPhone, '⚠️ Something went wrong. Please try again shortly.');
    } catch (_) { /* ignore secondary error */ }
  }
}
