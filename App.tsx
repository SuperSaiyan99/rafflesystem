import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import { AdminPanel } from './components/AdminPanel';
import { LiveDisplay } from './components/LiveDisplay';
import { PrizeSelection } from './components/PrizeSelection';
import { SpinPage } from './components/SpinPage';
import { WinnerReveal } from './components/WinnerReveal';

import { WinnersList } from './components/WinnersList';

const AppContent: React.FC = () => {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 overflow-hidden relative selection:bg-amber-500 selection:text-white">
      {/* Background Elements */}
      <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] rounded-full bg-blue-900/20 blur-[100px]" />
        <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] rounded-full bg-amber-900/20 blur-[100px]" />
      </div>

      <div className="relative z-10 h-screen overflow-auto">
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<LiveDisplay />} />
            <Route path="/admin" element={<AdminPanel />} />
            <Route path="/prizes" element={<PrizeSelection />} />
            <Route path="/spin" element={<SpinPage />} />
            <Route path="/winner" element={<WinnerReveal />} />
            <Route path="/winners" element={<WinnersList />} />
          </Routes>
        </BrowserRouter>
      </div>
    </div>
  );
};

const App: React.FC = () => {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
};

export default App;
