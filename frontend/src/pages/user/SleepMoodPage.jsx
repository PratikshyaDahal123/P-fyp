import { useState } from 'react'
import { Moon, Sun, SmilePlus, Frown, Meh, Smile, Laugh, Angry, Clock, Trash2, TrendingUp, BedDouble } from 'lucide-react'
import UserLayout from '../../components/UserLayout'
import {
  useGetSleepMoodQuery,
  useLogSleepMutation,
  useLogMoodMutation,
  useDeleteMoodMutation,
  useGetSleepMoodHistoryQuery,
} from '../../services/sleepMoodApi'

const MOOD_OPTIONS = [
  { score: 1, label: 'awful',  icon: Angry,  color: 'text-red-500',    bg: 'bg-red-500/10',    border: 'border-red-500/30' },
  { score: 2, label: 'bad',    icon: Frown,  color: 'text-orange-500', bg: 'bg-orange-500/10', border: 'border-orange-500/30' },
  { score: 3, label: 'okay',   icon: Meh,    color: 'text-yellow-500', bg: 'bg-yellow-500/10', border: 'border-yellow-500/30' },
  { score: 4, label: 'good',   icon: Smile,  color: 'text-green-500',  bg: 'bg-green-500/10',  border: 'border-green-500/30' },
  { score: 5, label: 'great',  icon: Laugh,  color: 'text-emerald-500', bg: 'bg-emerald-500/10', border: 'border-emerald-500/30' },
]

const MOOD_TAGS = ['energetic', 'calm', 'stressed', 'anxious', 'happy', 'tired', 'focused', 'motivated', 'sad', 'grateful']

const QUALITY_LABELS = ['', 'Terrible', 'Poor', 'Fair', 'Good', 'Excellent']

export default function SleepMoodPage() {
  const today = new Date().toISOString().split('T')[0]
  const [selectedDate, setSelectedDate] = useState(today)
  const [tab, setTab] = useState('sleep') // sleep | mood | trends

  // Sleep form
  const [bedtime, setBedtime] = useState('23:00')
  const [wakeTime, setWakeTime] = useState('07:00')
  const [quality, setQuality] = useState(3)
  const [sleepNotes, setSleepNotes] = useState('')

  // Mood form
  const [moodScore, setMoodScore] = useState(null)
  const [moodTags, setMoodTags] = useState([])
  const [moodNotes, setMoodNotes] = useState('')

  // API
  const { data: logData, isLoading } = useGetSleepMoodQuery({ date: selectedDate })
  const { data: historyData } = useGetSleepMoodHistoryQuery({ days: 14 })
  const [logSleep, { isLoading: savingSleep }] = useLogSleepMutation()
  const [logMood, { isLoading: savingMood }] = useLogMoodMutation()
  const [deleteMood] = useDeleteMoodMutation()

  const log = logData?.data
  const history = historyData?.data

  const handleSaveSleep = async () => {
    await logSleep({ date: selectedDate, bedtime, wakeTime, quality, notes: sleepNotes })
    setSleepNotes('')
  }

  const handleSaveMood = async () => {
    if (!moodScore) return
    const label = MOOD_OPTIONS.find((m) => m.score === moodScore)?.label || 'okay'
    await logMood({ date: selectedDate, score: moodScore, label, tags: moodTags, notes: moodNotes })
    setMoodScore(null)
    setMoodTags([])
    setMoodNotes('')
  }

  const toggleTag = (tag) => {
    setMoodTags((prev) => prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag])
  }

  return (
    <UserLayout>
      <div>
        {/* Header */}
        <div className="flex items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Sleep & Mood</h1>
            <p className="text-sm text-muted-foreground">Track your rest and emotional wellbeing</p>
          </div>
          <input
            type="date"
            value={selectedDate}
            max={today}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="px-3 py-2 rounded-lg border border-border bg-card text-foreground text-sm"
          />
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-6">
          {[
            { key: 'sleep', label: 'Sleep', icon: Moon },
            { key: 'mood', label: 'Mood', icon: SmilePlus },
            { key: 'trends', label: 'Trends', icon: TrendingUp },
          ].map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                tab === key ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:text-foreground'
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
            </button>
          ))}
        </div>

        {isLoading ? (
          <div className="text-center py-12 text-muted-foreground">Loading…</div>
        ) : (
          <>
            {/* ─── SLEEP TAB ─── */}
            {tab === 'sleep' && (
              <div className="space-y-6">
                {/* Current sleep log */}
                {log?.sleep?.duration ? (
                  <div className="rounded-xl border border-border bg-card p-6">
                    <h2 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                      <BedDouble className="w-5 h-5 text-primary" /> Today's Sleep
                    </h2>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div className="text-center">
                        <p className="text-xs text-muted-foreground">Bedtime</p>
                        <p className="text-xl font-bold text-foreground">{log.sleep.bedtime}</p>
                      </div>
                      <div className="text-center">
                        <p className="text-xs text-muted-foreground">Wake Time</p>
                        <p className="text-xl font-bold text-foreground">{log.sleep.wakeTime}</p>
                      </div>
                      <div className="text-center">
                        <p className="text-xs text-muted-foreground">Duration</p>
                        <p className="text-xl font-bold text-primary">{log.sleep.duration}h</p>
                      </div>
                      <div className="text-center">
                        <p className="text-xs text-muted-foreground">Quality</p>
                        <p className="text-xl font-bold text-foreground">{QUALITY_LABELS[log.sleep.quality] || '—'}</p>
                      </div>
                    </div>
                    {log.sleep.notes && (
                      <p className="mt-3 text-sm text-muted-foreground border-t border-border pt-3">{log.sleep.notes}</p>
                    )}
                  </div>
                ) : null}

                {/* Sleep entry form */}
                <div className="rounded-xl border border-border bg-card p-6">
                  <h2 className="text-lg font-semibold text-foreground mb-4">
                    {log?.sleep?.duration ? 'Update Sleep' : 'Log Sleep'}
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm font-medium text-foreground mb-1 block">Bedtime</label>
                      <input type="time" value={bedtime} onChange={(e) => setBedtime(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground" />
                    </div>
                    <div>
                      <label className="text-sm font-medium text-foreground mb-1 block">Wake Time</label>
                      <input type="time" value={wakeTime} onChange={(e) => setWakeTime(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground" />
                    </div>
                    <div className="md:col-span-2">
                      <label className="text-sm font-medium text-foreground mb-2 block">Sleep Quality</label>
                      <div className="flex gap-2">
                        {[1, 2, 3, 4, 5].map((q) => (
                          <button key={q} onClick={() => setQuality(q)}
                            className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors border ${
                              quality === q
                                ? 'bg-primary text-primary-foreground border-primary'
                                : 'border-border text-muted-foreground hover:text-foreground hover:border-primary/50'
                            }`}>
                            {QUALITY_LABELS[q]}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="md:col-span-2">
                      <label className="text-sm font-medium text-foreground mb-1 block">Notes (optional)</label>
                      <input type="text" value={sleepNotes} onChange={(e) => setSleepNotes(e.target.value)}
                        placeholder="e.g. Woke up once during the night"
                        className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground" />
                    </div>
                  </div>
                  <button onClick={handleSaveSleep} disabled={savingSleep}
                    className="mt-4 w-full py-2.5 bg-primary text-primary-foreground rounded-lg font-medium hover:opacity-90 transition-opacity disabled:opacity-50">
                    {savingSleep ? 'Saving…' : 'Save Sleep'}
                  </button>
                </div>
              </div>
            )}

            {/* ─── MOOD TAB ─── */}
            {tab === 'mood' && (
              <div className="space-y-6">
                {/* Existing moods */}
                {log?.moods?.length > 0 && (
                  <div className="rounded-xl border border-border bg-card p-6">
                    <h2 className="text-lg font-semibold text-foreground mb-4">Today's Moods</h2>
                    <div className="space-y-3">
                      {log.moods.map((m) => {
                        const opt = MOOD_OPTIONS.find((o) => o.score === m.score) || MOOD_OPTIONS[2]
                        const Icon = opt.icon
                        return (
                          <div key={m._id} className={`flex items-center gap-3 p-3 rounded-lg border ${opt.border} ${opt.bg}`}>
                            <Icon className={`w-6 h-6 ${opt.color}`} />
                            <div className="flex-1">
                              <div className="flex items-center gap-2">
                                <span className={`text-sm font-semibold capitalize ${opt.color}`}>{m.label}</span>
                                {m.time && <span className="text-xs text-muted-foreground flex items-center gap-1"><Clock className="w-3 h-3" />{m.time}</span>}
                              </div>
                              {m.tags?.length > 0 && (
                                <div className="flex gap-1 mt-1 flex-wrap">
                                  {m.tags.map((t) => (
                                    <span key={t} className="px-2 py-0.5 bg-background/50 rounded text-xs text-muted-foreground">{t}</span>
                                  ))}
                                </div>
                              )}
                              {m.notes && <p className="text-xs text-muted-foreground mt-1">{m.notes}</p>}
                            </div>
                            <button onClick={() => deleteMood({ date: selectedDate, moodId: m._id })}
                              className="p-1 hover:bg-background/50 rounded transition-colors">
                              <Trash2 className="w-4 h-4 text-muted-foreground" />
                            </button>
                          </div>
                        )
                      })}
                    </div>
                    {log.avgMood > 0 && (
                      <p className="mt-3 text-sm text-muted-foreground">Average mood: <span className="font-medium text-foreground">{log.avgMood}/5</span></p>
                    )}
                  </div>
                )}

                {/* Mood entry form */}
                <div className="rounded-xl border border-border bg-card p-6">
                  <h2 className="text-lg font-semibold text-foreground mb-4">Log Mood</h2>

                  {/* Mood selector */}
                  <div className="flex gap-3 justify-center mb-6">
                    {MOOD_OPTIONS.map((opt) => {
                      const Icon = opt.icon
                      return (
                        <button key={opt.score} onClick={() => setMoodScore(opt.score)}
                          className={`flex flex-col items-center gap-1 p-3 rounded-xl border transition-all ${
                            moodScore === opt.score
                              ? `${opt.bg} ${opt.border} scale-110`
                              : 'border-border hover:border-primary/30'
                          }`}>
                          <Icon className={`w-8 h-8 ${moodScore === opt.score ? opt.color : 'text-muted-foreground'}`} />
                          <span className={`text-xs capitalize ${moodScore === opt.score ? opt.color + ' font-medium' : 'text-muted-foreground'}`}>
                            {opt.label}
                          </span>
                        </button>
                      )
                    })}
                  </div>

                  {/* Tags */}
                  <div className="mb-4">
                    <label className="text-sm font-medium text-foreground mb-2 block">What's influencing your mood?</label>
                    <div className="flex flex-wrap gap-2">
                      {MOOD_TAGS.map((tag) => (
                        <button key={tag} onClick={() => toggleTag(tag)}
                          className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                            moodTags.includes(tag)
                              ? 'bg-primary text-primary-foreground'
                              : 'bg-muted text-muted-foreground hover:text-foreground'
                          }`}>
                          {tag}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Notes */}
                  <div className="mb-4">
                    <label className="text-sm font-medium text-foreground mb-1 block">Notes (optional)</label>
                    <input type="text" value={moodNotes} onChange={(e) => setMoodNotes(e.target.value)}
                      placeholder="Anything on your mind?"
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground" />
                  </div>

                  <button onClick={handleSaveMood} disabled={!moodScore || savingMood}
                    className="w-full py-2.5 bg-primary text-primary-foreground rounded-lg font-medium hover:opacity-90 transition-opacity disabled:opacity-50">
                    {savingMood ? 'Saving…' : 'Save Mood'}
                  </button>
                </div>
              </div>
            )}

            {/* ─── TRENDS TAB ─── */}
            {tab === 'trends' && history && (
              <div className="space-y-6">
                {/* Sleep overview */}
                <div className="rounded-xl border border-border bg-card p-6">
                  <h2 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                    <Moon className="w-5 h-5 text-primary" /> Sleep Overview (14 days)
                  </h2>
                  <div className="grid grid-cols-2 gap-4 mb-4">
                    <div className="text-center p-3 rounded-lg bg-muted/50">
                      <p className="text-xs text-muted-foreground">Avg Duration</p>
                      <p className="text-2xl font-bold text-primary">{history.sleep.avgDuration}h</p>
                    </div>
                    <div className="text-center p-3 rounded-lg bg-muted/50">
                      <p className="text-xs text-muted-foreground">Days Logged</p>
                      <p className="text-2xl font-bold text-foreground">{history.sleep.daysLogged}</p>
                    </div>
                  </div>
                  {history.sleep.logs.length > 0 ? (
                    <div className="flex items-end gap-1 h-32">
                      {history.sleep.logs.map((d) => (
                        <div key={d.date} className="flex-1 flex flex-col items-center gap-1">
                          <div
                            className="w-full bg-primary/70 rounded-t"
                            style={{ height: `${Math.min((d.duration / 10) * 100, 100)}%` }}
                            title={`${d.date}: ${d.duration}h`}
                          />
                          <span className="text-[10px] text-muted-foreground">{d.date.slice(-2)}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground text-center py-4">No sleep data yet. Start logging!</p>
                  )}
                </div>

                {/* Mood overview */}
                <div className="rounded-xl border border-border bg-card p-6">
                  <h2 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                    <SmilePlus className="w-5 h-5 text-primary" /> Mood Overview (14 days)
                  </h2>
                  <div className="grid grid-cols-2 gap-4 mb-4">
                    <div className="text-center p-3 rounded-lg bg-muted/50">
                      <p className="text-xs text-muted-foreground">Avg Mood</p>
                      <p className="text-2xl font-bold text-primary">{history.mood.avgScore}/5</p>
                    </div>
                    <div className="text-center p-3 rounded-lg bg-muted/50">
                      <p className="text-xs text-muted-foreground">Days Logged</p>
                      <p className="text-2xl font-bold text-foreground">{history.mood.daysLogged}</p>
                    </div>
                  </div>
                  {history.mood.logs.length > 0 ? (
                    <div className="flex items-end gap-1 h-32">
                      {history.mood.logs.map((d) => {
                        const pct = (d.avgMood / 5) * 100
                        const color = d.avgMood >= 4 ? 'bg-green-500/70' : d.avgMood >= 3 ? 'bg-yellow-500/70' : 'bg-red-500/70'
                        return (
                          <div key={d.date} className="flex-1 flex flex-col items-center gap-1">
                            <div
                              className={`w-full rounded-t ${color}`}
                              style={{ height: `${pct}%` }}
                              title={`${d.date}: ${d.avgMood}/5`}
                            />
                            <span className="text-[10px] text-muted-foreground">{d.date.slice(-2)}</span>
                          </div>
                        )
                      })}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground text-center py-4">No mood data yet. Start logging!</p>
                  )}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </UserLayout>
  )
}
