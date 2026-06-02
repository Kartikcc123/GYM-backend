const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
    tenantId: {
        type: String,
        required: true
    },
    name: {
        type: String,
        required: true
    },
    description: {
        type: String
    },
    category: {
        type: String,
        enum: ['Protein', 'Creatine', 'Mass Gainer', 'Pre-Workout', 'Accessories', 'Merchandise']
    },
    price: {
        type: Number,
        required: true
    },
    stock: {
        type: Number,
        default: 0
    },
    imageUrl: {
        type: String
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model('Product', productSchema);

