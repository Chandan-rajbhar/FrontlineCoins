import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { DeviceFrame } from '../components/layout/DeviceFrame';
import { AppShell } from '../components/layout/AppShell';
import logoImg from '../assets/frontline-crest.png';

interface LayoutProps {
  children: React.ReactNode;
}

export const Layout: React.FC<LayoutProps> = ({ children }) => {
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const isWebQuoteScreen =
    pathname === '/coin/quote' || pathname.startsWith('/coin/quote/');

  if (isWebQuoteScreen) {
    return (
      <div className="w-full h-[100dvh] flex flex-col bg-[#F4F3EA] text-[#1B1C16] overflow-hidden">
        {/* Clean Full-Width Website Header */}
        <header className="w-full bg-white border-b border-[#D9DCC8] shrink-0 z-30 select-none">
          <div className="w-full max-w-[1040px] mx-auto h-[68px] px-[16px] sm:px-[24px] flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="flex items-center gap-[10px] text-left cursor-pointer group focus:outline-none"
              aria-label="Frontline Coins Home"
            >
              <img
                src={logoImg}
                alt="Frontline Coins USA Logo"
                className="w-[40px] h-[46px] object-contain shrink-0 drop-shadow-[0_1px_2px_rgba(0,0,0,0.12)] group-hover:scale-105 transition-transform"
              />
              <div className="flex flex-col">
                <span className="font-display font-bold text-[16px] leading-[19px] uppercase tracking-[0.04em] text-[#1B1C16] group-hover:text-[#4A5A1E] transition-colors">
                  Frontline Coins
                </span>
                <span className="font-sans text-[11px] leading-[14px] text-[#5E6350]">
                  Law enforcement owned · Custom Challenge Coins
                </span>
              </div>
            </button>

            <div className="hidden sm:inline-flex items-center gap-[6px] px-[12px] py-[6px] rounded-[6px] bg-[#E7ECD2] border border-[#C9CDB4] text-[#3D4C11] font-sans text-[12px] font-medium">
              <ShieldCheck className="w-[15px] h-[15px] text-[#4A5A1E]" />
              <span>Free AI Concept · No Mold Fees · 24h Artist Proof</span>
            </div>
          </div>
        </header>

        {/* Scrollable Website Viewport */}
        <main className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden w-full">
          <div className="w-full max-w-[1040px] mx-auto flex flex-col min-h-full sm:px-[24px] sm:pt-[16px]">
            {children}
          </div>
        </main>
      </div>
    );
  }

  const isQuoteScreen = pathname === '/quote' || pathname.startsWith('/quote/');

  return (
    <DeviceFrame>
      <AppShell showBottomBar={!isQuoteScreen}>
        {children}
      </AppShell>
    </DeviceFrame>
  );
};
