import React from 'react';
import { useApp } from '../context/AppContext';
import { StandbyView } from './StandbyView';
import { Button } from './ui/Button';
import { Settings } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export const LiveDisplay: React.FC = () => {
  const { state } = useApp();
  const navigate = useNavigate();

  return (
    <div className="relative w-full h-full">
      <StandbyView />
      <div className="absolute bottom-8 right-8 z-50">
        <Button size="xl" className="shadow-2xl animate-pulse" onClick={() => navigate('/prizes')}>
          START RAFFLE
        </Button>
      </div>
      <div className="absolute top-4 right-4 z-50">
        <Button variant="ghost" onClick={() => navigate('/admin')}>
          <Settings className="w-6 h-6" />
        </Button>
      </div>
    </div>
  );
};