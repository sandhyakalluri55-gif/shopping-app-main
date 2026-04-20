# Twilio WhatsApp Integration Setup Guide

Follow these steps to set up the Twilio WhatsApp Sandbox for real-time messaging.

## 1. Create a Twilio Account
- Go to [Twilio.com](https://www.twilio.com/) and sign up for a free trial account.
- Once logged in, go to your **Console Dashboard**.
- Copy your **Account SID** and **Auth Token**.

## 2. Setup the WhatsApp Sandbox
- In the Twilio Console, navigate to **Messaging > Try it Out > Send a WhatsApp Message**.
- You will see a sandbox number (usually `+1 415 523 8886`).
- **Join the Sandbox**: Send a WhatsApp message from your personal phone to this number with the code provided (e.g., `join <your-code>`).
- You will receive a confirmation message back: "You are all set! The sandbox can now send/receive messages from you."

## 3. Configure the Project
- Open the `whatsapp.env` file in the project directory.
- Replace the placeholders with your actual credentials:
  ```env
  ACCOUNT_SID=ACXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX
  AUTH_TOKEN=your_real_auth_token_here
  TWILIO_WHATSAPP_NUMBER=whatsapp:+14155238886
  DEFAULT_COUNTRY_CODE=+91
  ```

## 4. Run the Services
- Ensure you have Python and Node.js installed.
- Install Python dependencies:
  ```bash
  pip install flask flask-cors twilio python-dotenv
  ```
- Install Node.js dependencies:
  ```bash
  npm install
  ```
- Run the WhatsApp service:
  ```bash
  python whatsapp_service.py
  ```
- Run the main server:
  ```bash
  node server.js
  ```

## 5. WhatsApp Integration Features

### Automatic Messages
1. **Order Placed**: Sent automatically when an order is placed
2. **Order Shipped**: Sent when order status is updated to "Shipped"
3. **Order Delivered**: Sent when order status is updated to "Delivered"
4. **Thank You**: Sent automatically after delivery confirmation
5. **Promotional Offers**: Can be sent manually via admin interface

### Manual Order Management
- Access the admin panel at `admin.html` to manually update order statuses
- Each status change automatically triggers the appropriate WhatsApp message
- Send promotional messages to specific users

### API Endpoints
- `PUT /api/orders/:id/ship` - Mark order as shipped
- `PUT /api/orders/:id/deliver` - Mark order as delivered
- `POST /api/whatsapp/send-promo/:user_id` - Send promotional message
- `PUT /api/admin/orders/:id/status` - Update order status (admin)

## 6. Testing the Integration
1. **Order Flow**: Place an order → Receive "Order Placed" message
2. **Status Updates**: Use `admin.html` to update order status → Receive status messages
3. **Promotional Messages**: Use the promo section in `admin.html` to send offers
4. **Automatic Delivery**: Orders marked as "Delivered" automatically send thank you messages

> [!WARNING]
> Because you are using the Twilio Sandbox, you can **only** send messages to phone numbers that have joined your sandbox using the `join` command. To send to any number, you would need to upgrade to a paid account and get a WhatsApp-approved sender.

> [!NOTE]
> Phone numbers are now stored with orders for reliable WhatsApp delivery. The system automatically formats numbers and handles international dialing.
