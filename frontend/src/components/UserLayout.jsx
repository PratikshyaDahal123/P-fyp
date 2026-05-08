import { useState } from 'react'
import { Menu } from 'lucide-react'
import Navbar from './Navbar'
import UserSidebar from './UserSidebar'

export default function UserLayout({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false)

  return (
    <div className="h-screen flex flex-col bg-background overflow-hidden">
      <Navbar />
      
      <div className="flex flex-1 overflow-hidden relative">
        <UserSidebar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />

        {/* Main Content */}
        <main className="flex-1 overflow-y-auto">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            {/* Mobile menu button */}
            <button 
              className="lg:hidden mb-6 p-3 rounded-xl bg-card border border-border hover:bg-muted/50 transition-colors"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu className="w-5 h-5" />
            </button>

            {children}
          </div>
        </main>
      </div>
    </div>
  )
}
