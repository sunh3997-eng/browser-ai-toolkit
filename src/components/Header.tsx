import { Link, useLocation } from 'react-router-dom'

const nav = [
  { to: '/', label: 'Home' },
  { to: '/remove-bg', label: 'Remove BG' },
  { to: '/denoise', label: 'Denoise' },
  { to: '/batch', label: 'Batch' },
]

export default function Header() {
  const { pathname } = useLocation()
  return (
    <header className="bg-white border-b border-gray-200 sticky top-0 z-50">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
        <Link to="/" className="text-xl font-bold text-brand-700 flex items-center gap-2">
          🧠 Browser AI Toolkit
        </Link>
        <nav className="hidden sm:flex gap-1">
          {nav.map(n => (
            <Link
              key={n.to}
              to={n.to}
              className={`px-3 py-2 rounded-lg text-sm font-medium transition ${
                pathname === n.to
                  ? 'bg-brand-50 text-brand-700'
                  : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
              }`}
            >
              {n.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  )
}
