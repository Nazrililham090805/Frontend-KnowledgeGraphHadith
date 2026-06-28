import { NavLink, Outlet } from 'react-router';
import bookIcon from '../Asset/book.png';
import relationIcon from '../Asset/relation.png';
import analyticIcon from '../Asset/analytic.png';
import tableIcon from '../Asset/table.png';
import userIcon from '../Asset/user.png';

export function Layout() {
  return (
    <div className="h-screen bg-gray-50 flex flex-col overflow-hidden">
      {/* Top header */}
      <header className="flex-shrink-0 bg-white/95 border-b border-gray-200 backdrop-blur-sm z-10 shadow-sm">
        <div className="flex items-center px-6 h-14">
          {/* Brand */}
          <div className="flex items-center gap-3 mr-8">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-white-500 flex items-center justify-center">
              <img src={bookIcon} alt="book" className="w-5 h-5 object-contain" />
            </div>
            <div>
              <h1 className="text-sm font-bold text-gray-900 leading-none">Knowledge Graph Hadith</h1>
            </div>
          </div>

          {/* Nav */}
          <nav className="flex items-center gap-1">
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                `flex items-center justify-center gap-2 w-52 py-2 rounded-lg text-sm font-medium transition-all whitespace-nowrap ${
                  isActive
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-300'
                    : 'text-gray-500 hover:text-gray-800 hover:bg-gray-100'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <img
                    src={relationIcon}
                    alt="relation"
                    className="w-4 h-4 object-contain transition-all"
                    style={{ filter: isActive ? 'invert(32%) sepia(60%) saturate(500%) hue-rotate(110deg)' : 'invert(60%)' }}
                  />
                  Graf Relasi Perawi 
                </>
              )}
            </NavLink>
            <NavLink
              to="/analytics"
              className={({ isActive }) =>
                `flex items-center justify-center gap-2 w-52 py-2 rounded-lg text-sm font-medium transition-all whitespace-nowrap ${
                  isActive
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-300'
                    : 'text-gray-500 hover:text-gray-800 hover:bg-gray-100'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <img
                    src={analyticIcon}
                    alt="analytic"
                    className="w-4 h-4 object-contain transition-all"
                    style={{ filter: isActive ? 'invert(32%) sepia(60%) saturate(500%) hue-rotate(110deg)' : 'invert(60%)' }}
                  />
                  Statistik Perawi
                </>
              )}
            </NavLink>
            <NavLink
              to="/relations"
              className={({ isActive }) =>
                `flex items-center justify-center gap-2 w-52 py-2 rounded-lg text-sm font-medium transition-all whitespace-nowrap ${
                  isActive
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-300'
                    : 'text-gray-500 hover:text-gray-800 hover:bg-gray-100'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <img
                    src={tableIcon}
                    alt="table"
                    className="w-4 h-4 object-contain transition-all"
                    style={{ filter: isActive ? 'invert(32%) sepia(60%) saturate(500%) hue-rotate(110deg)' : 'invert(60%)' }}
                  />
                  Tabel Relasi
                </>
              )}
            </NavLink>
            <NavLink
              to="/perawi"
              className={({ isActive }) =>
                `flex items-center justify-center gap-2 w-52 py-2 rounded-lg text-sm font-medium transition-all whitespace-nowrap ${
                  isActive
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-300'
                    : 'text-gray-500 hover:text-gray-800 hover:bg-gray-100'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <img
                    src={userIcon}
                    alt="user"
                    className="w-4 h-4 object-contain transition-all"
                    style={{ filter: isActive ? 'invert(32%) sepia(60%) saturate(500%) hue-rotate(110deg)' : 'invert(60%)' }}
                  />
                  Tabel Sentralitas
                </>
              )}
            </NavLink>
          </nav>

        </div>
      </header>

      {/* Page content */}
      <main className="flex-1 min-h-0 flex flex-col overflow-hidden">
        <Outlet />
      </main>
    </div>
  );
}
