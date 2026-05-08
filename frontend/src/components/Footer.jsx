import { Link } from 'react-router-dom'
import nutriLogo from '../assets/NutriTrack_Logo.png'

export default function Footer() {
  return (
    <footer className="bg-card border-t border-border mt-auto">
      <div className="h-0.5 bg-gradient-to-r from-transparent via-primary/50 to-transparent" />
      <div className="max-w-7xl mx-auto px-6 lg:px-8 pt-12 pb-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-10">
          {/* Brand */}
          <div className="md:col-span-2">
            <img src={nutriLogo} alt="NutriTrack" className="h-10 w-auto mb-4" />
            <p className="text-sm text-muted-foreground leading-relaxed max-w-sm">
              Your personal nutrition companion. Track meals, monitor progress, and achieve your health goals with AI-powered insights.
            </p>
            <div className="flex flex-wrap gap-2 mt-5">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-medium">
                🌿 Eat better
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-medium">
                💪 Stay fit
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-medium">
                🎯 Hit goals
              </span>
            </div>
          </div>

          {/* Features */}
          <div>
            <h4 className="text-sm font-semibold text-foreground mb-4">Features</h4>
            <ul className="space-y-2.5">
              {[
                { to: '/food-log', label: 'Food Log' },
                { to: '/food-scanner', label: 'AI Food Scanner' },
                { to: '/nutrition-analysis', label: 'Nutrition Analysis' },
                { to: '/progress', label: 'Progress Tracking' },
                { to: '/water-tracking', label: 'Water Tracking' },
              ].map((l) => (
                <li key={l.to}>
                  <Link
                    to={l.to}
                    className="text-sm text-muted-foreground hover:text-primary transition-colors"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Explore */}
          <div>
            <h4 className="text-sm font-semibold text-foreground mb-4">Explore</h4>
            <ul className="space-y-2.5">
              {[
                { to: '/meal-plans', label: 'Meal Plans' },
                { to: '/activity-log', label: 'Activity Log' },
                { to: '/consultations', label: 'Consultations' },
                { to: '/community', label: 'Community' },
                { to: '/achievements', label: 'Achievements' },
              ].map((l) => (
                <li key={l.to}>
                  <Link
                    to={l.to}
                    className="text-sm text-muted-foreground hover:text-primary transition-colors"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="border-t border-border pt-6 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="text-xs text-muted-foreground">
            © 2026 NutriTrack. All rights reserved.
          </p>
          <div className="flex items-center gap-5 text-xs text-muted-foreground">
            <a href="#" className="hover:text-foreground transition-colors">Privacy Policy</a>
            <a href="#" className="hover:text-foreground transition-colors">Terms of Service</a>
            <a href="#" className="hover:text-foreground transition-colors">Contact Us</a>
          </div>
        </div>
      </div>
    </footer>
  )
}
