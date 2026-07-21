const Workout = require('../models/Workout');
const User = require('../models/User');

// @desc    Create new workout/video
// @route   POST /api/v1/workouts
// @access  Private (Trainer/Admin)
exports.createWorkout = async (req, res) => {
    try {
        if (req.body.contentType !== 'Exercise') {
            return res.status(410).json({
                success: false,
                error: 'URL-based videos are no longer supported. Use /api/v1/videos.'
            });
        }
        const { title, description, category, assignedUsers } = req.body;

        let parsedSteps = req.body.steps || [];
        if (typeof parsedSteps === 'string') parsedSteps = JSON.parse(parsedSteps);
        if (!title || !description?.trim() || !Array.isArray(parsedSteps) || parsedSteps.length === 0) {
            return res.status(400).json({ success: false, error: 'Please provide title, instructions, and at least one exercise image' });
        }
        parsedSteps = Array.isArray(parsedSteps) ? parsedSteps.map((step, index) => ({
            imageUrl: step.imageUrl,
            caption: step.caption || '',
            order: Number.isInteger(Number(step.order)) ? Number(step.order) : index
        })).filter((step) => step.imageUrl).sort((a, b) => a.order - b.order) : [];
        if (parsedSteps.length === 0) {
            return res.status(400).json({ success: false, error: 'At least one valid exercise image is required' });
        }

        let parsedAssignedUsers = [];
        if (Array.isArray(assignedUsers)) {
            parsedAssignedUsers = assignedUsers;
        } else if (typeof assignedUsers === 'string' && assignedUsers.trim()) {
            parsedAssignedUsers = JSON.parse(assignedUsers);
        }

        if (parsedAssignedUsers.length > 0) {
            const validUsers = await User.countDocuments({
                _id: { $in: parsedAssignedUsers },
                tenantId: req.user.tenantId,
                role: 'User',
                assignedTrainer: req.user.id,
                isActive: true
            });
            if (validUsers !== parsedAssignedUsers.length) {
                return res.status(400).json({ success: false, error: 'One or more selected members are not assigned to you' });
            }
        }

        const workout = await Workout.create({
            tenantId: req.user.tenantId,
            trainerId: req.user.id,
            title,
            description,
            category,
            assignedUsers: parsedAssignedUsers,
            steps: parsedSteps
        });

        res.status(201).json({ success: true, data: workout });
    } catch (error) {
        res.status(400).json({ success: false, error: error.message });
    }
};

// @desc    Delete a trainer's workout video
// @route   DELETE /api/v1/workouts/:id
// @access  Private (Trainer/Admin)
exports.deleteWorkout = async (req, res) => {
    try {
        const query = { _id: req.params.id, tenantId: req.user.tenantId };
        if (req.user.role === 'Trainer') query.trainerId = req.user.id;

        const workout = await Workout.findOneAndDelete(query);
        if (!workout) {
            return res.status(404).json({ success: false, error: 'Video not found or you cannot delete it' });
        }
        res.status(200).json({ success: true, data: {} });
    } catch (error) {
        res.status(400).json({ success: false, error: error.message });
    }
};

// @desc    Get all workouts for user/trainer
// @route   GET /api/v1/workouts
// @access  Private
exports.getWorkouts = async (req, res) => {
    try {
        if (req.query.type && req.query.type !== 'Exercise') {
            return res.status(410).json({
                success: false,
                error: 'This content type is no longer available on the workouts endpoint.'
            });
        }
        const filters = [{ tenantId: req.user.tenantId }];
        
        // If user is a normal User, show global workouts (no users assigned) or specifically assigned
        if (req.user.role === 'User') {
            filters.push({ $or: [
                { assignedUsers: { $size: 0 } },
                { assignedUsers: req.user.id }
            ] });
        }

        const query = filters.length === 1 ? filters[0] : { $and: filters };

        const workouts = await Workout.find(query);
        res.status(200).json({ success: true, count: workouts.length, data: workouts });
    } catch (error) {
        res.status(400).json({ success: false, error: error.message });
    }
};
