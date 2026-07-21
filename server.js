require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const connectDB = require('./src/config/db');
const { startVideoReplacementCleanup } = require('./src/services/videoReplacementCleanupService');

// Connect to Database
connectDB();
startVideoReplacementCleanup();

const app = express();

// Render terminates HTTPS and forwards requests through one reverse-proxy hop.
// Trust only that nearest proxy so req.ip and express-rate-limit use the real client IP.
app.set('trust proxy', 1);

// Middlewares
app.use(cors({
    origin: true,
    methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'x-tenant-id'],
    credentials: true,
}));
app.use(express.json());
app.use(helmet({ crossOriginResourcePolicy: false })); // Allow loading images from different origins
app.use(morgan('dev'));

// Serve static files from the uploads directory
const path = require('path');
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Tenant Identification Middleware (Example placeholder)
const { identifyTenant } = require('./src/middlewares/tenantMiddleware');
app.use(identifyTenant);

// Routes
app.use('/api/v1/tenant', require('./src/routes/tenantRoutes'));
app.use('/api/v1/auth', require('./src/routes/authRoutes'));
app.use('/api/v1/workouts', require('./src/routes/workoutRoutes'));
app.use('/api/v1/videos', require('./src/routes/videoRoutes'));
app.use('/api/v1/diet', require('./src/routes/dietRoutes'));
app.use('/api/v1/attendance', require('./src/routes/attendanceRoutes'));
app.use('/api/v1/products', require('./src/routes/productRoutes'));
app.use('/api/v1/payments', require('./src/routes/paymentRoutes'));
app.use('/api/v1/admin', require('./src/routes/adminUserRoutes'));
app.use('/api/v1/trainer', require('./src/routes/trainerRoutes'));
app.use('/api/v1/superadmin', require('./src/routes/superadmin/index'));
app.use('/api/v1/upload', require('./src/routes/uploadRoutes'));

app.get('/', (req, res) => {
    res.status(200).send('Gym Backend API is running');
});

app.get('/health', (req, res) => {
    res.status(200).json({ status: 'active', timestamp: new Date() });
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`Server running in ${process.env.NODE_ENV} mode on port ${PORT}`);
});
