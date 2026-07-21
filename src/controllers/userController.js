const User = require('../models/User');

// --- MEMBERS ---

// @desc    Add a new member to the gym
// @route   POST /api/v1/admin/members
// @access  Private (GymAdmin)
exports.addMember = async (req, res) => {
    try {
        const { name, email, mobileNumber, password, fitnessGoal, dietPreference, gender, membershipPlan, assignedTrainer } = req.body;

        if (!name || !email || !mobileNumber || !password || password.length < 6) {
            return res.status(400).json({ success: false, error: 'Please provide name, email, mobile number, and a password of at least 6 characters' });
        }

        let user = await User.findOne({ mobileNumber });
        if (user && user.isActive === false) {
            await User.deleteOne({ _id: user._id });
            user = null;
        }
        if (user) {
            return res.status(400).json({
                success: false,
                error: `Mobile number already registered as ${user.role}. Please use a different number.`
            });
        }

        user = await User.create({
            name,
            email: email.trim().toLowerCase(),
            mobileNumber,
            role: 'User',
            tenantId: req.user.tenantId,
            fitnessGoal: fitnessGoal || 'None',
            dietPreference: dietPreference || 'None',
            gender: gender || 'Prefer not to say',
            membershipPlan: membershipPlan || 'None',
            assignedTrainer: assignedTrainer || undefined,
            passwordHash: password,
            subscriptionStatus: 'active'
        });

        res.status(201).json({ success: true, data: user });
    } catch (error) {
        res.status(400).json({ success: false, error: error.message });
    }
};

// @desc    Get all members
// @route   GET /api/v1/admin/members
// @access  Private (GymAdmin)
exports.getMembers = async (req, res) => {
    try {
        const members = await User.find({ tenantId: req.user.tenantId, role: 'User', isActive: true });
        res.status(200).json({ success: true, count: members.length, data: members });
    } catch (error) {
        res.status(400).json({ success: false, error: error.message });
    }
};

// @desc    Update member
// @route   PUT /api/v1/admin/members/:id
// @access  Private (GymAdmin)
exports.updateMember = async (req, res) => {
    try {
        const updates = { ...req.body };
        if (typeof updates.email === 'string') updates.email = updates.email.trim().toLowerCase();
        delete updates.tenantId;
        delete updates.role;
        delete updates.mobileNumber;
        const user = await User.findOneAndUpdate(
            { _id: req.params.id, tenantId: req.user.tenantId, role: 'User' },
            updates,
            { new: true, runValidators: true }
        );
        if (!user) {
            return res.status(404).json({ success: false, error: 'Member not found' });
        }
        res.status(200).json({ success: true, data: user });
    } catch (error) {
        res.status(400).json({ success: false, error: error.message });
    }
};

// @desc    Permanently delete member
// @route   DELETE /api/v1/admin/members/:id
// @access  Private (GymAdmin)
exports.deleteMember = async (req, res) => {
    try {
        const user = await User.findOneAndDelete({
            _id: req.params.id,
            tenantId: req.user.tenantId,
            role: 'User'
        });
        if (!user) {
            return res.status(404).json({ success: false, error: 'Member not found' });
        }
        res.status(200).json({ success: true, data: {} });
    } catch (error) {
        res.status(400).json({ success: false, error: error.message });
    }
};

// --- TRAINERS ---

// @desc    Add a new trainer to the gym
// @route   POST /api/v1/admin/trainers
// @access  Private (GymAdmin)
exports.addTrainer = async (req, res) => {
    try {
        const { name, email, mobileNumber, password, gender, experience, specialization } = req.body;

        if (!name || !email || !mobileNumber || !password || password.length < 6) {
            return res.status(400).json({ success: false, error: 'Please provide name, email, mobile number, and a password of at least 6 characters' });
        }

        let user = await User.findOne({ mobileNumber });
        if (user && user.isActive === false) {
            await User.deleteOne({ _id: user._id });
            user = null;
        }
        if (user) {
            return res.status(400).json({
                success: false,
                error: `Mobile number already registered as ${user.role}. Please use a different number.`
            });
        }

        user = await User.create({
            name,
            email: email.trim().toLowerCase(),
            mobileNumber,
            role: 'Trainer',
            tenantId: req.user.tenantId,
            gender: gender || 'Prefer not to say',
            experience: experience || '',
            specialization: specialization || '',
            passwordHash: password
        });

        res.status(201).json({ success: true, data: user });
    } catch (error) {
        res.status(400).json({ success: false, error: error.message });
    }
};

// @desc    Get all trainers
// @route   GET /api/v1/admin/trainers
// @access  Private (GymAdmin)
exports.getTrainers = async (req, res) => {
    try {
        const trainers = await User.find({ tenantId: req.user.tenantId, role: 'Trainer', isActive: true });
        res.status(200).json({ success: true, count: trainers.length, data: trainers });
    } catch (error) {
        res.status(400).json({ success: false, error: error.message });
    }
};

// @desc    Update trainer
// @route   PUT /api/v1/admin/trainers/:id
// @access  Private (GymAdmin)
exports.updateTrainer = async (req, res) => {
    try {
        const updates = { ...req.body };
        if (typeof updates.email === 'string') updates.email = updates.email.trim().toLowerCase();
        delete updates.tenantId;
        delete updates.role;
        delete updates.mobileNumber;
        const user = await User.findOneAndUpdate(
            { _id: req.params.id, tenantId: req.user.tenantId, role: 'Trainer' },
            updates,
            { new: true, runValidators: true }
        );
        if (!user) {
            return res.status(404).json({ success: false, error: 'Trainer not found' });
        }
        res.status(200).json({ success: true, data: user });
    } catch (error) {
        res.status(400).json({ success: false, error: error.message });
    }
};

// @desc    Permanently delete trainer
// @route   DELETE /api/v1/admin/trainers/:id
// @access  Private (GymAdmin)
exports.deleteTrainer = async (req, res) => {
    try {
        const user = await User.findOneAndDelete({
            _id: req.params.id,
            tenantId: req.user.tenantId,
            role: 'Trainer'
        });
        if (!user) {
            return res.status(404).json({ success: false, error: 'Trainer not found' });
        }
        await User.updateMany(
            { tenantId: req.user.tenantId, assignedTrainer: user._id },
            { $unset: { assignedTrainer: 1 } }
        );
        res.status(200).json({ success: true, data: {} });
    } catch (error) {
        res.status(400).json({ success: false, error: error.message });
    }
};

// @desc    Reset a member/trainer initial password and require a new PIN
// @route   PATCH /api/v1/admin/users/:id/password
// @access  Private (GymAdmin)
exports.resetUserPassword = async (req, res) => {
    try {
        const { password } = req.body;
        if (!password || password.length < 6) {
            return res.status(400).json({ success: false, error: 'Password must be at least 6 characters' });
        }

        const user = await User.findOne({
            _id: req.params.id,
            tenantId: req.user.tenantId,
            role: { $in: ['User', 'Trainer'] },
            isActive: true
        }).select('+passwordHash +pinHash');

        if (!user) {
            return res.status(404).json({ success: false, error: 'Member or trainer not found' });
        }

        user.passwordHash = password;
        user.pinHash = undefined;
        user.isPinSet = false;
        user.failedPinAttempts = 0;
        user.lockUntil = undefined;
        await user.save();

        res.status(200).json({ success: true, message: 'Password reset. User must create a new PIN on next login.' });
    } catch (error) {
        res.status(400).json({ success: false, error: error.message });
    }
};

// --- ACCESS CONTROL ---

// @desc    Get dashboard stats
// @route   GET /api/v1/admin/stats
// @access  Private (GymAdmin)
exports.getDashboardStats = async (req, res) => {
    try {
        const tenantId = req.user.tenantId;

        const totalUsers = await User.countDocuments({ tenantId, role: 'User', isActive: true });
        const totalTrainers = await User.countDocuments({ tenantId, role: 'Trainer', isActive: true });
        const activeMemberships = await User.countDocuments({ tenantId, role: 'User', subscriptionStatus: 'active', isActive: true });
        
        // Mock revenue for now since we don't have a payments aggregation setup
        const monthlyRevenue = 0.00;

        res.status(200).json({
            success: true,
            data: {
                totalUsers,
                totalTrainers,
                activeMemberships,
                monthlyRevenue
            }
        });
    } catch (error) {
        res.status(400).json({ success: false, error: error.message });
    }
};

// @desc    Toggle user/trainer access
// @route   PATCH /api/v1/admin/users/:id/access
// @access  Private (GymAdmin)
exports.toggleAccess = async (req, res) => {
    try {
        const { hasAccess } = req.body;
        
        if (hasAccess === undefined) {
            return res.status(400).json({ success: false, error: 'Please provide hasAccess boolean value' });
        }

        const user = await User.findOneAndUpdate(
            { _id: req.params.id, tenantId: req.user.tenantId },
            { hasAccess },
            { new: true }
        );

        if (!user) {
            return res.status(404).json({ success: false, error: 'User/Trainer not found' });
        }

        res.status(200).json({ success: true, data: user });
    } catch (error) {
        res.status(400).json({ success: false, error: error.message });
    }
};
