const Razorpay = require('razorpay');
const Order = require('../models/Order');
const Tenant = require('../models/Tenant');
const Product = require('../models/Product');
const crypto = require('crypto');

const razorpay = new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID || 'dummy_key',
    key_secret: process.env.RAZORPAY_KEY_SECRET || 'dummy_secret'
});

// @desc    Create Razorpay Order
// @route   POST /api/v1/payments/create-order
// @access  Private
exports.createOrder = async (req, res) => {
    try {
        let { amount, products, orderType } = req.body;

        if (orderType === 'Subscription') {
            if (req.user.role !== 'GymAdmin') {
                return res.status(403).json({ success: false, error: 'Only a gym admin can purchase a SaaS subscription' });
            }
            amount = 999;
            products = [];
        } else {
            if (!Array.isArray(products) || products.length === 0) {
                return res.status(400).json({ success: false, error: 'Cart is empty' });
            }

            const productIds = products.map((item) => item.product);
            const dbProducts = await Product.find({
                _id: { $in: productIds },
                tenantId: req.user.tenantId
            });
            const productMap = new Map(dbProducts.map((product) => [product._id.toString(), product]));

            let calculatedAmount = 0;
            const verifiedProducts = [];
            for (const item of products) {
                const product = productMap.get(item.product?.toString());
                const quantity = Number(item.quantity);
                if (!product || !Number.isInteger(quantity) || quantity < 1) {
                    return res.status(400).json({ success: false, error: 'Invalid product in cart' });
                }
                if (product.stock < quantity) {
                    return res.status(400).json({ success: false, error: `${product.name} has insufficient stock` });
                }
                calculatedAmount += product.price * quantity;
                verifiedProducts.push({
                    product: product._id,
                    quantity,
                    priceAtPurchase: product.price
                });
            }
            amount = Number(calculatedAmount.toFixed(2));
            products = verifiedProducts;
        }
        if (!Number.isFinite(Number(amount)) || Number(amount) <= 0) {
            return res.status(400).json({ success: false, error: 'Invalid payment amount' });
        }
        amount = Number(amount);

        const options = {
            amount: amount * 100, // Amount in paise
            currency: 'INR',
            receipt: `receipt_order_${Date.now()}`
        };

        const razorpayOrder = await razorpay.orders.create(options);

        // Save order in our DB with Pending status
        const dbOrder = await Order.create({
            tenantId: req.user.tenantId,
            userId: req.user.id,
            orderType: orderType || 'Product',
            products: products || [],
            totalAmount: amount,
            paymentId: razorpayOrder.id,
            paymentStatus: 'Pending'
        });

        res.status(200).json({
            success: true,
            razorpayOrder,
            dbOrderId: dbOrder._id,
            keyId: process.env.RAZORPAY_KEY_ID
        });
    } catch (error) {
        res.status(400).json({ success: false, error: error.message });
    }
};

// @desc    Verify Razorpay Payment
// @route   POST /api/v1/payments/verify
// @access  Private
exports.verifyPayment = async (req, res) => {
    try {
        const { razorpay_order_id, razorpay_payment_id, razorpay_signature, dbOrderId } = req.body;
        
        if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature || !dbOrderId) {
            return res.status(400).json({ success: false, error: 'Incomplete payment verification data' });
        }

        const order = await Order.findOne({
            _id: dbOrderId,
            userId: req.user.id,
            tenantId: req.user.tenantId,
            paymentStatus: 'Pending'
        });
        if (!order || order.paymentId !== razorpay_order_id) {
            return res.status(400).json({ success: false, error: 'Invalid or already processed order' });
        }

        const expectedSignature = crypto
            .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
            .update(`${razorpay_order_id}|${razorpay_payment_id}`)
            .digest('hex');
        const supplied = Buffer.from(razorpay_signature, 'utf8');
        const expected = Buffer.from(expectedSignature, 'utf8');
        if (supplied.length !== expected.length || !crypto.timingSafeEqual(supplied, expected)) {
            return res.status(400).json({ success: false, error: 'Payment signature verification failed' });
        }

        order.paymentStatus = 'Completed';
        order.paymentId = razorpay_payment_id;
        order.completedAt = new Date();
        await order.save();

        // If it was a subscription payment, update the Tenant status
        if (order && order.orderType === 'Subscription') {
            const tenant = await Tenant.findOne({ subdomain: order.tenantId });
            if (tenant) {
                const now = new Date();
                const currentExpiry = tenant.subscriptionExpiry && tenant.subscriptionExpiry > now
                    ? tenant.subscriptionExpiry
                    : now;
                const renewedUntil = new Date(currentExpiry);
                renewedUntil.setDate(renewedUntil.getDate() + 30);
                tenant.subscriptionStatus = 'active';
                tenant.subscriptionExpiry = renewedUntil;
                await tenant.save();
            }
        } else if (order && order.orderType === 'Product') {
            for (const item of order.products) {
                const updated = await Product.findOneAndUpdate(
                    {
                        _id: item.product,
                        tenantId: order.tenantId,
                        stock: { $gte: item.quantity }
                    },
                    { $inc: { stock: -item.quantity } }
                );
                if (!updated) {
                    return res.status(409).json({ success: false, error: 'A product went out of stock during payment' });
                }
            }
        }

        res.status(200).json({ success: true, data: order });
    } catch (error) {
        res.status(400).json({ success: false, error: error.message });
    }
};
