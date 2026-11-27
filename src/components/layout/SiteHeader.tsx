import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, Lock, LogOut, Menu, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export function SiteHeader() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { pathname } = useLocation();
  const { isAdmin, signOutAdmin } = useAuth();

  const linkClass = (target: string) =>
    `whitespace-nowrap px-0.5 py-1.5 text-sm font-medium transition-colors ${
      pathname === target
        ? 'text-navy font-semibold underline decoration-navy underline-offset-[6px]'
        : 'text-ink-muted hover:text-navy'
    }`;

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-white/95 backdrop-blur-md">
      <div className="mx-auto grid h-[72px] max-w-[1280px] grid-cols-[1fr_auto_1fr] items-center gap-5 px-4 md:h-[82px] md:px-7">
        <div className="flex items-center gap-3">
          <button
            type="button"
            aria-label="Toggle navigation"
            aria-expanded={drawerOpen}
            onClick={() => setDrawerOpen((prev) => !prev)}
            className="inline-flex h-11 w-11 items-center justify-center rounded-[10px] border border-border bg-white text-ink transition-colors hover:border-navy md:hidden"
          >
            {drawerOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
          <nav className="hidden items-center gap-7 md:flex" aria-label="Primary Left">
            <Link className={linkClass('/about')} to="/about">
              About
            </Link>
            <Link className={linkClass('/awards')} to="/awards">
              Awards
            </Link>
          </nav>
        </div>

        <Link
          to="/"
          title="Ganesha Model United Nations Club ITB"
          className="brand-shine h-[62px] w-[62px] md:h-[74px] md:w-[74px]"
        >
          <img
            src="/brand/gmunc-logo.png"
            alt="GMUNC ITB Crest"
            className="h-[46px] w-[46px] object-contain md:h-[56px] md:w-[56px]"
          />
        </Link>

        <div className="flex items-center justify-end gap-4 md:gap-6">
          <nav className="hidden items-center gap-7 md:flex" aria-label="Primary Right">
            <Link className={linkClass('/letters')} to="/letters">
              Letter Request
            </Link>
            <Link className={linkClass('/contact')} to="/contact">
              Contact Us
            </Link>
          </nav>

          {isAdmin ? (
            <div className="flex items-center gap-2">
              <Link
                to="/admin"
                aria-label="Admin Dashboard"
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-navy px-3.5 text-[13px] font-semibold whitespace-nowrap text-cream transition-colors hover:bg-navy-hover"
              >
                <LayoutDashboard className="h-3.5 w-3.5" />
                <span className="hidden md:inline">Dashboard</span>
              </Link>
              <button
                type="button"
                aria-label="Sign Out"
                onClick={() => void signOutAdmin()}
                className="inline-flex h-[40px] w-[40px] items-center justify-center rounded-full border border-border bg-white text-ink-muted transition-colors hover:border-navy hover:text-navy md:w-auto md:px-3"
                title="Sign out of Admin Dashboard"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="sr-only md:not-sr-only md:ml-1.5 md:text-xs md:font-semibold">
                  Sign Out
                </span>
              </button>
            </div>
          ) : (
            <Link
              to="/admin"
              aria-label="Admin Login"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-border bg-white px-3.5 text-[13px] font-semibold whitespace-nowrap text-ink transition-colors hover:border-navy hover:bg-surface hover:text-navy"
            >
              <Lock className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Admin Login</span>
            </Link>
          )}
        </div>
      </div>

      {drawerOpen && (
        <nav
          aria-label="Mobile Navigation"
          className="border-b border-border bg-white px-6 pt-3 pb-4 md:hidden"
        >
          <Link
            to="/"
            onClick={() => setDrawerOpen(false)}
            className="block border-b border-surface-alt py-3 text-[15px] font-medium text-ink"
          >
            Home
          </Link>
          <Link
            to="/about"
            onClick={() => setDrawerOpen(false)}
            className="block border-b border-surface-alt py-3 text-[15px] font-medium text-ink"
          >
            About
          </Link>
          <Link
            to="/awards"
            onClick={() => setDrawerOpen(false)}
            className="block border-b border-surface-alt py-3 text-[15px] font-medium text-ink"
          >
            Awards
          </Link>
          <Link
            to="/letters"
            onClick={() => setDrawerOpen(false)}
            className="block border-b border-surface-alt py-3 text-[15px] font-medium text-ink"
          >
            Letter Request
          </Link>
          <Link
            to="/contact"
            onClick={() => setDrawerOpen(false)}
            className="block border-b border-surface-alt py-3 text-[15px] font-medium text-ink"
          >
            Contact Us
          </Link>
          <Link
            to="/admin"
            onClick={() => setDrawerOpen(false)}
            className="block py-3 text-[15px] font-semibold text-navy"
          >
            {isAdmin ? 'Admin Dashboard' : 'Admin Login'}
          </Link>
        </nav>
      )}
    </header>
  );
}
