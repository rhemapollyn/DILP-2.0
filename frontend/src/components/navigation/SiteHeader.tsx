import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Menu, X } from "lucide-react";

import { navLinks } from "../../data/landing";
import { Button, IconButton } from "../common/Button";

interface SiteHeaderProps {
  onGetStarted: () => void;
  onSignIn: () => void;
}

export function SiteHeader({ onGetStarted, onSignIn }: SiteHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [menuOpen]);

  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="site-header">
      <div className="landing__container site-header__inner">
        <a className="site-brand" href="#top" aria-label="DILP home">
          <img
            className="site-brand__mark"
            src="/brand/dilp-mark.png"
            alt="DILP — Digital Innovation and Leadership Program"
          />
          <span className="site-brand__divider" aria-hidden="true" />
          <img
            className="site-brand__cedars"
            src="/brand/cedars-logo.png"
            alt="Cedars Productivity Centre"
          />
        </a>

        <nav className="site-nav" aria-label="Primary">
          {navLinks.map((link) => (
            <a key={link.href} className="site-nav__link" href={link.href}>
              {link.label}
            </a>
          ))}
        </nav>

        <div className="site-header__actions">
          <Link className="site-header__admin" to="/admin/login">
            Admin Login
          </Link>
          <Button variant="secondary" shape="pill" size="sm" onClick={onSignIn}>
            Sign In
          </Button>
          <Button shape="pill" size="sm" onClick={onGetStarted}>
            Get Started
          </Button>
        </div>

        <IconButton
          label={menuOpen ? "Close menu" : "Open menu"}
          className="site-header__toggle"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? <X size={20} /> : <Menu size={20} />}
        </IconButton>
      </div>

      {menuOpen && (
        <div className="site-mobile">
          <nav className="site-mobile__nav" aria-label="Mobile">
            {navLinks.map((link) => (
              <a
                key={link.href}
                className="site-mobile__link"
                href={link.href}
                onClick={closeMenu}
              >
                {link.label}
              </a>
            ))}
          </nav>
          <div className="site-mobile__actions">
            <Link className="site-header__admin" to="/admin/login" onClick={closeMenu}>
              Admin Login
            </Link>
            <Button
              variant="secondary"
              shape="pill"
              block
              onClick={() => {
                closeMenu();
                onSignIn();
              }}
            >
              Sign In
            </Button>
            <Button
              shape="pill"
              block
              onClick={() => {
                closeMenu();
                onGetStarted();
              }}
            >
              Get Started
            </Button>
          </div>
        </div>
      )}
    </header>
  );
}
