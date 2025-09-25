const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
const Razorpay = require('razorpay');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// MongoDB Connection
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/quickmart', {
    useNewUrlParser: true,
    useUnifiedTopology: true,
});

const db = mongoose.connection;
db.on('error', console.error.bind(console, 'connection error:'));
db.once('open', () => {
    console.log('Connected to MongoDB');
});

// Razorpay Instance
const razorpay = new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID || 'rzp_test_1DP5mmOlF5G5ag',
    key_secret: process.env.RAZORPAY_KEY_SECRET || 'rzp_test_key_secret'
});

// Database Schemas
const CategorySchema = new mongoose.Schema({
    name: { type: String, required: true },
    icon: { type: String, required: true },
    slug: { type: String, required: true, unique: true },
    isActive: { type: Boolean, default: true },
    createdAt: { type: Date, default: Date.now }
});

const ProductSchema = new mongoose.Schema({
    name: { type: String, required: true },
    description: { type: String, required: true },
    price: { type: Number, required: true },
    originalPrice: { type: Number },
    category: { type: String, required: true },
    image: { type: String, required: true },
    inStock: { type: Boolean, default: true },
    quantity: { type: Number, default: 0 },
    unit: { type: String, default: 'piece' },
    discount: { type: Number, default: 0 },
    ratings: { type: Number, default: 4.5 },
    deliveryTime: { type: String, default: '10 mins' },
    isPopular: { type: Boolean, default: false },
    createdAt: { type: Date, default: Date.now }
});

const CustomerSchema = new mongoose.Schema({
    name: { type: String, required: true },
    email: { type: String, required: true },
    phone: { type: String, required: true },
    addresses: [{
        street: String,
        city: String,
        state: String,
        pincode: String,
        isDefault: { type: Boolean, default: false }
    }],
    orders: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Order' }],
    createdAt: { type: Date, default: Date.now }
});

const OrderSchema = new mongoose.Schema({
    orderId: { type: String, required: true, unique: true },
    customer: {
        name: { type: String, required: true },
        email: { type: String, required: true },
        phone: { type: String, required: true },
        address: { type: String, required: true }
    },
    items: [{
        productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
        name: { type: String, required: true },
        price: { type: Number, required: true },
        quantity: { type: Number, required: true },
        image: { type: String, required: true }
    }],
    subtotal: { type: Number, required: true },
    deliveryFee: { type: Number, default: 0 },
    total: { type: Number, required: true },
    paymentMethod: { type: String, required: true },
    paymentStatus: { 
        type: String, 
        enum: ['pending', 'completed', 'failed', 'refunded'],
        default: 'pending'
    },
    orderStatus: {
        type: String,
        enum: ['placed', 'confirmed', 'preparing', 'out_for_delivery', 'delivered', 'cancelled'],
        default: 'placed'
    },
    razorpayPaymentId: String,
    razorpayOrderId: String,
    razorpaySignature: String,
    estimatedDelivery: { type: Date },
    actualDelivery: { type: Date },
    createdAt: { type: Date, default: Date.now }
});

// Models
const Category = mongoose.model('Category', CategorySchema);
const Product = mongoose.model('Product', ProductSchema);
const Customer = mongoose.model('Customer', CustomerSchema);
const Order = mongoose.model('Order', OrderSchema);

// Utility Functions
const generateOrderId = () => {
    return 'QM' + Date.now() + Math.random().toString(36).substr(2, 5).toUpperCase();
};

// API Routes

// Get all categories
app.get('/api/categories', async (req, res) => {
    try {
        const categories = await Category.find({ isActive: true }).sort({ createdAt: -1 });
        res.json(categories);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get all products or filter by category
app.get('/api/products', async (req, res) => {
    try {
        const { category, search, popular } = req.query;
        let query = { inStock: true };
        
        if (category && category !== 'all') {
            query.category = category;
        }
        
        if (search) {
            query.$or = [
                { name: { $regex: search, $options: 'i' } },
                { description: { $regex: search, $options: 'i' } }
            ];
        }
        
        if (popular === 'true') {
            query.isPopular = true;
        }
        
        const products = await Product.find(query).sort({ createdAt: -1 });
        res.json(products);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get single product
app.get('/api/products/:id', async (req, res) => {
    try {
        const product = await Product.findById(req.params.id);
        if (!product) {
            return res.status(404).json({ error: 'Product not found' });
        }
        res.json(product);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Create Razorpay order
app.post('/api/create-order', async (req, res) => {
    try {
        const { amount, currency = 'INR' } = req.body;
        
        const options = {
            amount: amount * 100, // Razorpay expects amount in paisa
            currency: currency,
            receipt: generateOrderId()
        };
        
        const order = await razorpay.orders.create(options);
        res.json(order);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Verify payment and create order
app.post('/api/verify-payment', async (req, res) => {
    try {
        const {
            razorpay_order_id,
            razorpay_payment_id,
            razorpay_signature,
            orderData
        } = req.body;
        
        // Verify signature (in production, implement proper verification)
        const crypto = require('crypto');
        const expectedSignature = crypto
            .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET || 'rzp_test_key_secret')
            .update(razorpay_order_id + '|' + razorpay_payment_id)
            .digest('hex');
        
        if (expectedSignature !== razorpay_signature) {
            return res.status(400).json({ error: 'Invalid payment signature' });
        }
        
        // Create order in database
        const orderId = generateOrderId();
        const estimatedDelivery = new Date();
        estimatedDelivery.setMinutes(estimatedDelivery.getMinutes() + 10);
        
        const order = new Order({
            orderId,
            customer: orderData.customer,
            items: orderData.items,
            subtotal: orderData.subtotal,
            deliveryFee: orderData.deliveryFee,
            total: orderData.total,
            paymentMethod: 'razorpay',
            paymentStatus: 'completed',
            razorpayPaymentId: razorpay_payment_id,
            razorpayOrderId: razorpay_order_id,
            razorpaySignature: razorpay_signature,
            estimatedDelivery
        });
        
        await order.save();
        
        res.json({
            success: true,
            orderId: orderId,
            message: 'Payment verified and order created successfully'
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get order details
app.get('/api/orders/:orderId', async (req, res) => {
    try {
        const order = await Order.findOne({ orderId: req.params.orderId }).populate('items.productId');
        if (!order) {
            return res.status(404).json({ error: 'Order not found' });
        }
        res.json(order);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Search suggestions
app.get('/api/search-suggestions', async (req, res) => {
    try {
        const { q } = req.query;
        if (!q || q.length < 2) {
            return res.json([]);
        }
        
        const suggestions = await Product.find({
            $or: [
                { name: { $regex: q, $options: 'i' } },
                { category: { $regex: q, $options: 'i' } }
            ],
            inStock: true
        })
        .limit(5)
        .select('name category')
        .lean();
        
        const uniqueSuggestions = [...new Set(suggestions.map(s => s.name))];
        res.json(uniqueSuggestions);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Initialize sample data
async function initializeSampleData() {
    try {
        // Check if data already exists
        const categoryCount = await Category.countDocuments();
        const productCount = await Product.countDocuments();
        
        if (categoryCount === 0) {
            // Insert sample categories
            const sampleCategories = [
                { name: 'Fruits & Vegetables', icon: '🥬', slug: 'fruits-vegetables' },
                { name: 'Dairy & Bakery', icon: '🥛', slug: 'dairy-bakery' },
                { name: 'Snacks & Beverages', icon: '🍿', slug: 'snacks-beverages' },
                { name: 'Personal Care', icon: '🧴', slug: 'personal-care' },
                { name: 'Home & Kitchen', icon: '🏠', slug: 'home-kitchen' },
                { name: 'Baby Care', icon: '👶', slug: 'baby-care' }
            ];
            
            await Category.insertMany(sampleCategories);
            console.log('Sample categories inserted');
        }
        
        if (productCount === 0) {
            // Insert sample products
            const sampleProducts = [
                {
                    name: 'Fresh Bananas',
                    description: 'Fresh yellow bananas, rich in potassium',
                    price: 40,
                    originalPrice: 50,
                    category: 'fruits',
                    image: '🍌',
                    unit: 'dozen',
                    discount: 20,
                    isPopular: true
                },
                {
                    name: 'Red Apples',
                    description: 'Crispy red apples, perfect for snacking',
                    price: 120,
                    originalPrice: 140,
                    category: 'fruits',
                    image: '🍎',
                    unit: 'kg',
                    discount: 14,
                    isPopular: true
                },
                {
                    name: 'Fresh Milk',
                    description: 'Full cream fresh milk, 500ml',
                    price: 30,
                    category: 'dairy',
                    image: '🥛',
                    unit: 'pack'
                },
                {
                    name: 'White Bread',
                    description: 'Soft white bread, perfect for breakfast',
                    price: 35,
                    category: 'dairy',
                    image: '🍞',
                    unit: 'pack'
                },
                {
                    name: 'Potato Chips',
                    description: 'Crispy salted potato chips, 50g',
                    price: 20,
                    category: 'snacks',
                    image: '🍟',
                    unit: 'pack',
                    isPopular: true
                },
                {
                    name: 'Fresh Carrots',
                    description: 'Orange carrots, rich in vitamin A',
                    price: 60,
                    category: 'vegetables',
                    image: '🥕',
                    unit: 'kg'
                },
                {
                    name: 'Tomatoes',
                    description: 'Fresh red tomatoes for cooking',
                    price: 80,
                    category: 'vegetables',
                    image: '🍅',
                    unit: 'kg'
                },
                {
                    name: 'Greek Yogurt',
                    description: 'Creamy Greek yogurt, 200g',
                    price: 60,
                    category: 'dairy',
                    image: '🥄',
                    unit: 'cup'
                }
            ];
            
            await Product.insertMany(sampleProducts);
            console.log('Sample products inserted');
        }
    } catch (error) {
        console.error('Error initializing sample data:', error);
    }
}

// Start server
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
    initializeSampleData();
});

module.exports = app;