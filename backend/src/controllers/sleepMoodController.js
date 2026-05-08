import SleepMoodLog from '../models/SleepMoodLog.js';

// ─── SLEEP ────────────────────────────────────────────────────────────────────

// GET /api/sleep-mood?date=YYYY-MM-DD
const getSleepMood = async (req, res, next) => {
  try {
    const date = req.query.date || new Date().toISOString().split('T')[0];
    const log = await SleepMoodLog.findOne({ user: req.user._id, date });
    res.json({
      success: true,
      data: log || { date, sleep: null, moods: [], avgMood: 0 },
    });
  } catch (err) { next(err); }
};

// POST /api/sleep-mood/sleep
const logSleep = async (req, res, next) => {
  try {
    const { date, bedtime, wakeTime, quality, notes } = req.body;
    let log = await SleepMoodLog.findOne({ user: req.user._id, date });
    if (!log) log = new SleepMoodLog({ user: req.user._id, date, moods: [] });

    // Calculate duration from bedtime → wakeTime
    let duration = 0;
    if (bedtime && wakeTime) {
      const [bH, bM] = bedtime.split(':').map(Number);
      const [wH, wM] = wakeTime.split(':').map(Number);
      let bedMins = bH * 60 + bM;
      let wakeMins = wH * 60 + wM;
      if (wakeMins <= bedMins) wakeMins += 1440; // past midnight
      duration = +((wakeMins - bedMins) / 60).toFixed(1);
    }

    log.sleep = { bedtime, wakeTime, duration, quality, notes };
    await log.save();
    res.status(201).json({ success: true, data: log });
  } catch (err) { next(err); }
};

// ─── MOOD ─────────────────────────────────────────────────────────────────────

// POST /api/sleep-mood/mood
const logMood = async (req, res, next) => {
  try {
    const { date, score, label, tags, notes } = req.body;
    const time = req.body.time || new Date().toTimeString().slice(0, 5);
    let log = await SleepMoodLog.findOne({ user: req.user._id, date });
    if (!log) log = new SleepMoodLog({ user: req.user._id, date, moods: [] });

    log.moods.push({ time, score, label, tags, notes });
    log.avgMood = +(log.moods.reduce((s, m) => s + m.score, 0) / log.moods.length).toFixed(1);
    await log.save();
    res.status(201).json({ success: true, data: log });
  } catch (err) { next(err); }
};

// DELETE /api/sleep-mood/:date/moods/:moodId
const deleteMood = async (req, res, next) => {
  try {
    const { date, moodId } = req.params;
    const log = await SleepMoodLog.findOne({ user: req.user._id, date });
    if (!log) return res.status(404).json({ success: false, message: 'Log not found' });

    log.moods = log.moods.filter((m) => m._id.toString() !== moodId);
    log.avgMood = log.moods.length
      ? +(log.moods.reduce((s, m) => s + m.score, 0) / log.moods.length).toFixed(1)
      : 0;
    await log.save();
    res.json({ success: true, data: log });
  } catch (err) { next(err); }
};

// ─── HISTORY / TRENDS ─────────────────────────────────────────────────────────

// GET /api/sleep-mood/history?days=7
const getSleepMoodHistory = async (req, res, next) => {
  try {
    const days = Math.min(parseInt(req.query.days) || 7, 30);
    const endDate = new Date().toISOString().split('T')[0];
    const startDate = new Date(Date.now() - days * 86400000).toISOString().split('T')[0];

    const logs = await SleepMoodLog.find({
      user: req.user._id,
      date: { $gte: startDate, $lte: endDate },
    }).sort('date');

    const sleepData = [];
    const moodData = [];
    let totalSleep = 0;
    let sleepCount = 0;
    let totalMood = 0;
    let moodEntries = 0;

    for (const log of logs) {
      if (log.sleep && log.sleep.duration) {
        sleepData.push({ date: log.date, duration: log.sleep.duration, quality: log.sleep.quality });
        totalSleep += log.sleep.duration;
        sleepCount++;
      }
      if (log.moods.length > 0) {
        moodData.push({ date: log.date, avgMood: log.avgMood, entries: log.moods.length });
        totalMood += log.avgMood;
        moodEntries++;
      }
    }

    res.json({
      success: true,
      data: {
        period: { days, startDate, endDate },
        sleep: {
          logs: sleepData,
          avgDuration: sleepCount ? +(totalSleep / sleepCount).toFixed(1) : 0,
          daysLogged: sleepCount,
        },
        mood: {
          logs: moodData,
          avgScore: moodEntries ? +(totalMood / moodEntries).toFixed(1) : 0,
          daysLogged: moodEntries,
        },
      },
    });
  } catch (err) { next(err); }
};

export { getSleepMood, logSleep, logMood, deleteMood, getSleepMoodHistory };
