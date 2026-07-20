const mongoose = require('mongoose');
const User = require('./src/models/User');
const SuperAdmin = require('./src/models/SuperAdmin');
const Plan = require('./src/models/Plan');
require('dotenv').config();

// Connect to MongoDB
const connectDB = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/gym_saas');
        console.log('MongoDB Connected for Seeding...');
    } catch (err) {
        console.error('Failed to connect to MongoDB', err);
        process.exit(1);
    }
};

const seedUsers = async () => {
    try {
        // 1. Seed a Super Admin (Manages the entire SaaS platform)
        await SuperAdmin.create({
            name: 'Super Admin',
            email: 'super@admin.com',
            password: 'password123'
        });
        console.log('✅ Super Admin Created (via new dedicated model).');
    } catch (e) {
        if (e.code === 11000) console.log('⚠️ Super Admin already exists.');
        else console.error(e);
    }
    
    try {
        // Seed default Plans
        await Plan.insertMany([
            { name: 'Basic', priceMonthly: 2999, priceYearly: 29990, features: ['Core features', 'Up to 500 members'], trialDays: 14 },
            { name: 'Premium', priceMonthly: 4999, priceYearly: 49990, features: ['Advanced features', 'Unlimited members', 'Dedicated support'], trialDays: 14 }
        ]);
        console.log('✅ Default Subscription Plans Created.');
    } catch (e) {
        if (e.code === 11000) console.log('⚠️ Plans already exist.');
        else console.error(e);
    }
    
    try {
        // 2. Seed a Gym Admin (Owner of a specific gym)
        // Normal Users, Trainers, and Gym Admins REQUIRE a tenantId (Gym ID)
        await User.create({
            name: 'Gym Admin',
            email: 'admin@gym.com',
            passwordHash: 'password123',
            mobileNumber: '0987654321',
            role: 'GymAdmin',
            tenantId: 'gym_001_demo'
        });
        console.log('✅ Gym Admin Created.');
    } catch (e) {
        if (e.code === 11000) console.log('⚠️ Gym Admin already exists.');
        else console.error(e);
    }

    try {
        // 3. Seed a Trainer
        await User.create({
            name: 'Gym Trainer',
            email: 'trainer@gym.com',
            passwordHash: 'password123',
            mobileNumber: '1112223333',
            role: 'Trainer',
            tenantId: 'gym_001_demo'
        });
        console.log('✅ Trainer Created.');
    } catch (e) {
        if (e.code === 11000) console.log('⚠️ Trainer already exists.');
        else console.error(e);
    }

    try {
        // 4. Seed a regular Gym Member (User)
        await User.create({
            name: 'Gym Member',
            email: 'user@gym.com',
            passwordHash: 'password123',
            mobileNumber: '9998887777',
            role: 'User',
            tenantId: 'gym_001_demo'
        });
        console.log('✅ Gym Member (User) Created.');
    } catch (e) {
        if (e.code === 11000) console.log('⚠️ Gym Member already exists.');
        else console.error(e);
    }

    console.log('\n=========================================');
    console.log('       SEEDING COMPLETE - CREDENTIALS       ');
    console.log('=========================================');
    console.log('\n[ 1. SUPER ADMIN LOGIN ]');
    console.log('Role: Manages all gyms on the platform');
    console.log('Endpoint: POST /api/v1/superadmin/login');
    console.log('Headers: None needed');
    console.log('Body: { "email": "super@admin.com", "password": "password123" }');
    
    console.log('\n[ 2. GYM ADMIN LOGIN ]');
    console.log('Role: Owner of Gym 001');
    console.log('Endpoint: POST /api/v1/auth/login');
    console.log('Headers: "x-tenant-id" : "gym_001_demo"');
    console.log('Body: { "email": "admin@gym.com", "password": "password123" }');

    console.log('\n[ 3. TRAINER LOGIN ]');
    console.log('Role: Trainer at Gym 001');
    console.log('Endpoint: POST /api/v1/auth/login');
    console.log('Headers: "x-tenant-id" : "gym_001_demo"');
    console.log('Body: { "email": "trainer@gym.com", "password": "password123" }');

    console.log('\n[ 4. REGULAR USER LOGIN ]');
    console.log('Role: Member at Gym 001');
    console.log('Endpoint: POST /api/v1/auth/login');
    console.log('Headers: "x-tenant-id" : "gym_001_demo"');
    console.log('Body: { "email": "user@gym.com", "password": "password123" }');
    console.log('=========================================\n');

    process.exit();
};

const runSeeder = async () => {
    await connectDB();
    await seedUsers();
};

runSeeder();
