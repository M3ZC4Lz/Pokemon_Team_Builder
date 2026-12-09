import { NavLink, Outlet } from 'react-router-dom';

const nav = [
  { to: '/', label: 'Dashboard', icon: '🏠' },
  { to: '/team-builder', label: 'Team Builder', icon: '⚔️' },
  { to: '/analysis', label: 'Analysis', icon: '📊' },
  { to: '/ai-advisor', label: 'AI Advisor', icon: '🤖' },
  { to: '/saved-teams', label: 'Saved Teams', icon: '💾' },
  { to: '/settings', label: 'Settings', icon: '⚙️' },
  { to: '/pokedex', label: 'Pokédex', icon: '📖' },
];

export default function Layout() {
  return (
    <div className="min-h-screen">
      <header className="pixel-nav sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between flex-wrap gap-2">
          <h1 className="pixel-heading text-white" style={{ color: '#FFCB05', textShadow: '2px 2px 0 #1B3A5C' }}>
            ⚡ Pokémon Champions AI
          </h1>
          <nav className="flex flex-wrap gap-1">
            {nav.map((n) => (
              <NavLink
                key={n.to}
                to={n.to}
                end={n.to === '/'}
                className={({ isActive }) => `pixel-nav-link ${isActive ? 'active' : ''}`}
              >
                <span className="mr-1">{n.icon}</span>
                {n.label}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>
      <main className="max-w-6xl mx-auto px-4 py-6">
        <Outlet />
      </main>
      <footer className="text-center text-xs py-4 text-white" style={{ textShadow: '1px 1px 0 #1B3A5C' }}>
        Pokémon Champions AI Team Builder
      </footer>
    </div>
  );
}