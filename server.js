require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const connectDB = require('./src/config/db');

// Connect to Database
connectDB();

const app = express();

// Middlewares
app.use(express.json());
app.use(cors());
app.use(helmet());
app.use(morgan('dev'));

// Tenant Identification Middleware (Example placeholder)
const { identifyTenant } = require('./src/middlewares/tenantMiddleware');
app.use(identifyTenant);

// Routes
app.use('/api/v1/tenant', require('./src/routes/tenantRoutes'));
app.use('/api/v1/auth', require('./src/routes/authRoutes'));
app.use('/api/v1/workouts', require('./src/routes/workoutRoutes'));
app.use('/api/v1/diet', require('./src/routes/dietRoutes'));
app.use('/api/v1/attendance', require('./src/routes/attendanceRoutes'));
app.use('/api/v1/products', require('./src/routes/productRoutes'));
app.use('/api/v1/payments', require('./src/routes/paymentRoutes'));
// app.use('/api/v1/users', require('./src/routes/userRoutes'));
app.use('/api/v1/superadmin', require('./src/routes/superadmin/index'));

app.get('/health', (req, res) => {
    res.status(200).json({ status: 'active', timestamp: new Date() });
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`Server running in ${process.env.NODE_ENV} mode on port ${PORT}`);
});
