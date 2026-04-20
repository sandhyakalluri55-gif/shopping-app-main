import os
import requests
from dotenv import load_dotenv

# Load environment variables
load_dotenv('whatsapp.env')

ACCOUNT_SID = os.getenv('ACCOUNT_SID')
AUTH_TOKEN = os.getenv('AUTH_TOKEN')
TWILIO_NUMBER = os.getenv('TWILIO_WHATSAPP_NUMBER', 'whatsapp:+14155238886')

def test_delivery():
    print("\n--- WhatsApp Delivery Test ---")
    
    # 1. Check Credentials
    if not ACCOUNT_SID or "your_" in ACCOUNT_SID:
        print("❌ ERROR: ACCOUNT_SID is missing or a placeholder in whatsapp.env")
        return
    if not AUTH_TOKEN or "your_" in AUTH_TOKEN:
        print("❌ ERROR: AUTH_TOKEN is missing or a placeholder in whatsapp.env")
        return
        
    print(f"✅ Credentials found: {ACCOUNT_SID[:5]}...{ACCOUNT_SID[-5:]}")
    
    # 2. Get Recipient Phone
    phone = input("\nEnter your phone number (with country code, e.g., +91XXXXXXXXXX): ").strip()
    if not phone.startswith('whatsapp:'):
        phone = f"whatsapp:{phone}"
    
    # 3. Send Test Message via the Backend Service
    # Note: We use the local service if running, otherwise we can call Twilio directly
    # For this test, we call our own API to verify the whole stack
    url = "http://127.0.0.1:5000/api/whatsapp/send-order-placed"
    payload = {
        "order_id": "TEST-123",
        "phone": phone
    }
    
    print(f"📡 Sending request to backend: {url}...")
    try:
        response = requests.post(url, json=payload)
        data = response.json()
        
        if response.status_code == 200 and data.get('success'):
            print(f"✅ SUCCESS! Message sent via Twilio. SID: {data.get('sid')}")
            print("\nCheck your WhatsApp now!")
        else:
            print(f"❌ FAILED: {data.get('error', 'Unknown error')}")
            if "Authenticate" in str(data.get('error')):
                print("👉 Fix: Your Auth Token or SID is incorrect.")
            elif "not a valid" in str(data.get('error')):
                print("👉 Fix: Ensure the phone number format is correct (whatsapp:+91...)")
            elif "sandbox" in str(data.get('error')).lower():
                print("👉 Fix: You must join the sandbox first (send 'join <word>' to Twilio number).")
                
    except Exception as e:
        print(f"❌ CONNECTION ERROR: Is the backend service running? ({str(e)})")
        print("👉 Run 'python whatsapp_service.py' first.")

if __name__ == "__main__":
    test_delivery()
