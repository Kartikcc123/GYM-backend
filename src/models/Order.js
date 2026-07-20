const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema({
    tenantId: {
        type: String,
        required: true
    },
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    orderType: {
        type: String,
        enum: ['Product', 'Subscription'],
        default: 'Product'
    },
    products: [{
        product: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Product'
        },
        quantity: {
            type: Number
        },
        priceAtPurchase: {
            type: Number
        }
    }],
    totalAmount: {
        type: Number,
        required: true
    },
    paymentId: {
        type: String // Razorpay Payment ID
    },
    paymentStatus: {
        type: String,
        enum: ['Pending', 'Completed', 'Failed'],
        default: 'Pending'
    },
    completedAt: {
        type: Date
    },
    orderStatus: {
        type: String,
        enum: ['Processing', 'Shipped', 'Delivered', 'Cancelled'],
        default: 'Processing'
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model('Order', orderSchema);

