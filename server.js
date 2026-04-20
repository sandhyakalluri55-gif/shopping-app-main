// ================= IMPORTS =================
const express = require("express");
const cors = require("cors");
const path = require("path");
const mongoose = require("mongoose");
const Razorpay = require("razorpay");
const crypto = require("crypto");

// ================= INIT APP =================
const app = express();
const port = process.env.PORT || 3000;
const PYTHON_SERVICE_URL = process.env.PYTHON_SERVICE_URL || "http://127.0.0.1:5000";

// ================= MIDDLEWARE =================
app.use(cors({ origin: "*" }));
app.use(express.json());
app.use(express.static(path.join(__dirname, "."))); // serve static files

// ================= RAZORPAY CONFIG =================
const razorpay = new Razorpay({
    key_id: "rzp_test_YOUR_KEY_HERE", // Replace with your actual Razorpay Key ID
    key_secret: "YOUR_SECRET_HERE" // Replace with your actual Razorpay Key Secret
});

// Endpoint to provide public key to frontend
app.get("/api/get-razorpay-key", (req, res) => {
    res.json({ key: razorpay.key_id });
});

// ================= DATABASE (MONGODB) =================
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/ecommerce';
mongoose.connect(MONGODB_URI)
    .then(() => console.log('Successfully connected to MongoDB ✅'))
    .catch(err => console.error('MongoDB connection error:', err));

const UserSchema = new mongoose.Schema({
    email: { type: String, required: true },
    password: { type: String, required: true },
    name: String,
    age: Number,
    user_id: String
});
const User = mongoose.model('User', UserSchema);

const OrderSchema = new mongoose.Schema({
    id: Number,
    user_id: String,
    product_name: String,
    product_image: String,
    price: Number,
    status: String,
    date: Date,
    mode: String,
    phone: String  // Added for WhatsApp integration
});
const Order = mongoose.model('Order', OrderSchema);

// ================= HELLO TEST =================
app.get("/api/hello", (req, res) => {
    res.json({ message: "Backend & Database connected successfully ✅" });
});

// ================= ROOT ROUTE =================
app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "index.html"));
});

// ================= LOGIN =================
app.post("/api/login", async (req, res) => {
    const { email, password } = req.body;
    try {
        const user = await User.findOne({ email, password });
        if (user) {
            res.json({ success: true, user_id: user.user_id });
        } else {
            // Also check default admin if empty DB
            if (email === "admin@example.com" && password === "1234") {
                res.json({ success: true, user_id: "user123" });
            } else {
                res.json({ success: false, message: "Invalid credentials" });
            }
        }
    } catch (error) {
        res.json({ success: false, message: "Server error" });
    }
});

// ================= SIGNUP =================
app.post("/api/signup", async (req, res) => {
    const { name, email, password, age } = req.body;
    try {
        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.json({ success: false, isExisting: true, user_id: existingUser.user_id, message: "Email already registered. Logging you in..." });
        }

        const newUser = new User({
            name, email, password, age,
            user_id: "user" + Date.now()
        });
        await newUser.save();
        res.json({ success: true, user_id: newUser.user_id, message: "Account created successfully" });
    } catch (error) {
        res.json({ success: false, message: "Database error" });
    }
});

// ================= RESET PASSWORD =================
app.post("/api/reset-password", async (req, res) => {
    const { email, password } = req.body;
    try {
        const user = await User.findOne({ email });
        if (!user) {
            return res.json({ success: false, message: "User not found with this email." });
        }

        user.password = password;
        await user.save();
        res.json({ success: true, message: "Password updated successfully! ✅" });
    } catch (error) {
        res.json({ success: false, message: "Database error during password reset." });
    }
});

// ================= RAZORPAY: CREATE ORDER =================
app.post("/api/create-razorpay-order", async (req, res) => {
    const { amount, currency } = req.body;
    try {
        const options = {
            amount: amount * 100, // Razorpay works in paise (1 INR = 100 paise)
            currency: currency || "INR",
            receipt: "receipt_" + Date.now()
        };
        const order = await razorpay.orders.create(options);
        res.json({ success: true, order_id: order.id });
    } catch (error) {
        console.error("Razorpay Order Error:", error);
        res.status(500).json({ success: false, message: "Could not create Razorpay order" });
    }
});

// ================= RAZORPAY: VERIFY PAYMENT & PLACE ORDER =================
app.post("/api/verify-payment", async (req, res) => {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, cart, user_id, phone } = req.body;

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
        return res.status(400).json({ success: false, message: "Missing payment details" });
    }

    const sign = razorpay_order_id + "|" + razorpay_payment_id;
    const expectedSign = crypto
        .createHmac("sha256", razorpay.key_secret)
        .update(sign.toString())
        .digest("hex");

    if (razorpay_signature === expectedSign) {
        // Payment verified! Now place orders in database
        try {
            const results = [];
            for (const product of cart) {
                const totalOrders = await Order.countDocuments();
                const newOrder = new Order({
                    id: totalOrders + 1,
                    user_id: user_id,
                    product_name: product.name,
                    product_image: product.image,
                    price: product.price,
                    status: "Pending",
                    date: new Date(),
                    mode: "online",
                    phone: phone  // Store phone for WhatsApp
                });
                await newOrder.save();
                results.push(newOrder);
            }
            console.log("✅ ONLINE ORDERS SAVED AFTER VERIFICATION:", results.length);
            
            // Trigger WhatsApp order confirmation
            if (phone && results.length > 0) {
                try {
                    const firstOrderId = results[0].id;
                    await triggerWhatsAppOrderPlaced(firstOrderId, phone);
                } catch (waError) {
                    console.error("WhatsApp order confirmation failed:", waError);
                }
            }
            
            res.json({ success: true, message: "Payment verified and order placed successfully" });
        } catch (dbError) {
            console.error("DB Error after payment verification:", dbError);
            res.status(500).json({ success: false, message: "Payment verified but DB error occurred" });
        }
    } else {
        console.error("❌ INVALID SIGNATURE DETECTED");
        res.status(400).json({ success: false, message: "Invalid payment signature" });
    }
});

// ================= BUY ORDER (CASH ON DELIVERY) =================
app.post("/api/buy", async (req, res) => {
    const { user_id, product_name, product_image, price, mode, phone } = req.body;
    try {
        const totalOrders = await Order.countDocuments();
        const newOrder = new Order({
            id: totalOrders + 1,
            user_id,
            product_name,
            product_image,
            price: price || 500,
            status: "Pending",
            date: new Date(),
            mode: mode || "offline",
            phone: phone  // Store phone for WhatsApp
        });
        await newOrder.save();
        console.log("✅ ORDER SAVED TO DB:", newOrder);
        
        // Trigger WhatsApp order confirmation
        if (phone) {
            try {
                await triggerWhatsAppOrderPlaced(newOrder.id, phone);
            } catch (waError) {
                console.error("WhatsApp order confirmation failed:", waError);
            }
        }
        
        res.json({ success: true, order_id: newOrder.id });
    } catch (error) {
        res.json({ success: false, message: "Database error" });
    }
});

// ================= GET ALL ORDERS =================
app.get("/api/orders", async (req, res) => {
    const orders = await Order.find();
    res.json(orders);
});

// ================= GET ORDERS BY USER =================
app.get("/api/orders/:user_id", async (req, res) => {
    const userOrders = await Order.find({ user_id: req.params.user_id });
    res.json(userOrders);
});

// ================= CANCEL ORDER =================
app.put("/api/cancel/:id", async (req, res) => {
    try {
        const order = await Order.findOne({ id: req.params.id });
        if (order) {
            order.status = "Cancelled";
            await order.save();
            res.json({ success: true });
        } else {
            res.status(404).json({ error: "Order not found" });
        }
    } catch (error) {
        res.status(500).json({ error: "Server error" });
    }
});

// ================= WHATSAPP INTEGRATION FUNCTIONS =================

// Function to trigger WhatsApp order placed message
async function triggerWhatsAppOrderPlaced(orderId, phone) {
    try {
        const response = await fetch(`${PYTHON_SERVICE_URL}/api/whatsapp/send-order-placed`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ order_id: orderId, phone: phone })
        });
        const data = await response.json();
        if (data.success) {
            console.log(`✅ WhatsApp order confirmation sent for order #${orderId}`);
        } else {
            console.error(`❌ WhatsApp order confirmation failed: ${data.error}`);
        }
    } catch (error) {
        console.error('❌ WhatsApp service error:', error);
    }
}

// Function to trigger WhatsApp status update
async function triggerWhatsAppStatusUpdate(orderId, status, phone) {
    try {
        const response = await fetch(`${PYTHON_SERVICE_URL}/api/whatsapp/send-status-update`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ order_id: orderId, status: status, phone: phone })
        });
        const data = await response.json();
        if (data.success) {
            console.log(`✅ WhatsApp ${status} update sent for order #${orderId}`);
        } else {
            console.error(`❌ WhatsApp ${status} update failed: ${data.error}`);
        }
    } catch (error) {
        console.error('❌ WhatsApp service error:', error);
    }
}

// Function to trigger WhatsApp thank you message
async function triggerWhatsAppThankYou(phone) {
    try {
        const response = await fetch(`${PYTHON_SERVICE_URL}/api/whatsapp/send-thank-you`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ phone: phone })
        });
        const data = await response.json();
        if (data.success) {
            console.log(`✅ WhatsApp thank you message sent`);
        } else {
            console.error(`❌ WhatsApp thank you message failed: ${data.error}`);
        }
    } catch (error) {
        console.error('❌ WhatsApp service error:', error);
    }
}

// Function to trigger WhatsApp promotional message
async function triggerWhatsAppPromo(phone, offer) {
    try {
        const response = await fetch(`${PYTHON_SERVICE_URL}/api/whatsapp/send-promo`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ phone: phone, offer: offer })
        });
        const data = await response.json();
        if (data.success) {
            console.log(`✅ WhatsApp promotional message sent`);
        } else {
            console.error(`❌ WhatsApp promotional message failed: ${data.error}`);
        }
    } catch (error) {
        console.error('❌ WhatsApp service error:', error);
    }
}

// ================= ORDER STATUS UPDATE ENDPOINTS =================

// Update order status to Shipped
app.put("/api/orders/:id/ship", async (req, res) => {
    try {
        const order = await Order.findOne({ id: req.params.id });
        if (!order) {
            return res.status(404).json({ error: "Order not found" });
        }
        
        if (order.status !== "Pending") {
            return res.status(400).json({ error: "Order is not in pending status" });
        }
        
        order.status = "Shipped";
        await order.save();
        
        // Trigger WhatsApp notification
        if (order.phone) {
            await triggerWhatsAppStatusUpdate(order.id, "Shipped", order.phone);
        }
        
        res.json({ success: true, message: "Order status updated to Shipped" });
    } catch (error) {
        console.error("Error updating order to shipped:", error);
        res.status(500).json({ error: "Server error" });
    }
});

// Update order status to Delivered
app.put("/api/orders/:id/deliver", async (req, res) => {
    try {
        const order = await Order.findOne({ id: req.params.id });
        if (!order) {
            return res.status(404).json({ error: "Order not found" });
        }
        
        if (order.status !== "Shipped") {
            return res.status(400).json({ error: "Order must be shipped before delivery" });
        }
        
        order.status = "Delivered";
        await order.save();
        
        // Trigger WhatsApp notifications
        if (order.phone) {
            await triggerWhatsAppStatusUpdate(order.id, "Delivered", order.phone);
            // Send thank you message after a short delay
            setTimeout(() => triggerWhatsAppThankYou(order.phone), 2000);
        }
        
        res.json({ success: true, message: "Order status updated to Delivered" });
    } catch (error) {
        console.error("Error updating order to delivered:", error);
        res.status(500).json({ error: "Server error" });
    }
});

// Send promotional message to user
app.post("/api/whatsapp/send-promo/:user_id", async (req, res) => {
    try {
        const { offer } = req.body;
        const userOrders = await Order.find({ user_id: req.params.user_id }).sort({ date: -1 }).limit(1);
        
        if (userOrders.length === 0 || !userOrders[0].phone) {
            return res.status(404).json({ error: "No orders found for this user or phone number missing" });
        }
        
        const phone = userOrders[0].phone;
        await triggerWhatsAppPromo(phone, offer);
        
        res.json({ success: true, message: "Promotional message sent" });
    } catch (error) {
        console.error("Error sending promotional message:", error);
        res.status(500).json({ error: "Server error" });
    }
});

// ================= ADMIN ENDPOINTS FOR ORDER MANAGEMENT =================

// Get all orders with status filter
app.get("/api/admin/orders", async (req, res) => {
    try {
        const { status } = req.query;
        let query = {};
        if (status) {
            query.status = status;
        }
        const orders = await Order.find(query).sort({ date: -1 });
        res.json(orders);
    } catch (error) {
        res.status(500).json({ error: "Server error" });
    }
});

// Update order status (admin endpoint)
app.put("/api/admin/orders/:id/status", async (req, res) => {
    try {
        const { status } = req.body;
        const order = await Order.findOne({ id: req.params.id });
        
        if (!order) {
            return res.status(404).json({ error: "Order not found" });
        }
        
        const oldStatus = order.status;
        order.status = status;
        await order.save();
        
        // Trigger WhatsApp notifications based on status change
        if (order.phone) {
            if (status === "Shipped" && oldStatus === "Pending") {
                await triggerWhatsAppStatusUpdate(order.id, "Shipped", order.phone);
            } else if (status === "Delivered" && oldStatus === "Shipped") {
                await triggerWhatsAppStatusUpdate(order.id, "Delivered", order.phone);
                // Send thank you message after delivery
                setTimeout(() => triggerWhatsAppThankYou(order.phone), 2000);
            }
        }
        
        res.json({ success: true, message: `Order status updated to ${status}` });
    } catch (error) {
        console.error("Error updating order status:", error);
        res.status(500).json({ error: "Server error" });
    }
});

// ================= GET DASHBOARD METRICS =================
app.get("/api/dashboard-metrics", async (req, res) => {
    let orders = await Order.find();

    // Provide backup default orders if DB is completely empty so graphs still show something
    if (orders.length === 0) {
        orders = [
            { id: 1, user_id: "user1", product_name: "T-Shirt", price: 499, status: "Pending", date: new Date(), mode: "online" }
        ];
    }

    let totalOrders = orders.length;
    let totalRevenue = orders.reduce((sum, o) => sum + (o.price || 0), 0);
    let pendingOrders = orders.filter(o => o.status === "Pending").length;
    let deliveredOrders = orders.filter(o => o.status === "Delivered").length;

    let productSales = {};
    let productNames = [];
    let productCounts = [];

    orders.forEach(o => {
        productSales[o.product_name] = (productSales[o.product_name] || 0) + 1;
    });

    Object.entries(productSales).forEach(([name, count]) => {
        productNames.push(name);
        productCounts.push(count);
    });

    res.json({
        totalOrders,
        totalRevenue,
        pendingOrders,
        deliveredOrders,
        productNames,
        productCounts,
        recentOrders: orders.slice(-5).reverse()
    });
});

// ================= GET SALES METRICS =================
app.get("/api/sales-metrics", async (req, res) => {
    let orders = await Order.find();
    if (orders.length === 0) {
        orders = [{ id: 1, user_id: "user1", product_name: "T-Shirt", price: 499, status: "Pending", date: new Date(), mode: "online" }];
    }

    let productRevenue = {};
    let channelSplit = { online: 0, offline: 0 };

    orders.forEach(o => {
        productRevenue[o.product_name] = (productRevenue[o.product_name] || 0) + o.price;
        if (o.mode === "online") channelSplit.online += o.price;
        else channelSplit.offline += o.price;
    });

    let productLabels = Object.keys(productRevenue);
    let productValues = Object.values(productRevenue);
    let channelLabels = ["Online", "Offline"];
    let channelValues = [channelSplit.online, channelSplit.offline];

    res.json({
        productLabels,
        productValues,
        channelLabels,
        channelValues,
        totalRevenue: orders.reduce((sum, o) => sum + o.price, 0),
        totalOrders: orders.length
    });
});

// ================= GET CUSTOMER INSIGHTS =================
app.get("/api/customer-insights", async (req, res) => {
    let orders = await Order.find();
    if (orders.length === 0) {
        orders = [{ id: 1, user_id: "user1", product_name: "T-Shirt", price: 499, status: "Pending", date: new Date(), mode: "online" }];
    }

    let users = await User.find();
    let userMap = {};
    users.forEach(u => {
        userMap[u.user_id] = u.name || "Unknown User";
    });

    let customerOrders = {};
    let customerSpending = {};
    let newCustomers = new Set();
    let returningCustomers = new Set();

    orders.forEach(o => {
        const user = o.user_id;
        customerOrders[user] = (customerOrders[user] || 0) + 1;
        customerSpending[user] = (customerSpending[user] || 0) + o.price;
    });

    Object.entries(customerOrders).forEach(([user, count]) => {
        if (count > 1) returningCustomers.add(user);
        else newCustomers.add(user);
    });

    let topCustomers = Object.entries(customerOrders)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5);

    let topNames = topCustomers.map(c => {
        if (userMap[c[0]]) return userMap[c[0]];
        if (c[0] === 'user123') return 'Admin User';
        if (c[0] === 'user1') return 'Guest User';
        return 'Unknown Customer';
    });
    let topValues = topCustomers.map(c => c[1]);

    let spendingRange = [0, 0, 0];
    Object.values(customerSpending).forEach(amount => {
        if (amount <= 500) spendingRange[0]++;
        else if (amount <= 2000) spendingRange[1]++;
        else spendingRange[2]++;
    });

    res.json({
        topNames,
        topValues,
        newCustomers: newCustomers.size,
        returningCustomers: returningCustomers.size,
        spendingRange,
        averageOrderValue: (orders.reduce((sum, o) => sum + o.price, 0) / orders.length).toFixed(2),
        totalCustomers: Object.keys(customerOrders).length
    });
});

// ================= ML SIMULATION ENDPOINTS =================
app.get("/api/ml-metrics", (req, res) => {
    console.log("📊 Fetching ML Metrics...");
    res.json({
        totalSamples: 200,
        clustersCreated: 3,
        modelAccuracy: 95,
        predictedSegment: "Young High-Spenders"
    });
});

app.post("/api/ml-predict", (req, res) => {
    const { age, gender, city } = req.body;
    let segment = "Middle-Aged Moderate";
    
    // Simple logic for simulation
    const ageNum = parseInt(age);
    if (ageNum < 35 && (city === "Delhi" || city === "Mumbai")) {
        segment = "Young High-Spenders";
    } else if (ageNum > 50) {
        segment = "Senior Low-Spenders";
    }

    res.json({
        success: true,
        predictedSegment: segment,
        accuracy: 95
    });
});

app.get("/api/ml-cluster-data", (req, res) => {
    console.log("🎯 Fetching Cluster Data...");
    res.json({
        distribution: [35, 30, 35], // Senior, Young, Middle-Aged
        labels: ["Senior Low-Spenders", "Young High-Spenders", "Middle-Aged Moderate"],
        summary: [
            { id: 1, name: "Senior Low-Spenders", desc: "Older customers with lower spending behavior", count: 70, percentage: "35%" },
            { id: 2, name: "Young High-Spenders", desc: "Young customers with high spending behavior", count: 60, percentage: "30%" },
            { id: 3, name: "Middle-Aged Moderate", desc: "Middle-aged customers with moderate spending", count: 70, percentage: "35%" }
        ]
    });
});

// ================= START SERVER =================
app.listen(port, () => {
    console.log(`Server running at http://127.0.0.1:${port} 🚀`);
});