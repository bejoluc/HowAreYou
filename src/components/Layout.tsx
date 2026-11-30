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
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <Link
            to="/"
            className="group flex items-center gap-3 rounded-lg font-semibold text-[#35452f] hover:text-[#263121] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#263121]"
            aria-label="Mapa trudności — strona główna"
          >
            <img
              src="./hay-mark.jpeg"
              alt=""
              aria-hidden="true"
              className="h-10 w-10 rounded-xl object-cover ring-1 ring-[#59664b]/20 transition-transform duration-200 group-hover:scale-105"
            />
            <span className="text-base sm:text-lg">Mapa trudności</span>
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
