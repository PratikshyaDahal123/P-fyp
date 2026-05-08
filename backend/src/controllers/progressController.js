import ProgressLog from '../models/ProgressLog.js';
import User from '../models/User.js';

const calcBMI = (weight, height) =>
  height ? +((weight / ((height / 100) ** 2)).toFixed(1)) : null;

// GET /api/progress?start=YYYY-MM-DD&end=YYYY-MM-DD
const getLogs = async (req, res, next) => {
  try {
    const { start, end } = req.query;
    const query = { user: req.user._id };
    if (start && end) query.date = { $gte: start, $lte: end };
    const logs = await ProgressLog.find(query).sort('date');
    res.json({ success: true, data: logs });
  } catch (err) { next(err); }
};

// POST /api/progress
const addLog = async (req, res, next) => {
  try {
    const { date, weight, height, bodyFatPercentage, notes } = req.body;
    const user = await User.findById(req.user._id);

    const effectiveHeight = Number(height) > 0 ? Number(height) : Number(user?.height || 0);
    const effectiveWeight = Number(weight);
    const bmi = effectiveWeight > 0 && effectiveHeight > 0 ? calcBMI(effectiveWeight, effectiveHeight) : null;

    const log = await ProgressLog.findOneAndUpdate(
      { user: req.user._id, date },
      {
        weight: effectiveWeight > 0 ? effectiveWeight : undefined,
        bmi,
        bodyFatPercentage,
        notes,
      },
      { upsert: true, new: true, runValidators: true }
    );

    // Update current weight on user profile
    const userUpdates = {};
    if (effectiveWeight > 0) userUpdates.weight = effectiveWeight;
    if (Number(height) > 0) userUpdates.height = Number(height);
    if (Object.keys(userUpdates).length > 0) {
      await User.findByIdAndUpdate(req.user._id, userUpdates);
    }

    res.status(201).json({ success: true, data: log });
  } catch (err) { next(err); }
};

// DELETE /api/progress/:id
const deleteLog = async (req, res, next) => {
  try {
    const log = await ProgressLog.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!log) return res.status(404).json({ success: false, message: 'Log not found' });
    res.json({ success: true, message: 'Log deleted' });
  } catch (err) { next(err); }
};

export { calcBMI, getLogs, addLog, deleteLog };
