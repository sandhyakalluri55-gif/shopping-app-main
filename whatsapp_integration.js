/**
 * Advanced Notification Integration Utility
 * Handles WhatsApp messages and Voice Calls via the Python Flask service
 */

// Dynamic API Base URL detection
// Priority: window.CONFIG.NOTIFY_API_BASE > Local fallback
const NOTIFY_API_BASE = (window.CONFIG && window.CONFIG.NOTIFY_API_BASE) 
    ? window.CONFIG.NOTIFY_API_BASE 
    : "http://127.0.0.1:5000/api";

/**
 * Sends a WhatsApp order confirmation
 */
async function sendWhatsAppOrder(orderId, phone) {
    try {
        console.log(`📡 [Trigger] WhatsApp Order Confirmation for #${orderId}...`);
        const response = await fetch(`${NOTIFY_API_BASE}/whatsapp/send-order-placed`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ order_id: orderId, phone: phone })
        });
        const data = await response.json();
        console.log(data.success ? "✅ WhatsApp Order Sent" : "❌ WhatsApp Order Failed: " + data.error);
    } catch (error) {
        console.error("❌ Notification Service Error:", error);
    }
}

/**
 * Initiates a Voice Call for order confirmation
 */
async function makeOrderVoiceCall(phone, name) {
    try {
        console.log(`📡 [Trigger] Voice Call to ${phone}...`);
        const response = await fetch(`${NOTIFY_API_BASE}/voice/make-call`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ phone: phone, user_name: name })
        });
        const data = await response.json();
        console.log(data.success ? "✅ Voice Call Initiated" : "❌ Voice Call Failed: " + data.error);
    } catch (error) {
        console.error("❌ Notification Service Error:", error);
    }
}

/**
 * Sends a WhatsApp status update (Shipped/Delivered)
 */
async function sendWhatsAppStatus(status, phone) {
    try {
        console.log(`📡 [Trigger] WhatsApp Status (${status}) to ${phone}...`);
        const response = await fetch(`${NOTIFY_API_BASE}/whatsapp/send-status-update`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: status, phone: phone })
        });
        const data = await response.json();
        console.log(data.success ? `✅ WhatsApp Status (${status}) Sent` : "❌ WhatsApp Status Failed");
    } catch (error) {
        console.error("❌ Notification Service Error:", error);
    }
}

/**
 * Sends a WhatsApp "Thank You" message
 */
async function sendWhatsAppThankYou(phone) {
    try {
        console.log(`📡 [Trigger] WhatsApp Thank You to ${phone}...`);
        const response = await fetch(`${NOTIFY_API_BASE}/whatsapp/send-thank-you`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ phone: phone })
        });
        const data = await response.json();
        console.log(data.success ? "✅ WhatsApp Thank You Sent" : "❌ WhatsApp Thank You Failed");
    } catch (error) {
        console.error("❌ Notification Service Error:", error);
    }
}

/**
 * Sends a Promotional Offer via WhatsApp
 */
async function sendWhatsAppOffer(phone, offerText) {
    try {
        console.log(`📡 [Trigger] WhatsApp Offer to ${phone}...`);
        const response = await fetch(`${NOTIFY_API_BASE}/whatsapp/send-promo`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ phone: phone, offer: offerText })
        });
        const data = await response.json();
        console.log(data.success ? "✅ WhatsApp Offer Sent" : "❌ WhatsApp Offer Failed");
    } catch (error) {
        console.error("❌ Notification Service Error:", error);
    }
}
