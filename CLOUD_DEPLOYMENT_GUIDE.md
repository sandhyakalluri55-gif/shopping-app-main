# Cloud Deployment Guide: Getting Your Permanent URL

This guide will help you move your app from your computer to the cloud so you have a **permanent working link**.

---

## 1. Setup MongoDB Atlas (Cloud Database)
1.  Go to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas/register) and create a free account.
2.  **Create a Cluster**: Choose the free "M0" tier.
3.  **Database Access**: Create a database user with a username and password.
4.  **Network Access**: Add IP `0.0.0.0/0` (allows access from anywhere, required for Render).
5.  **Get Connection String**: Click "Connect" -> "Drivers" -> Copy the `mongodb+srv://...` link.
6.  **Update .env**: Paste this link into your `MONGODB_URI` in Render (Step 3).

---

## 2. Push Code to GitHub
1.  Initialize a Git repository in your project folder:
    ```bash
    git init
    git add .
    git commit -m "Prepare for cloud deployment"
    ```
2.  Create a new repository on [GitHub](https://github.com/new).
3.  Follow the GitHub instructions to push your code:
    ```bash
    git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO_NAME.git
    git branch -M main
    git push -u origin main
    ```

---

## 3. Deploy to Render.com
You will need to create **two** Web Services on Render.

### Service A: Main Application (Node.js)
1.  Click **New +** -> **Web Service**.
2.  Connect your GitHub repository.
3.  **Name**: `shopping-app` (or similar).
4.  **Runtime**: `Node`.
5.  **Build Command**: `npm install`.
6.  **Start Command**: `node server.js`.
7.  **Environment Variables**: Add all variables from the `NODE.JS SERVER` section of `.env.example`.

### Service B: Notification Service (Python)
1.  Click **New +** -> **Web Service**.
2.  Connect the same GitHub repository.
3.  **Name**: `notification-service`.
4.  **Runtime**: `Python`.
5.  **Build Command**: `pip install -r requirements.txt`.
6.  **Start Command**: `python whatsapp_service.py`.
7.  **Environment Variables**: Add all variables from the `PYTHON SERVICE` section of `.env.example`.

---

## 4. Final Connection
1.  Once the **Python Service** is live, copy its URL (e.g., `https://notification-service.onrender.com`).
2.  Go back to your **Main App** environment variables on Render.
3.  Set `PYTHON_SERVICE_URL` to that Python URL.
4.  Set `APP_BASE_URL` in the Python service to your Main App URL.

---

### Important Notes
- **Twilio Sandbox**: Remember that receivers still need to join your sandbox (send the `join` code) for the messages to be delivered.
- **Razorpay**: Update your Razorpay dashboard with the new URL if you are using webhooks.
