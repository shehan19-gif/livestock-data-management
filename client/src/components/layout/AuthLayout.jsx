import React from 'react';
import logo from '../../assets/vet logo.png';
import './AuthLayout.css';

export default function AuthLayout({ children }) {
  return (
    <div className="auth-layout">
      {/* Left Panel - Branding (desktop only) */}
      <aside className="auth-layout__brand" aria-hidden="true">
        <div className="auth-layout__brand-content">
          <h1 className="auth-layout__title">
            Livestock Data Management System
          </h1>

          <p className="auth-layout__subtitle">
            Department of Animal Production and Health
          </p>

          <p className="auth-layout__description">
            A centralized platform for managing livestock records, animal health,
            breeding programs, and milk production across veterinary divisions
            in Sri Lanka.
          </p>

          {/* Logo image */}
          <img
            src={logo}
            alt="Department of Animal Production and Health logo"
            className="auth-layout__logo"
          />

          {/* Livestock silhouette illustration */}
          <div className="auth-layout__illustration">
            <svg
              width="280"
              height="120"
              viewBox="0 0 280 120"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              {/* Ground line */}
              <line
                x1="20"
                y1="105"
                x2="260"
                y2="105"
                stroke="rgba(255,255,255,0.15)"
                strokeWidth="1.5"
                strokeLinecap="round"
              />

              {/* Cow 1 */}
              <g opacity="0.5">
                <rect x="40" y="75" width="40" height="15" rx="4" fill="rgba(255,255,255,0.15)" />
                <rect x="48" y="60" width="24" height="18" rx="4" fill="rgba(255,255,255,0.12)" />
                <line x1="46" y1="90" x2="44" y2="103" stroke="rgba(255,255,255,0.15)" strokeWidth="2" strokeLinecap="round" />
                <line x1="54" y1="90" x2="52" y2="103" stroke="rgba(255,255,255,0.15)" strokeWidth="2" strokeLinecap="round" />
                <line x1="66" y1="90" x2="64" y2="103" stroke="rgba(255,255,255,0.15)" strokeWidth="2" strokeLinecap="round" />
                <line x1="74" y1="90" x2="72" y2="103" stroke="rgba(255,255,255,0.15)" strokeWidth="2" strokeLinecap="round" />
                <ellipse cx="56" cy="58" rx="5" ry="4" fill="rgba(255,255,255,0.12)" />
                <circle cx="60" cy="62" r="2" fill="rgba(255,255,255,0.08)" />
              </g>

              {/* Cow 2 */}
              <g opacity="0.35">
                <rect x="120" y="80" width="35" height="12" rx="3" fill="rgba(255,255,255,0.12)" />
                <rect x="127" y="68" width="20" height="14" rx="3" fill="rgba(255,255,255,0.1)" />
                <line x1="125" y1="92" x2="123" y2="103" stroke="rgba(255,255,255,0.12)" strokeWidth="2" strokeLinecap="round" />
                <line x1="132" y1="92" x2="130" y2="103" stroke="rgba(255,255,255,0.12)" strokeWidth="2" strokeLinecap="round" />
                <line x1="143" y1="92" x2="141" y2="103" stroke="rgba(255,255,255,0.12)" strokeWidth="2" strokeLinecap="round" />
                <line x1="150" y1="92" x2="148" y2="103" stroke="rgba(255,255,255,0.12)" strokeWidth="2" strokeLinecap="round" />
                <ellipse cx="135" cy="66" rx="4" ry="3" fill="rgba(255,255,255,0.1)" />
                <circle cx="138" cy="69" r="1.5" fill="rgba(255,255,255,0.06)" />
              </g>

              {/* Cow 3 */}
              <g opacity="0.25">
                <rect x="200" y="78" width="30" height="10" rx="3" fill="rgba(255,255,255,0.1)" />
                <rect x="206" y="66" width="18" height="14" rx="3" fill="rgba(255,255,255,0.08)" />
                <line x1="205" y1="88" x2="203" y2="103" stroke="rgba(255,255,255,0.1)" strokeWidth="2" strokeLinecap="round" />
                <line x1="212" y1="88" x2="210" y2="103" stroke="rgba(255,255,255,0.1)" strokeWidth="2" strokeLinecap="round" />
                <line x1="218" y1="88" x2="216" y2="103" stroke="rgba(255,255,255,0.1)" strokeWidth="2" strokeLinecap="round" />
                <line x1="225" y1="88" x2="223" y2="103" stroke="rgba(255,255,255,0.1)" strokeWidth="2" strokeLinecap="round" />
                <ellipse cx="214" cy="64" rx="3.5" ry="3" fill="rgba(255,255,255,0.08)" />
              </g>

              {/* Small bird-like accent */}
              <path
                d="M30 20 Q 40 15 50 20 Q 45 30 35 28 Z"
                fill="rgba(255,255,255,0.05)"
              />
            </svg>
          </div>
        </div>
      </aside>

      {/* Right Panel - Form */}
      <main className="auth-layout__form">
        {children}
      </main>
    </div>
  );
}