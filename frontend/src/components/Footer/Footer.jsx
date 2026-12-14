import React from 'react';
import { Link } from 'react-router-dom';
import { MapPinIcon, PhoneIcon, MailIcon } from 'lucide-react';

export default function Footer() {
  const scrollToSection = (e, id) => {
    const el = document.getElementById(id);
    if (el) {
      e.preventDefault();
      el.scrollIntoView({ behavior: 'smooth' });
      window.history.pushState(null, '', `#${id}`);
    }
  };

  return (
    <footer className="w-full bg-[#061638] dark:bg-[#07090e] text-white border-t border-white/10 font-sans">
      <div className="h-1 w-full bg-gradient-to-r from-[#009e91] via-[#00c5b5] to-[#38bdf8]" />

      <div className="mx-auto max-w-7xl px-6 py-10 lg:px-10 lg:py-12">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
          <div className="space-y-3">
            <div>
              <h2 className="text-lg font-black tracking-wide text-white">
                PYDAH<span className="text-[#00c5b5]">SOFT</span>
              </h2>
              <p className="text-[10px] font-bold tracking-[0.22em] uppercase text-[#19d6c6]">
                Workspace Platform
              </p>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed max-w-xs">
              Unified project lifecycle, team task execution, live time tracking, and performance analytics.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
              Navigation
            </h3>
            <ul className="space-y-2 text-xs text-slate-300">
              <li>
                <a
                  href="#home"
                  onClick={(e) => scrollToSection(e, 'home')}
                  className="hover:text-[#19d6c6] transition-colors"
                >
                  Home
                </a>
              </li>
              <li>
                <a
                  href="#platform"
                  onClick={(e) => scrollToSection(e, 'platform')}
                  className="hover:text-[#19d6c6] transition-colors"
                >
                  Architecture
                </a>
              </li>
              <li>
                <a
                  href="#modules"
                  onClick={(e) => scrollToSection(e, 'modules')}
                  className="hover:text-[#19d6c6] transition-colors"
                >
                  Workspace Modules
                </a>
              </li>
              <li>
                <Link to="/login" className="hover:text-[#19d6c6] transition-colors">
                  Workspace Sign In
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
              Contact
            </h3>
            <ul className="space-y-2.5 text-xs text-slate-300">
              <li className="flex items-start gap-2.5">
                <MapPinIcon className="size-3.5 text-[#00c5b5] shrink-0 mt-0.5" />
                <span className="leading-relaxed">
                  Kakinada - Yanam Road, Patavala, Kakinada District, AP 533461
                </span>
              </li>
              <li className="flex items-center gap-2.5">
                <PhoneIcon className="size-3.5 text-[#00c5b5] shrink-0" />
                <a href="tel:+919951354444" className="hover:text-[#19d6c6] transition-colors">
                  +91 9951354444
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <MailIcon className="size-3.5 text-[#00c5b5] shrink-0" />
                <a href="mailto:team@pydahsoft.in" className="hover:text-[#19d6c6] transition-colors">
                  team@pydahsoft.in
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 pt-5 border-t border-white/10 text-center">
          <p className="text-xs text-slate-400">
            © 2026 PydahSoft Private Limited. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
