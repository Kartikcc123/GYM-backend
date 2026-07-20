const Workout = require('../models/Workout');

// @desc    Create new workout/video
// @route   POST /api/v1/workouts
// @access  Private (Trainer/Admin)
exports.createWorkout = async (req, res) => {
    try {
        const { title, description, category, assignedUsers, durationSeconds } = req.body;
        
        // Use multer-s3 URL if file uploaded, else fallback to body videoUrl (for testing)
        const videoUrl = req.file ? req.file.location : req.body.videoUrl;

        const parsedDuration = Number(durationSeconds);
        if (!title || !videoUrl || !Number.isInteger(parsedDuration) || parsedDuration < 1) {
            return res.status(400).json({ success: false, error: 'Please provide title, video URL, and duration in seconds' });
        }

        const workout = await Workout.create({
            tenantId: req.user.tenantId,
            trainerId: req.user.id,
            title,
            description,
            category,
            videoUrl,
            durationSeconds: parsedDuration,
            assignedUsers: assignedUsers ? JSON.parse(assignedUsers) : []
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
        let query = { tenantId: req.user.tenantId };
        
        // If user is a normal User, show global workouts (no users assigned) or specifically assigned
        if (req.user.role === 'User') {
            query.$or = [
                { assignedUsers: { $size: 0 } },
                { assignedUsers: req.user.id }
            ];
        }

        const workouts = await Workout.find(query);
        res.status(200).json({ success: true, count: workouts.length, data: workouts });
    } catch (error) {
        res.status(400).json({ success: false, error: error.message });
    }
};
