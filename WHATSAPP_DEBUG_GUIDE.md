# WhatsApp Debugging Checklist & Solutions

If you are not receiving WhatsApp messages, follow this step-by-step guide to identify where the break is.

## 1. Credentials Check (Most Common)
Open [whatsapp.env](file:///c:/Users/lokes/Desktop/chat5/chat4%20-%20Copy/whatsapp.env) and ensure your `ACCOUNT_SID` and `AUTH_TOKEN` are copied exactly from your [Twilio Console](https://www.twilio.com/console).
- **Correct**: `ACCOUNT_SID=AC839...`
- **Incorrect**: `ACCOUNT_SID=your_account_sid_here`

## 2. Sandbox Join Status
Twilio Sandbox **will not** send messages to you unless you explicitly join it first.
- **Action**: Send a WhatsApp message from your phone to `+1 415 523 8886` with the text: **`join <your-sandbox-word>`**.
- **Verification**: You should receive a reply saying: *"You are all set!..."*

## 3. Server Startup Console
Watch the terminal where you ran `python whatsapp_service.py`. 
- Our new **Pre-flight Check** will print warnings if it detects placeholders.
- If you see `⚠️ WARNING`, the service will not be able to send messages.

## 4. Browser Console Logs
Open your web application, press **F12**, and go to the **Console** tab.
- Look for: `📡 [Trigger] WhatsApp Order Confirmation...`
- If you see `❌ WhatsApp Order Failed: 401 Unauthorized`, it means your credentials in `.env` are still wrong.
- If you see `❌ WhatsApp Order Failed: 404 Not Found`, ensure you are running `whatsapp_service.py` (not `whatsapp_orders.py`).

## 5. Country Code Format
The system now automatically adds `+91` (India) if you enter a 10-digit number.
- If you are calling a different country, you **must** enter the full number with `+` and country code in the input field.

## 6. Trial Account Balance
If you have a Trial Account, verify your balance hasn't hit zero.
- Twilio gives approximately $15 for testing, which is plenty, but it can expire or be used up if testing voice calls frequently.

---

### How to see the "Real Result"
1. Update `whatsapp.env` with your real keys.
2. Start the service: `python whatsapp_service.py`.
3. Go to the web app, place an order, and use your real phone number.
4. Check both the **Terminal** and your **WhatsApp app** instantly.
