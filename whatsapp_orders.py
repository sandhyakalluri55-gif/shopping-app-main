import os
from flask import Flask, request, jsonify
from flask_cors import CORS
from twilio.rest import Client
from dotenv import load_dotenv

# Load credentials from environment
load_dotenv('whatsapp.env')

app = Flask(__name__)
CORS(app)

# Twilio Config
ACCOUNT_SID = os.getenv('ACCOUNT_SID')
AUTH_TOKEN = os.getenv('AUTH_TOKEN')
TWILIO_NUMBER = 'whatsapp:+14155238886'

def send_whatsapp_message(text, number):
    """
    Sends a WhatsApp message using Twilio SDK
    """
    try:
        if not ACCOUNT_SID or not AUTH_TOKEN:
            print("❌ WhatsApp Error: ACCOUNT_SID or AUTH_TOKEN not found in environment")
            return False
            
        client = Client(ACCOUNT_SID, AUTH_TOKEN)
        
        # Ensure number starts with whatsapp: prefix
        if not str(number).startswith('whatsapp:'):
            number = f'whatsapp:{number}'
            
        message = client.messages.create(
            body=text,
            from_=TWILIO_NUMBER,
            to=number
        )
        print(f"WhatsApp message sent! SID: {message.sid}")
        return True
    except Exception as e:
        print(f"WhatsApp message failed: {str(e)}")
        return False

@app.route('/send-order-placed', methods=['POST'])
def order_placed():
    data = request.json or {}
    order_id = data.get('order_id', 'N/A')
    phone = data.get('phone', '+91XXXXXXXXXX')
    
    msg_text = f"✅ Your order has been placed successfully. Order ID: {order_id}"
    
    success = send_whatsapp_message(msg_text, phone)
    if success:
        return "Message Sent", 200
    return "Error sending message", 500

@app.route('/send-order-shipped', methods=['POST'])
def order_shipped():
    data = request.json or {}
    phone = data.get('phone', '+91XXXXXXXXXX')
    
    msg_text = "🚚 Your order has been shipped"
    
    success = send_whatsapp_message(msg_text, phone)
    if success:
        return "Message Sent", 200
    return "Error sending message", 500

@app.route('/send-order-delivered', methods=['POST'])
def order_delivered():
    data = request.json or {}
    phone = data.get('phone', '+91XXXXXXXXXX')
    
    msg_text = "📦 Your order has been delivered"
    
    success = send_whatsapp_message(msg_text, phone)
    if success:
        return "Message Sent", 200
    return "Error sending message", 500

@app.route('/send-order-cancelled', methods=['POST'])
def order_cancelled():
    data = request.json or {}
    phone = data.get('phone', '+91XXXXXXXXXX')
    
    msg_text = "❌ Your order has been cancelled"
    
    success = send_whatsapp_message(msg_text, phone)
    if success:
        return "Message Sent", 200
    return "Error sending message", 500

if __name__ == '__main__':
    print("WhatsApp Notification Service running on port 5000...")
    app.run(port=5000, debug=True)
