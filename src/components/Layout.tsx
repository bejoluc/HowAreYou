import { Outlet, Link, useLocation } from 'react-router'

export function Layout() {
  const location = useLocation()
  const isReport = location.pathname === '/report'

  return (
    <div className="min-h-screen flex flex-col">
      {/* Skip link dla dostępności */}
      <a href="#main-content" className="skip-link">
        Przejdź do treści
      </a>

      {/* Nagłówek */}
      <header className="border-b border-gray-200 bg-white no-print" role="banner">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center justify-between">
          <Link
            to="/"
            className="text-teal-700 font-semibold text-lg hover:text-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
            aria-label="Mapa trudności — strona główna"
          >
            Mapa trudności
          </Link>

          <nav aria-label="Nawigacja pomocnicza" className="flex items-center gap-4 text-sm">
            <Link
              to="/help"
              className="text-teal-700 underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
              aria-label="Potrzebuję pomocy — zasoby wsparcia"
            >
              Potrzebuję pomocy
            </Link>
          </nav>
        </div>
      </header>

      {/* Główna treść */}
      <main
        id="main-content"
        className="flex-1 w-full"
        tabIndex={-1}
      >
        <Outlet />
      </main>

      {/* Stopka */}
      <footer
        className={`border-t border-gray-200 bg-white text-gray-500 text-xs py-4 ${isReport ? '' : 'no-print'}`}
        role="contentinfo"
      >
        <div className="max-w-3xl mx-auto px-4 flex flex-wrap gap-3 items-center justify-between">
          <span>Mapa trudności — autorski kwestionariusz samoobserwacji, wersja 0.1.0-draft</span>
          <nav aria-label="Linki informacyjne" className="flex gap-3">
            <Link to="/method" className="hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700">
              O metodzie
            </Link>
            <Link to="/privacy" className="hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700">
              Prywatność
            </Link>
            <Link to="/help" className="hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700">
              Pomoc
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  )
}
