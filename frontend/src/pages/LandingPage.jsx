import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Leaf, Apple, TrendingUp, Brain, Users, Sparkles, ArrowRight, Check } from 'lucide-react'
import nutriLogo from '../assets/NutriTrack_Logo.png'
import Footer from '../components/Footer'

export default function LandingPage() {
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20)
    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  return (
    <div className="min-h-screen bg-background">
      {/* Navbar */}
      <nav
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${
          scrolled ? 'bg-background/80 backdrop-blur-xl border-b border-border' : 'bg-transparent'
        }`}
      >
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <Link to="/" className="hover:opacity-80 transition-opacity">
              <img src={nutriLogo} alt="NutriTrack" className="h-9 w-auto" />
            </Link>
            <div className="flex items-center gap-4">
              <Link
                to="/login"
                className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
              >
                Sign in
              </Link>
              <Link
                to="/register"
                className="px-4 py-2 bg-primary text-primary-foreground text-sm font-medium rounded-full hover:opacity-90 transition-all active:scale-95"
              >
                Get Started
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative pt-32 pb-20 px-6 lg:px-8 overflow-hidden">
        {/* Gradient Orb */}
        <div
          className="absolute top-0 right-0 w-[600px] h-[600px] rounded-full opacity-20 blur-3xl animate-in fade-in zoom-in duration-1000"
          style={{ background: 'radial-gradient(circle, var(--primary) 0%, transparent 70%)' }}
        />

        <div className="max-w-7xl mx-auto">
          <div className="max-w-3xl mx-auto text-center space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
     
            {/* Heading */}
            <h1 className="text-5xl sm:text-6xl lg:text-7xl font-bold tracking-tight text-foreground leading-[1.1]">
              Your health,
              <br />
              <span className="text-primary">simplified</span>
            </h1>

            {/* Description */}
            <p className="text-lg sm:text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
              Track your nutrition, reach your goals, and build lasting healthy habits with intelligent
              AI-powered insights.
            </p>

            {/* CTA Buttons */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
              <Link
                to="/register"
                className="group inline-flex items-center gap-2 px-8 py-4 bg-primary text-primary-foreground text-base font-semibold rounded-full hover:opacity-90 transition-all active:scale-95 shadow-lg shadow-primary/25"
              >
                Start Free Trial
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </Link>
              <a
                href="#features"
                className="inline-flex items-center gap-2 px-8 py-4 bg-secondary text-foreground text-base font-semibold rounded-full hover:bg-secondary/80 transition-all active:scale-95"
              >
                Learn More
              </a>
            </div>

            {/* Social Proof */}
            <div className="flex items-center justify-center gap-8 pt-8 text-sm text-muted-foreground">
              <div className="flex items-center gap-2">
                <Check className="w-4 h-4 text-primary" />
                <span>50K+ Active Users</span>
              </div>
              <div className="flex items-center gap-2">
                <Check className="w-4 h-4 text-primary" />
                <span>2M+ Meals Tracked</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-24 px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16 animate-in fade-in slide-in-from-bottom-4 duration-700">
            <h2 className="text-3xl sm:text-4xl font-bold text-foreground mb-4">
              Everything you need to succeed
            </h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Powerful features designed to help you reach your health goals faster.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            <FeatureCard
              icon={<Apple className="w-6 h-6" />}
              title="Smart Food Recognition"
              description="Snap a photo of your meal and let AI identify ingredients and calculate nutrition automatically."
              delay="100"
            />
            <FeatureCard
              icon={<TrendingUp className="w-6 h-6" />}
              title="Progress Tracking"
              description="Visualize your journey with beautiful charts and insights that keep you motivated."
              delay="200"
            />
            <FeatureCard
              icon={<Brain className="w-6 h-6" />}
              title="Personalized Insights"
              description="Get AI-powered recommendations tailored to your goals, preferences, and lifestyle."
              delay="300"
            />
            <FeatureCard
              icon={<Users className="w-6 h-6" />}
              title="Expert Dietitians"
              description="Connect with certified dietitians for personalized guidance and meal planning."
              delay="400"
            />
            <FeatureCard
              icon={<Sparkles className="w-6 h-6" />}
              title="Habit Building"
              description="Build lasting healthy habits with daily challenges and achievement rewards."
              delay="500"
            />
            <FeatureCard
              icon={<Leaf className="w-6 h-6" />}
              title="Wellness Tracking"
              description="Track water intake, activity levels, and sleep to get a complete health picture."
              delay="600"
            />
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-24 px-6 lg:px-8 bg-secondary/30">
        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-3 gap-12 text-center">
            <StatCard number="50K+" label="Active Users" delay="100" />
            <StatCard number="2M+" label="Meals Tracked" delay="200" />
            <StatCard number="94%" label="Goal Success Rate" delay="300" />
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 px-6 lg:px-8">
        <div className="max-w-4xl mx-auto text-center space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
          <h2 className="text-4xl sm:text-5xl font-bold text-foreground">
            Start your journey today
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Join thousands of users who are already transforming their health with NutriTrack.
            No credit card required.
          </p>
          <div className="pt-4">
            <Link
              to="/register"
              className="group inline-flex items-center gap-2 px-8 py-4 bg-primary text-primary-foreground text-base font-semibold rounded-full hover:opacity-90 transition-all active:scale-95 shadow-lg shadow-primary/25"
            >
              Get Started Free
              <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  )
}

function FeatureCard({ icon, title, description, delay }) {
  return (
    <div
      className="group p-6 rounded-2xl border border-border bg-card hover:shadow-lg hover:shadow-primary/5 transition-all duration-300 animate-in fade-in slide-in-from-bottom-4"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="w-12 h-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300">
        {icon}
      </div>
      <h3 className="text-lg font-semibold text-foreground mb-2">{title}</h3>
      <p className="text-sm text-muted-foreground leading-relaxed">{description}</p>
    </div>
  )
}

function StatCard({ number, label, delay }) {
  return (
    <div
      className="animate-in fade-in zoom-in duration-500"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="text-4xl sm:text-5xl font-bold text-primary mb-2">{number}</div>
      <div className="text-sm text-muted-foreground">{label}</div>
    </div>
  )
}
