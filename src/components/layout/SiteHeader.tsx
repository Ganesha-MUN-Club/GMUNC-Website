import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, Lock, LogOut, Menu, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { prefetchRoute } from '../../lib/routePrefetch';
import { BrandCrestImg } from '../ui/BrandCrestImg';
import { MascotPose } from '../ui/MascotPose';

export function SiteHeader() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [brandPopped, setBrandPopped] = useState(false);
  const popTimerRef = useRef<number | null>(null);
  const { pathname } = useLocation();
  const { isAdmin, signOutAdmin } = useAuth();

  useEffect(() => {
    return () => {
      if (popTimerRef.current !== null) {
        window.clearTimeout(popTimerRef.current);
      }
    };
  }, []);

  function triggerBrandPop() {
    setBrandPopped(true);
    if (popTimerRef.current !== null) {
      window.clearTimeout(popTimerRef.current);
    }
    popTimerRef.current = window.setTimeout(() => {
      setBrandPopped(false);
    }, 1600);
  }

  useEffect(() => {
    setDrawerOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!drawerOpen) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setDrawerOpen(false);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [drawerOpen]);

  const linkClass = (target: string) =>
    `whitespace-nowrap px-0.5 py-1.5 text-sm font-medium transition-colors ${
      pathname === target
        ? 'text-navy font-semibold underline decoration-navy underline-offset-[6px]'
        : 'text-ink-muted hover:text-navy'
    }`;

  return (
    <header className="sticky top-0 z-50 border-t-[3px] border-t-navy border-b border-b-navy/15 bg-[#f8f7f3]/92 backdrop-blur-md">
      <div className="page-container grid h-[72px] grid-cols-[1fr_auto_1fr] items-center gap-5 md:h-[80px]">
        <div className="flex items-center gap-3">
          <button
            type="button"
            aria-label="Toggle navigation"
            aria-expanded={drawerOpen}
            aria-controls="mobile-nav-drawer"
            onClick={() => setDrawerOpen((prev) => !prev)}
            className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-[6px] border border-border bg-white text-ink transition-colors hover:border-navy md:hidden"
          >
            {drawerOpen ? (
              <X className="h-5 w-5 stroke-[1.5]" />
            ) : (
              <Menu className="h-5 w-5 stroke-[1.5]" />
            )}
          </button>
          <nav className="hidden items-center gap-7 md:flex" aria-label="Primary Left">
            <Link
              className={linkClass('/about')}
              to="/about"
              onMouseEnter={() => prefetchRoute('/about')}
              onFocus={() => prefetchRoute('/about')}
            >
              About
            </Link>
            <Link
              className={linkClass('/awards')}
              to="/awards"
              onMouseEnter={() => prefetchRoute('/awards')}
              onFocus={() => prefetchRoute('/awards')}
            >
              Awards
            </Link>
          </nav>
        </div>

        <div className="group/brand relative flex items-center justify-center">
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute top-1/2 -left-7 z-0 -translate-y-1/2 transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none sm:-left-9 ${
              brandPopped
                ? '-translate-x-1.5 -rotate-6 scale-100 opacity-100'
                : 'translate-x-6 translate-y-1 -rotate-12 scale-75 opacity-0 group-hover/brand:-translate-x-1.5 group-hover/brand:translate-y-0 group-hover/brand:-rotate-6 group-hover/brand:scale-100 group-hover/brand:opacity-100 group-focus-within/brand:-translate-x-1.5 group-focus-within/brand:translate-y-0 group-focus-within/brand:-rotate-6 group-focus-within/brand:scale-100 group-focus-within/brand:opacity-100'
            }`}
          >
            <MascotPose pose="wave-hello" className="h-9 w-auto sm:h-11" />
          </span>

          <Link
            to="/"
            onClick={triggerBrandPop}
            title="Ganesha Model United Nations Club ITB"
            className="brand-shine relative z-10 h-[64px] w-[64px] bg-[#f8f7f3] md:h-[74px] md:w-[74px]"
          >
            <BrandCrestImg
              alt="GMUNC ITB Crest"
              size="sm"
              priority={true}
              className="h-[61px] w-[61px] object-contain md:h-[70px] md:w-[70px]"
            />
          </Link>

          <span
            aria-hidden="true"
            className={`pointer-events-none absolute top-1/2 -right-7 z-0 -translate-y-1/2 transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none sm:-right-9 ${
              brandPopped
                ? 'translate-x-1.5 rotate-6 scale-100 opacity-100'
                : '-translate-x-6 translate-y-1 rotate-12 scale-75 opacity-0 group-hover/brand:translate-x-1.5 group-hover/brand:translate-y-0 group-hover/brand:rotate-6 group-hover/brand:scale-100 group-hover/brand:opacity-100 group-focus-within/brand:translate-x-1.5 group-focus-within/brand:translate-y-0 group-focus-within/brand:rotate-6 group-focus-within/brand:scale-100 group-focus-within/brand:opacity-100'
            }`}
          >
            <MascotPose pose="cheering" className="h-9 w-auto sm:h-11" />
          </span>
        </div>

        <div className="flex items-center justify-end gap-4 md:gap-6">
          <nav className="hidden items-center gap-7 md:flex" aria-label="Primary Right">
            <Link
              className={linkClass('/letters')}
              to="/letters"
              onMouseEnter={() => prefetchRoute('/letters')}
              onFocus={() => prefetchRoute('/letters')}
            >
              Letter Request
            </Link>
            <Link
              className={linkClass('/contact')}
              to="/contact"
              onMouseEnter={() => prefetchRoute('/contact')}
              onFocus={() => prefetchRoute('/contact')}
            >
              Contact Us
            </Link>
          </nav>

          {isAdmin ? (
            <div className="flex items-center gap-2">
              <Link
                to="/admin"
                aria-label="Admin Dashboard"
                onMouseEnter={() => prefetchRoute('/admin')}
                onFocus={() => prefetchRoute('/admin')}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-2 rounded-[6px] bg-navy px-3 text-[13px] font-semibold whitespace-nowrap text-cream transition-colors hover:bg-navy-hover md:min-h-[38px] md:px-4"
              >
                <LayoutDashboard className="h-4 w-4 stroke-[1.5]" />
                <span className="hidden md:inline">Dashboard</span>
              </Link>
              <button
                type="button"
                aria-label="Sign Out"
                onClick={() => void signOutAdmin()}
                className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-[6px] border border-border bg-white text-ink-muted transition-colors hover:border-navy hover:text-navy md:h-[38px] md:w-auto md:px-3"
                title="Sign out of Admin Dashboard"
              >
                <LogOut className="h-4 w-4 stroke-[1.5]" />
                <span className="sr-only md:not-sr-only md:ml-1.5 md:text-xs md:font-semibold">
                  Sign Out
                </span>
              </button>
            </div>
          ) : (
            <Link
              to="/admin"
              rel="nofollow"
              aria-label="Admin Login"
              onMouseEnter={() => prefetchRoute('/admin')}
              onFocus={() => prefetchRoute('/admin')}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-2 rounded-[6px] border border-border bg-surface/80 px-3 text-[13px] font-medium whitespace-nowrap text-ink transition-colors hover:border-navy hover:bg-white hover:text-navy md:min-h-[38px] md:px-4"
            >
              <Lock className="h-4 w-4 stroke-[1.5] text-ink-muted" />
              <span className="hidden md:inline">Admin Login</span>
            </Link>
          )}
        </div>
      </div>

      {drawerOpen && (
        <nav
          id="mobile-nav-drawer"
          aria-label="Mobile Navigation"
          className="border-t border-border bg-[#f8f7f3] px-5 pt-3 pb-4 md:hidden"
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
            rel="nofollow"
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
