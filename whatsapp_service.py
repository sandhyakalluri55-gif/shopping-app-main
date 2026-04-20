import os
import time
from flask import Flask, request, jsonify
from flask_cors import CORS
from twilio.rest import Client
from dotenv import load_dotenv

# Load environment variables
load_dotenv('whatsapp.env')

app = Flask(__name__)
CORS(app)

# Base URL for promotional links
APP_BASE_URL = os.getenv('APP_BASE_URL', 'http://localhost:3000')

# Twilio Configuration
ACCOUNT_SID = os.getenv('ACCOUNT_SID')
AUTH_TOKEN = os.getenv('AUTH_TOKEN')
TWILIO_WHATSAPP_NUMBER = os.getenv('TWILIO_WHATSAPP_NUMBER', 'whatsapp:+14155238886')
TWILIO_VOICE_NUMBER = os.getenv('TWILIO_VOICE_NUMBER', '+14155238886') # Often same as sandbox or regular number
DEFAULT_COUNTRY_CODE = '+91'

def format_phone(phone, is_whatsapp=True):
    """
    Formats the phone number to E.164. 
    Assumes +91 if input is exactly 10 digits.
    """
    phone = str(phone).strip()
    if phone.startswith('whatsapp:'):
        phone = phone.replace('whatsapp:', '')
    
    # Remove any non-numeric characters except +
    clean_phone = "".join([c for c in phone if c.isdigit() or c == '+'])
    
    if len(clean_phone) == 10 and not clean_phone.startswith('+'):
        clean_phone = DEFAULT_COUNTRY_CODE + clean_phone
    elif not clean_phone.startswith('+'):
        clean_phone = '+' + clean_phone
    
    if is_whatsapp:
        return f"whatsapp:{clean_phone}"
    return clean_phone

def get_twilio_client():
    if not ACCOUNT_SID or not AUTH_TOKEN or "your_" in ACCOUNT_SID:
        return None, "Twilio credentials are missing or placeholders."
    return Client(ACCOUNT_SID, AUTH_TOKEN), None

# --- WHATSAPP ENDPOINTS ---

@app.route('/api/whatsapp/send-order-placed', methods=['POST'])
def send_order_placed():
    print(f"\n[RECEIVE] WhatsApp Order Placed Request: {request.json}")
    client, error = get_twilio_client()
    if error: return jsonify({"success": False, "error": error}), 500

    data = request.json
    phone = format_phone(data.get('phone'))
    order_id = data.get('order_id', 'N/A')
    
    body = f"✅ Order Placed Successfully! Your Order ID is {order_id}. Thank you for choosing Shopping Insights!"
    
    try:
        message = client.messages.create(body=body, from_=TWILIO_WHATSAPP_NUMBER, to=phone)
        print(f"[SUCCESS] WhatsApp sent to {phone}. SID: {message.sid}")
        return jsonify({"success": True, "sid": message.sid}), 200
    except Exception as e:
        error_msg = str(e)
        if "not a valid" in error_msg:
            error_msg = "Invalid phone number format. Use E.164 (e.g. +91XXXXXXXXXX)"
        elif "sandbox" in error_msg.lower():
            error_msg = "Recipient has not joined the Twilio Sandbox. Ask them to send the 'join' code."
        elif "Authenticate" in error_msg:
            error_msg = "Twilio Authentication failed. Check your ACCOUNT_SID and AUTH_TOKEN."
            
        print(f"[ERROR] WhatsApp failed: {error_msg}")
        return jsonify({"success": False, "error": error_msg}), 500

@app.route('/api/whatsapp/send-status-update', methods=['POST'])
def send_status_update():
    print(f"\n[RECEIVE] WhatsApp Status Update Request: {request.json}")
    client, error = get_twilio_client()
    if error: return jsonify({"success": False, "error": error}), 500

    data = request.json
    phone = format_phone(data.get('phone'))
    status = data.get('status', 'Updated') # Shipped, Delivered, Cancelled
    
    status_emoji = "🚚" if status == "Shipped" else "📦" if status == "Delivered" else "❌"
    body = f"{status_emoji} Update: Your order has been {status} successfully."
    
    try:
        message = client.messages.create(body=body, from_=TWILIO_WHATSAPP_NUMBER, to=phone)
        print(f"[SUCCESS] WhatsApp status ({status}) sent to {phone}. SID: {message.sid}")
        return jsonify({"success": True, "sid": message.sid}), 200
    except Exception as e:
        print(f"[ERROR] WhatsApp failed: {str(e)}")
        return jsonify({"success": False, "error": str(e)}), 500

@app.route('/api/whatsapp/send-thank-you', methods=['POST'])
def send_thank_you():
    print(f"\n[RECEIVE] WhatsApp Thank You Request: {request.json}")
    client, error = get_twilio_client()
    if error: return jsonify({"success": False, "error": error}), 500

    data = request.json
    phone = format_phone(data.get('phone'))
    
    body = "🎁 Thank you for shopping with us! We hope you love your purchase. See you again soon! ❤️"
    
    try:
        message = client.messages.create(body=body, from_=TWILIO_WHATSAPP_NUMBER, to=phone)
        print(f"[SUCCESS] Thank You message sent to {phone}. SID: {message.sid}")
        return jsonify({"success": True, "sid": message.sid}), 200
    except Exception as e:
        print(f"[ERROR] Thank You failed: {str(e)}")
        return jsonify({"success": False, "error": str(e)}), 500

@app.route('/api/whatsapp/send-promo', methods=['POST'])
def send_promo():
    print(f"\n[RECEIVE] WhatsApp Promo Request: {request.json}")
    client, error = get_twilio_client()
    if error: return jsonify({"success": False, "error": error}), 500

    data = request.json
    phone = format_phone(data.get('phone'))
    offer = data.get('offer', "Special 50% Discount on your next purchase!")
    
    body = f"🔥 FLASH OFFER: {offer} \nShop now: {APP_BASE_URL}/product.html"
    
    try:
        message = client.messages.create(body=body, from_=TWILIO_WHATSAPP_NUMBER, to=phone)
        print(f"[SUCCESS] Promo sent to {phone}. SID: {message.sid}")
        return jsonify({"success": True, "sid": message.sid}), 200
    except Exception as e:
        print(f"[ERROR] Promo failed: {str(e)}")
        return jsonify({"success": False, "error": str(e)}), 500

# --- VOICE CALL ENDPOINT ---

@app.route('/api/voice/make-call', methods=['POST'])
def make_call():
    print(f"\n[RECEIVE] Voice Call Request: {request.json}")
    client, error = get_twilio_client()
    if error: return jsonify({"success": False, "error": error}), 500

    data = request.json
    phone = format_phone(data.get('phone'), is_whatsapp=False)
    user_name = data.get('user_name', 'Customer')
    
    # Dynamic TwiML
    twiml = f'<Response><Say voice="alice">Hello {user_name}! Your order has been placed successfully on Shopping Insights. We are preparing it for shipment. Thank you for shopping with us! Goodbye.</Say></Response>'
    
    try:
        call = client.calls.create(twiml=twiml, from_=TWILIO_VOICE_NUMBER, to=phone)
        print(f"[SUCCESS] Voice Call initiated to {phone}. SID: {call.sid}")
        return jsonify({"success": True, "sid": call.sid}), 200
    except Exception as e:
        print(f"[ERROR] Voice Call failed: {str(e)}")
        return jsonify({"success": False, "error": str(e)}), 500

# --- CREDENTIALS CHECK ---
def check_credentials():
    print("\n--- TWILIO PRE-FLIGHT CHECK ---")
    if not ACCOUNT_SID or "your_" in ACCOUNT_SID:
        print("WARNING: ACCOUNT_SID is missing or still a placeholder!")
    else:
        print(f"SUCCESS: ACCOUNT_SID found: {ACCOUNT_SID[:5]}...{ACCOUNT_SID[-5:]}")
    
    if not AUTH_TOKEN or "your_" in AUTH_TOKEN:
        print("WARNING: AUTH_TOKEN is missing or still a placeholder!")
    else:
        print("SUCCESS: AUTH_TOKEN found (hidden for security)")
    
    if "whatsapp:" not in TWILIO_WHATSAPP_NUMBER:
        print("TIP: Ensure TWILIO_WHATSAPP_NUMBER starts with 'whatsapp:'")
    print("----------------------------------\n")

if __name__ == '__main__':
    check_credentials()
    port = int(os.getenv('PORT', 5000))
    print(f"Advanced Notification Service running on port {port}...")
    app.run(host='0.0.0.0', port=port, debug=False)
