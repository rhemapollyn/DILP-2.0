import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";

import { tracks } from "../../data/landing";
import type { TrackId } from "../../types/landing";
import { CedarsLogo } from "../common/Logo";

interface SiteFooterProps {
  onSelectTrack: (track: TrackId) => void;
  onLegal: () => void;
}

export function SiteFooter({ onSelectTrack, onLegal }: SiteFooterProps) {
  return (
    <footer className="site-footer">
      <div className="landing__container site-footer__grid">
        <div className="site-footer__brand">
          <img
            className="site-footer__mark"
            src="/brand/dilp-mark.png"
            alt="DILP — Digital Innovation and Leadership Program"
          />
          <p>
            A community-based digital academy in Bonny Island, built to help early-career
            talent learn, build and lead.
          </p>
          <CedarsLogo />
        </div>

        <div className="site-footer__col">
          <h3>Tracks</h3>
          <ul>
            {tracks.map((track) => (
              <li key={track.id}>
                <button type="button" onClick={() => onSelectTrack(track.id)}>
                  {track.name}
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="site-footer__col">
          <h3>Programme</h3>
          <ul>
            <li>
              <a href="#how-it-works">How It Works</a>
            </li>
            <li>
              <a href="#community">Learning Centre</a>
            </li>
            <li>
              <a href="#tracks">Impact</a>
            </li>
          </ul>
        </div>

        <div className="site-footer__col">
          <h3>Legal</h3>
          <ul>
            <li>
              <button type="button" onClick={onLegal}>
                Privacy Policy
              </button>
            </li>
            <li>
              <button type="button" onClick={onLegal}>
                Terms of Use
              </button>
            </li>
            <li>
              <Link to="/admin/login">Administrator Login</Link>
            </li>
          </ul>
        </div>

        <div className="site-footer__col site-footer__contact">
          <h3>Contact</h3>
          <a className="site-footer__email" href="mailto:hello@cedarsprohub.com">
            <ArrowUpRight size={17} aria-hidden="true" />
            hello@cedarsprohub.com
          </a>
          <h3 className="site-footer__label">Programme location</h3>
          <p>Bonny Island, Rivers State, Nigeria</p>
        </div>
      </div>

      <div className="landing__container site-footer__bottom">
        <span>© 2026 DILP · Cedars Productivity Centre</span>
        <span>Proposal prototype · not an official DILP service</span>
      </div>
    </footer>
  );
}
