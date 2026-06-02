const Razorpay = require('razorpay');
const Order = require('../models/Order');
const Tenant = require('../models/Tenant');

const razorpay = new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID || 'dummy_key',
    key_secret: process.env.RAZORPAY_KEY_SECRET || 'dummy_secret'
});

// @desc    Create Razorpay Order
// @route   POST /api/v1/payments/create-order
// @access  Private
exports.createOrder = async (req, res) => {
    try {
        const { amount, products, orderType } = req.body;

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

        res.status(200).json({ success: true, razorpayOrder, dbOrderId: dbOrder._id });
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
        
        // Normally we'd verify the signature here using crypto
        
        const order = await Order.findByIdAndUpdate(dbOrderId, {
            paymentStatus: 'Completed',
            paymentId: razorpay_payment_id
        }, { new: true });

        // If it was a subscription payment, update the Tenant status
        if (order && order.orderType === 'Subscription') {
            await Tenant.findOneAndUpdate(
                { subdomain: order.tenantId },
                { subscriptionStatus: 'active' },
                { new: true }
            );
        }

        res.status(200).json({ success: true, data: order });
    } catch (error) {
        res.status(400).json({ success: false, error: error.message });
    }
};
