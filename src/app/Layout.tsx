import React from 'react';
import { useLocation } from 'react-router-dom';
import { DeviceFrame } from '../components/layout/DeviceFrame';
import { AppShell } from '../components/layout/AppShell';

interface LayoutProps {
  children: React.ReactNode;
}

export const Layout: React.FC<LayoutProps> = ({ children }) => {
  const { pathname } = useLocation();
  const isQuoteScreen = pathname === '/quote' || pathname.startsWith('/quote/');

  return (
    <DeviceFrame>
      <AppShell showBottomBar={!isQuoteScreen}>
        {children}
      </AppShell>
    </DeviceFrame>
  );
};
