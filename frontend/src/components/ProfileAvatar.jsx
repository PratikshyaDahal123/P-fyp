export default function ProfileAvatar({ user, size = 'md', className = '' }) {
  const sizeClasses = {
    xs: 'w-6 h-6 text-xs',
    sm: 'w-8 h-8 text-sm',
    md: 'w-10 h-10 text-sm',
    lg: 'w-12 h-12 text-base',
    xl: 'w-16 h-16 text-lg',
    '2xl': 'w-20 h-20 text-xl',
    '3xl': 'w-24 h-24 text-2xl'
  }

  const getInitials = (name) => {
    if (!name) return user?.role === 'admin' ? 'A' : user?.role === 'dietitian' ? 'D' : 'U'
    return name.charAt(0).toUpperCase()
  }

  return (
    <div className={`rounded-full bg-primary/15 flex items-center justify-center border border-primary/20 overflow-hidden ${sizeClasses[size]} ${className}`}>
      {user?.profilePicture?.url ? (
        <img 
          src={user.profilePicture.url} 
          alt={user?.name || 'Profile'} 
          className="w-full h-full object-cover"
        />
      ) : (
        <span className="font-bold text-primary">
          {getInitials(user?.name)}
        </span>
      )}
    </div>
  )
}