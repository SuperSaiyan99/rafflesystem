import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  Trash2,
  Plus,
  Upload,
  Database,
  Settings,
  RefreshCw,
  LogOut,
  Edit2,
  Check,
  X,
  ArrowLeft,
  Trophy,
  Star,
  Sparkles,
  Gift,
  Crown,
  Award,
  Layers,
  FileSpreadsheet,
  Download,
  Users,
  Tag
} from 'lucide-react';
import { Button } from './ui/Button';
import { v4 as uuidv4 } from 'uuid';
import { AppStage, Prize, Category, CategoryRepeatType } from '../types';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { exportWinnersToCsv } from '../utils/exportCsv';

export const AdminPanel: React.FC = () => {
  const { state, dispatch } = useApp();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'participants' | 'categories' | 'prizes' | 'settings'>('participants');

  // Bulk Upload Progress State
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadCurrent, setUploadCurrent] = useState(0);
  const [uploadTotal, setUploadTotal] = useState(0);
  const [isUploadComplete, setIsUploadComplete] = useState(false);
  const cancelUploadRef = React.useRef(false);

  // Participant Form State
  const [nameInput, setNameInput] = useState('');
  const [batchInput, setBatchInput] = useState('');
  const [ticketInput, setTicketInput] = useState('');
  const [deptInput, setDeptInput] = useState('');
  const [bulkInput, setBulkInput] = useState('');
  const [bulkMode, setBulkMode] = useState(false);

  // Category Form State
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [catRepeatType, setCatRepeatType] = useState<CategoryRepeatType>('ONCE_PER_EVENT');
  const [catSkipBatch, setCatSkipBatch] = useState(false);
  const [catBadgeColor, setCatBadgeColor] = useState('#f59e0b');
  const [catIcon, setCatIcon] = useState('Trophy');
  const [editingCatId, setEditingCatId] = useState<string | null>(null);

  // Prize Form State
  const [prizeName, setPrizeName] = useState('');
  const [prizeImage, setPrizeImage] = useState<string | undefined>(undefined);
  const [prizeCategoryId, setPrizeCategoryId] = useState<string>('');
  const [prizeQuantity, setPrizeQuantity] = useState(1);
  const [editingPrizeId, setEditingPrizeId] = useState<string | null>(null);

  // Error Banner State
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const showError = (msg: string) => {
    setErrorBanner(msg);
    setTimeout(() => setErrorBanner(null), 6000);
  };

  const dispatchSafe = async (action: Parameters<typeof dispatch>[0]) => {
    try {
      await dispatch(action);
    } catch (err: any) {
      const rawMsg = err?.message || 'An error occurred. Please try again.';
      const msg = rawMsg.replace(/^API Error \d+: /, '');
      showError(msg);
    }
  };

  // Pagination State
  const ITEMS_PER_PAGE = 10;
  const [participantPage, setParticipantPage] = useState(1);
  const [prizePage, setPrizePage] = useState(1);

  React.useEffect(() => {
    setParticipantPage(1);
    setPrizePage(1);
  }, [activeTab]);

  // Set default category ID when categories load
  React.useEffect(() => {
    if (state.categories.length > 0 && !prizeCategoryId) {
      setPrizeCategoryId(state.categories[0].id);
    }
  }, [state.categories, prizeCategoryId]);

  const PaginationUI = ({ current, total, onPageChange }: { current: number, total: number, onPageChange: (p: number) => void }) => {
    const totalPages = Math.ceil(total / ITEMS_PER_PAGE);
    if (totalPages <= 1) return null;

    return (
      <div className="flex items-center justify-center gap-4 mt-4 py-4 border-t border-slate-700/50 bg-slate-800/30">
        <Button
          variant="ghost"
          size="sm"
          disabled={current === 1}
          onClick={() => onPageChange(current - 1)}
        >
          <ArrowLeft size={14} className="mr-1" /> Previous
        </Button>
        <span className="text-xs font-mono text-slate-400">
          Page <span className="text-amber-500 font-bold">{current}</span> of {totalPages}
        </span>
        <Button
          variant="ghost"
          size="sm"
          disabled={current === totalPages}
          onClick={() => onPageChange(current + 1)}
        >
          Next <ArrowLeft size={14} className="ml-1 rotate-180" />
        </Button>
      </div>
    );
  };

  // --- Participant Handlers ---

  const handleAddParticipant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (nameInput && batchInput) {
      await dispatchSafe({
        type: 'ADD_PARTICIPANT',
        payload: {
          id: uuidv4(),
          name: nameInput.trim(),
          batch: batchInput.trim(),
          ticketNumber: ticketInput.trim() || undefined,
          department: deptInput.trim() || undefined,
          hasWon: false
        }
      });
      setNameInput('');
      setTicketInput('');
      setDeptInput('');
    }
  };

  const handleBulkAddParticipants = () => {
    const lines = bulkInput.split('\n').filter(l => l.trim());
    let malformed = 0;

    const existingKeys = new Set(
      state.participants.map(p => `${p.name.toLowerCase()}|${p.batch.toLowerCase()}`)
    );

    const newParticipants = lines.map(line => {
      const parts = line.split(',').map(s => s.trim());
      if (parts.length < 2 || !parts[0] || !parts[1]) {
        malformed++;
        return null;
      }
      const name = parts[0];
      const batch = parts[1];
      const ticketNumber = parts[2] || undefined;
      const department = parts[3] || undefined;

      const key = `${name.toLowerCase()}|${batch.toLowerCase()}`;
      if (existingKeys.has(key)) {
        malformed++;
        return null;
      }
      existingKeys.add(key);
      return { id: uuidv4(), name, batch, ticketNumber, department, hasWon: false };
    }).filter(Boolean) as any[];

    if (newParticipants.length > 0) {
      dispatchSafe({ type: 'BULK_ADD_PARTICIPANTS', payload: newParticipants });
      setBulkInput('');
      let msg = `Added ${newParticipants.length} alumnus entries.`;
      if (malformed > 0) msg += ` Skipped ${malformed} duplicate or invalid lines.`;
      alert(msg);
    } else {
      alert('No valid alumni entries found. Format: Name, Batch Year, Optional Ticket#, Optional Department');
    }
  };

  // --- Category Handlers ---

  const handleCategorySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) return;

    if (editingCatId) {
      await dispatchSafe({
        type: 'UPDATE_CATEGORY',
        payload: {
          id: editingCatId,
          name: catName.trim(),
          description: catDesc.trim() || undefined,
          repeatType: catRepeatType,
          skipBatchStep: catSkipBatch,
          badgeColor: catBadgeColor,
          icon: catIcon,
          displayOrder: state.categories.find(c => c.id === editingCatId)?.displayOrder || 0
        }
      });
      setEditingCatId(null);
    } else {
      await dispatchSafe({
        type: 'ADD_CATEGORY',
        payload: {
          id: `cat-${Date.now()}`,
          name: catName.trim(),
          description: catDesc.trim() || undefined,
          repeatType: catRepeatType,
          skipBatchStep: catSkipBatch,
          badgeColor: catBadgeColor,
          icon: catIcon,
          displayOrder: state.categories.length + 1
        }
      });
    }

    setCatName('');
    setCatDesc('');
    setCatRepeatType('ONCE_PER_EVENT');
    setCatSkipBatch(false);
    setCatBadgeColor('#f59e0b');
    setCatIcon('Trophy');
  };

  const startEditCategory = (cat: Category) => {
    setEditingCatId(cat.id);
    setCatName(cat.name);
    setCatDesc(cat.description || '');
    setCatRepeatType(cat.repeatType);
    setCatSkipBatch(cat.skipBatchStep);
    setCatBadgeColor(cat.badgeColor || '#f59e0b');
    setCatIcon(cat.icon || 'Trophy');
  };

  const cancelEditCategory = () => {
    setEditingCatId(null);
    setCatName('');
    setCatDesc('');
    setCatRepeatType('ONCE_PER_EVENT');
    setCatSkipBatch(false);
    setCatBadgeColor('#f59e0b');
    setCatIcon('Trophy');
  };

  // --- Prize Handlers ---

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>, setter: (val: string) => void) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          let width = img.width;
          let height = img.height;
          const MAX_WIDTH = 800;
          const MAX_HEIGHT = 800;

          if (width > height) {
            if (width > MAX_WIDTH) {
              height *= MAX_WIDTH / width;
              width = MAX_WIDTH;
            }
          } else {
            if (height > MAX_HEIGHT) {
              width *= MAX_HEIGHT / height;
              height = MAX_HEIGHT;
            }
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx?.drawImage(img, 0, 0, width, height);
          const compressed = canvas.toDataURL('image/jpeg', 0.6);
          setter(compressed);
        };
        img.src = reader.result as string;
      };
      reader.readAsDataURL(file);
    }
  };

  const handlePrizeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prizeName.trim()) return;

    const selectedCategory = state.categories.find(c => c.id === prizeCategoryId);
    const catNameFinal = selectedCategory ? selectedCategory.name : 'Major Prize';

    if (editingPrizeId) {
      const existing = state.prizes.find(p => p.id === editingPrizeId);
      if (existing) {
        await dispatchSafe({
          type: 'UPDATE_PRIZE',
          payload: {
            ...existing,
            name: prizeName.trim(),
            categoryId: prizeCategoryId || undefined,
            categoryName: catNameFinal,
            image: prizeImage
          }
        });
      }
      setEditingPrizeId(null);
    } else {
      if (prizeQuantity > 1) {
        setIsUploading(true);
        setIsUploadComplete(false);
        setUploadProgress(0);
        setUploadCurrent(0);
        setUploadTotal(prizeQuantity);
        cancelUploadRef.current = false;

        const newPrizes = Array.from({ length: prizeQuantity }).map((_, i) => ({
          id: uuidv4(),
          name: `${prizeName.trim()} #${i + 1}`,
          categoryId: prizeCategoryId || undefined,
          categoryName: catNameFinal,
          image: prizeImage,
          isAwarded: false,
          cycle: 1
        }));

        const chunkSize = Math.max(1, Math.floor(newPrizes.length * 0.1));
        for (let i = 0; i < newPrizes.length; i += chunkSize) {
          if (cancelUploadRef.current) break;
          const chunk = newPrizes.slice(i, i + chunkSize);
          await dispatchSafe({ type: 'BULK_ADD_PRIZES', payload: chunk });
          const currentCount = Math.min(i + chunkSize, newPrizes.length);
          setUploadCurrent(currentCount);
          setUploadProgress(Math.round((currentCount / newPrizes.length) * 100));
        }
        setIsUploadComplete(true);
      } else {
        await dispatchSafe({
          type: 'ADD_PRIZE',
          payload: {
            id: uuidv4(),
            name: prizeName.trim(),
            categoryId: prizeCategoryId || undefined,
            categoryName: catNameFinal,
            image: prizeImage,
            isAwarded: false,
            cycle: 1
          }
        });
      }
    }

    setPrizeName('');
    setPrizeImage(undefined);
    setPrizeQuantity(1);
  };

  const startEditPrize = (prize: Prize) => {
    setEditingPrizeId(prize.id);
    setPrizeName(prize.name);
    setPrizeImage(prize.image);
    setPrizeCategoryId(prize.categoryId || (state.categories[0]?.id || ''));
  };

  const cancelEditPrize = () => {
    setEditingPrizeId(null);
    setPrizeName('');
    setPrizeImage(undefined);
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    handleImageUpload(e, (val) => dispatchSafe({ type: 'SET_EVENT_LOGO', payload: val }));
  };

  const uniqueBatches = Array.from(new Set(state.participants.map(p => p.batch))).sort();

  return (
    <div className="min-h-screen p-6 bg-slate-900 text-slate-100 flex flex-col gap-6 max-w-7xl mx-auto">
      {/* Error Banner */}
      {errorBanner && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[200] bg-red-900 border border-red-600 text-red-100 px-6 py-3 rounded-xl shadow-2xl flex items-center gap-3 text-sm font-medium max-w-lg w-full">
          <span className="text-red-400">⚠</span>
          {errorBanner}
        </div>
      )}

      {/* Header */}
      <header className="flex justify-between items-center bg-slate-800/50 p-4 rounded-xl border border-slate-700">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Settings className="text-amber-500" />
          Alumni Raffle Control Center
        </h1>
        <div className="flex gap-2">
          <Button variant="secondary" size="sm" onClick={() => exportWinnersToCsv(state.prizes, state.participants)}>
            <Download size={14} className="mr-1" /> Export Winners (CSV)
          </Button>
          <Button variant="primary" onClick={() => navigate('/prizes')}>
            Go to Prize Pool
          </Button>
        </div>
      </header>

      {/* Navigation Tabs */}
      <div className="flex border-b border-slate-700 gap-2">
        <button
          onClick={() => setActiveTab('participants')}
          className={`pb-3 px-4 flex items-center gap-2 font-medium transition-colors border-b-2 ${
            activeTab === 'participants' ? 'border-amber-500 text-amber-500' : 'border-transparent text-slate-400 hover:text-white'
          }`}
        >
          <Users size={16} /> Alumni Roster ({state.participants.length})
        </button>

        <button
          onClick={() => setActiveTab('categories')}
          className={`pb-3 px-4 flex items-center gap-2 font-medium transition-colors border-b-2 ${
            activeTab === 'categories' ? 'border-amber-500 text-amber-500' : 'border-transparent text-slate-400 hover:text-white'
          }`}
        >
          <Layers size={16} /> Category Manager ({state.categories.length})
        </button>

        <button
          onClick={() => setActiveTab('prizes')}
          className={`pb-3 px-4 flex items-center gap-2 font-medium transition-colors border-b-2 ${
            activeTab === 'prizes' ? 'border-amber-500 text-amber-500' : 'border-transparent text-slate-400 hover:text-white'
          }`}
        >
          <Trophy size={16} /> Prize Catalog ({state.prizes.length})
        </button>

        <button
          onClick={() => setActiveTab('settings')}
          className={`pb-3 px-4 flex items-center gap-2 font-medium transition-colors border-b-2 ${
            activeTab === 'settings' ? 'border-amber-500 text-amber-500' : 'border-transparent text-slate-400 hover:text-white'
          }`}
        >
          <Settings size={16} /> Event & Repeat Rules
        </button>
      </div>

      {/* Main Tab Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 flex-1">

        {/* Left Col: Form Panel */}
        <div className="lg:col-span-1 bg-slate-800/50 p-6 rounded-xl border border-slate-700 flex flex-col justify-between">
          <div>
            {/* --- PARTICIPANTS TAB --- */}
            {activeTab === 'participants' && (
              <>
                <div className="flex justify-between items-center mb-4">
                  <h2 className="text-xl font-semibold">Add Alumnus</h2>
                  <Button variant="ghost" size="sm" onClick={() => setBulkMode(!bulkMode)}>
                    {bulkMode ? 'Single Entry' : 'Bulk CSV Paste'}
                  </Button>
                </div>

                {bulkMode ? (
                  <div className="space-y-4">
                    <p className="text-xs text-slate-400">
                      Paste alumni lines: <br />
                      <code className="text-amber-400">Name, Batch Year, Optional Ticket#, Optional Department</code>
                    </p>
                    <textarea
                      value={bulkInput}
                      onChange={(e) => setBulkInput(e.target.value)}
                      placeholder="Juan Dela Cruz, 2010, T-101, College of Engineering&#10;Maria Santos, 2015, T-102, College of Nursing"
                      className="w-full h-48 bg-slate-900 border border-slate-700 rounded-lg p-3 text-sm focus:outline-none focus:border-amber-500 font-mono"
                    />
                    <Button onClick={handleBulkAddParticipants} className="w-full">
                      <Plus size={16} className="mr-2" /> Upload Alumni
                    </Button>
                  </div>
                ) : (
                  <form onSubmit={handleAddParticipant} className="space-y-4">
                    <div>
                      <label className="block text-sm text-slate-400 mb-1">Full Name *</label>
                      <input
                        type="text"
                        value={nameInput}
                        onChange={(e) => setNameInput(e.target.value)}
                        placeholder="e.g. John Doe"
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-sm focus:outline-none focus:border-amber-500"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-sm text-slate-400 mb-1">Batch Year *</label>
                      <input
                        type="text"
                        value={batchInput}
                        onChange={(e) => setBatchInput(e.target.value)}
                        placeholder="e.g. 2012"
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-sm focus:outline-none focus:border-amber-500"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-sm text-slate-400 mb-1">Ticket Number (Optional)</label>
                      <input
                        type="text"
                        value={ticketInput}
                        onChange={(e) => setTicketInput(e.target.value)}
                        placeholder="e.g. TKT-0842"
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-sm focus:outline-none focus:border-amber-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm text-slate-400 mb-1">College / Department (Optional)</label>
                      <input
                        type="text"
                        value={deptInput}
                        onChange={(e) => setDeptInput(e.target.value)}
                        placeholder="e.g. Engineering, Nursing, Business"
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-sm focus:outline-none focus:border-amber-500"
                      />
                    </div>
                    <Button type="submit" className="w-full">
                      <Plus size={16} className="mr-2" /> Add Alumnus
                    </Button>
                  </form>
                )}
              </>
            )}

            {/* --- CATEGORIES TAB --- */}
            {activeTab === 'categories' && (
              <>
                <h2 className="text-xl font-semibold mb-4">
                  {editingCatId ? 'Edit Prize Category' : 'Create Prize Category'}
                </h2>
                <form onSubmit={handleCategorySubmit} className="space-y-4">
                  <div>
                    <label className="block text-sm text-slate-400 mb-1">Category Title *</label>
                    <input
                      type="text"
                      value={catName}
                      onChange={(e) => setCatName(e.target.value)}
                      placeholder="e.g. Diamond Sponsor Grand Draw"
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-sm focus:outline-none focus:border-amber-500"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm text-slate-400 mb-1">Description (Optional)</label>
                    <input
                      type="text"
                      value={catDesc}
                      onChange={(e) => setCatDesc(e.target.value)}
                      placeholder="e.g. Major prizes sponsored by alumni batches"
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-sm focus:outline-none focus:border-amber-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm text-slate-400 mb-1">Repeat Win Policy *</label>
                    <select
                      value={catRepeatType}
                      onChange={(e) => setCatRepeatType(e.target.value as CategoryRepeatType)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-sm focus:outline-none focus:border-amber-500"
                    >
                      <option value="ONCE_PER_EVENT">Once Per Event (Winner cannot win again)</option>
                      <option value="ONCE_PER_CYCLE">Once Per Cycle (Re-enabled on Second Chance)</option>
                      <option value="UNLIMITED">Unlimited Draws (Can win multiple times)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm text-slate-400 mb-1">Reel Spin Mode *</label>
                    <select
                      value={catSkipBatch ? 'DIRECT' : 'TWO_PHASE'}
                      onChange={(e) => setCatSkipBatch(e.target.value === 'DIRECT')}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-sm focus:outline-none focus:border-amber-500"
                    >
                      <option value="TWO_PHASE">Two-Phase Draw (Batch Year &rarr; Alumnus Name)</option>
                      <option value="DIRECT">Direct Draw (Single Alumnus Name Spin)</option>
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-sm text-slate-400 mb-1">Badge Accent</label>
                      <div className="flex items-center gap-2 bg-slate-900 border border-slate-700 rounded-lg p-2">
                        <input
                          type="color"
                          value={catBadgeColor}
                          onChange={(e) => setCatBadgeColor(e.target.value)}
                          className="w-8 h-8 rounded border-none bg-transparent cursor-pointer"
                        />
                        <span className="text-xs font-mono">{catBadgeColor}</span>
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm text-slate-400 mb-1">Icon</label>
                      <select
                        value={catIcon}
                        onChange={(e) => setCatIcon(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-sm focus:outline-none focus:border-amber-500"
                      >
                        <option value="Trophy">Trophy</option>
                        <option value="Star">Star</option>
                        <option value="Sparkles">Sparkles</option>
                        <option value="Gift">Gift</option>
                        <option value="Crown">Crown</option>
                        <option value="Award">Award</option>
                      </select>
                    </div>
                  </div>

                  <div className="flex gap-2 pt-2">
                    <Button type="submit" className="flex-1">
                      {editingCatId ? <Check size={16} className="mr-1" /> : <Plus size={16} className="mr-1" />}
                      {editingCatId ? 'Update Category' : 'Save Category'}
                    </Button>
                    {editingCatId && (
                      <Button type="button" variant="secondary" onClick={cancelEditCategory}>
                        <X size={16} />
                      </Button>
                    )}
                  </div>
                </form>
              </>
            )}

            {/* --- PRIZES TAB --- */}
            {activeTab === 'prizes' && (
              <>
                <h2 className="text-xl font-semibold mb-4">{editingPrizeId ? 'Edit Prize' : 'Add Prize'}</h2>
                <form onSubmit={handlePrizeSubmit} className="space-y-4">
                  <div>
                    <label className="block text-sm text-slate-400 mb-1">Prize Title *</label>
                    <input
                      type="text"
                      value={prizeName}
                      onChange={(e) => setPrizeName(e.target.value)}
                      placeholder="e.g. Smart 4K TV"
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-sm focus:outline-none focus:border-amber-500"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm text-slate-400 mb-1">Category *</label>
                    <select
                      value={prizeCategoryId}
                      onChange={(e) => setPrizeCategoryId(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-sm focus:outline-none focus:border-amber-500"
                      required
                    >
                      {state.categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} ({c.repeatType === 'UNLIMITED' ? 'Unlimited' : c.repeatType === 'ONCE_PER_CYCLE' ? '1x/Cycle' : '1x/Event'})
                        </option>
                      ))}
                    </select>
                  </div>

                  {!editingPrizeId && (
                    <div>
                      <label className="block text-sm text-slate-400 mb-1">Quantity</label>
                      <input
                        type="number"
                        min="1"
                        max="500"
                        value={prizeQuantity}
                        onChange={(e) => setPrizeQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-sm focus:outline-none focus:border-amber-500 font-mono"
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-sm text-slate-400 mb-1">Prize Image</label>
                    <div className="relative border-2 border-dashed border-slate-600 rounded-lg p-4 hover:bg-slate-800/50 transition-colors text-center cursor-pointer">
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleImageUpload(e, setPrizeImage)}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                      />
                      {prizeImage ? (
                        <img src={prizeImage} alt="Preview" className="h-28 mx-auto object-contain rounded" />
                      ) : (
                        <div className="flex flex-col items-center text-slate-400 py-3">
                          <Upload size={20} className="mb-1" />
                          <span className="text-xs">Click to Upload Prize Photo</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <Button type="submit" className="flex-1">
                      {editingPrizeId ? <Check size={16} className="mr-1" /> : <Plus size={16} className="mr-1" />}
                      {editingPrizeId ? 'Update Prize' : 'Add Prize to Catalog'}
                    </Button>
                    {editingPrizeId && (
                      <Button type="button" variant="secondary" onClick={cancelEditPrize}>
                        <X size={16} />
                      </Button>
                    )}
                  </div>
                </form>
              </>
            )}

            {/* --- SETTINGS TAB --- */}
            {activeTab === 'settings' && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-xl font-semibold mb-2 flex items-center gap-2">
                    <Trophy className="text-amber-500 w-5 h-5" />
                    Special Repeat Policy
                  </h2>
                  <p className="text-xs text-slate-400 mb-3">
                    Default rule for prizes without custom category rules.
                  </p>
                  <div className="space-y-2">
                    {[
                      { mode: 'STRICT_ONE_WIN_TOTAL' as const, title: 'Strict 1 Win Total', desc: '1 win max per alumnus in cycle.' },
                      { mode: 'SEPARATE_CATEGORY_POOLS' as const, title: 'Separate Category Pools', desc: '1 Normal + 1 Special per alumnus.' },
                      { mode: 'UNLIMITED_SPECIAL' as const, title: 'Unlimited Special Draws', desc: 'All alumni can win special repeatedly.' }
                    ].map((item) => (
                      <div
                        key={item.mode}
                        onClick={() => dispatchSafe({ type: 'SET_REPEAT_MODE', payload: item.mode })}
                        className={`p-3 rounded-xl border cursor-pointer text-xs ${
                          state.repeatMode === item.mode
                            ? 'bg-amber-950/40 border-amber-500 text-white font-bold'
                            : 'bg-slate-900 border-slate-700 text-slate-400'
                        }`}
                      >
                        {item.title}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-700">
                  <h2 className="text-xl font-semibold mb-2">Second Chance Cycle</h2>
                  <div className="bg-slate-900 border border-slate-700 rounded-xl p-3 flex items-center justify-between">
                    <div>
                      <div className="text-[10px] text-slate-500 uppercase font-semibold">Active Cycle</div>
                      <div className="text-xl font-bold text-amber-400">Cycle {state.currentCycle}</div>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={state.currentCycle <= 1}
                        onClick={() => dispatchSafe({ type: 'SET_CURRENT_CYCLE', payload: Math.max(1, state.currentCycle - 1) })}
                      >
                        Prev
                      </Button>
                      <Button size="sm" variant="primary" onClick={() => dispatchSafe({ type: 'START_NEXT_CYCLE' })}>
                        Next Cycle
                      </Button>
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-700">
                  <h2 className="text-xl font-semibold mb-2">Event Branding Logo</h2>
                  <div className="relative border-2 border-dashed border-slate-600 rounded-lg p-4 hover:bg-slate-800/50 transition-colors text-center cursor-pointer">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleLogoUpload}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    />
                    {state.eventLogo ? (
                      <img src={state.eventLogo} alt="Event Logo" className="h-28 mx-auto object-contain rounded" />
                    ) : (
                      <div className="flex flex-col items-center text-slate-400 py-3">
                        <Upload size={20} className="mb-1" />
                        <span className="text-xs">Upload Homecoming Logo</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Col: Data List */}
        <div className="lg:col-span-2">
          <div className="bg-slate-800/50 rounded-xl border border-slate-700 overflow-hidden flex flex-col h-[650px]">
            <div className="p-4 bg-slate-800 border-b border-slate-700 font-semibold flex justify-between items-center">
              <span>
                {activeTab === 'participants' && `Registered Alumni (${state.participants.length})`}
                {activeTab === 'categories' && `Prize Categories (${state.categories.length})`}
                {activeTab === 'prizes' && `Prize Catalog (${state.prizes.length})`}
                {activeTab === 'settings' && "System Audit & Reset"}
              </span>
              {activeTab === 'participants' && (
                <span className="text-xs font-normal text-slate-400">{uniqueBatches.length} Batches Total</span>
              )}
            </div>

            <div className="overflow-y-auto flex-1 p-3">
              {/* --- PARTICIPANTS TABLE --- */}
              {activeTab === 'participants' && (
                <>
                  <table className="w-full text-left text-sm">
                    <thead className="text-slate-400 bg-slate-900/50 sticky top-0 text-xs">
                      <tr>
                        <th className="p-3">Name</th>
                        <th className="p-3">Batch</th>
                        <th className="p-3">Ticket #</th>
                        <th className="p-3">Department</th>
                        <th className="p-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-700">
                      {state.participants
                        .slice((participantPage - 1) * ITEMS_PER_PAGE, participantPage * ITEMS_PER_PAGE)
                        .map((p) => (
                          <tr key={p.id} className="hover:bg-slate-800/30">
                            <td className="p-3 font-medium text-white">{p.name}</td>
                            <td className="p-3">
                              <span className="bg-slate-700 text-amber-400 px-2 py-0.5 rounded text-xs font-bold">
                                Batch {p.batch}
                              </span>
                            </td>
                            <td className="p-3 text-xs font-mono text-slate-400">{p.ticketNumber || '—'}</td>
                            <td className="p-3 text-xs text-slate-400">{p.department || '—'}</td>
                            <td className="p-3 text-right">
                              <button
                                onClick={() => {
                                  if (window.confirm(`Delete ${p.name}?`)) {
                                    dispatchSafe({ type: 'DELETE_PARTICIPANT', payload: p.id });
                                  }
                                }}
                                className="text-red-400 hover:text-red-300 p-1"
                              >
                                <Trash2 size={16} />
                              </button>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                  <PaginationUI
                    current={participantPage}
                    total={state.participants.length}
                    onPageChange={setParticipantPage}
                  />
                </>
              )}

              {/* --- CATEGORIES LIST --- */}
              {activeTab === 'categories' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {state.categories.map((cat) => {
                    const linkedPrizesCount = state.prizes.filter(p => p.categoryId === cat.id).length;
                    return (
                      <div
                        key={cat.id}
                        className="bg-slate-900 border border-slate-700 rounded-xl p-4 flex flex-col justify-between space-y-3 hover:border-slate-600 transition-all shadow-md"
                      >
                        <div className="flex justify-between items-start">
                          <div className="flex items-center gap-2.5">
                            <div
                              className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-950 font-bold"
                              style={{ backgroundColor: cat.badgeColor }}
                            >
                              <Trophy size={16} />
                            </div>
                            <div>
                              <div className="font-bold text-white text-base">{cat.name}</div>
                              {cat.description && (
                                <p className="text-xs text-slate-400 mt-0.5">{cat.description}</p>
                              )}
                            </div>
                          </div>

                          <div className="flex gap-1">
                            <button
                              onClick={() => startEditCategory(cat)}
                              className="p-1.5 text-slate-400 hover:text-amber-400 hover:bg-slate-800 rounded"
                            >
                              <Edit2 size={14} />
                            </button>
                            <button
                              onClick={() => {
                                if (window.confirm(`Delete category "${cat.name}"? Linked prizes will become unassigned.`)) {
                                  dispatchSafe({ type: 'DELETE_CATEGORY', payload: cat.id });
                                }
                              }}
                              className="p-1.5 text-slate-400 hover:text-red-400 hover:bg-slate-800 rounded"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-800 text-[11px]">
                          <span className="bg-slate-800 text-slate-300 px-2 py-0.5 rounded font-mono">
                            {cat.repeatType === 'UNLIMITED' ? '🔄 Unlimited' : cat.repeatType === 'ONCE_PER_CYCLE' ? '🔁 1x per Cycle' : '🔒 1x per Event'}
                          </span>
                          <span className="bg-slate-800 text-slate-300 px-2 py-0.5 rounded">
                            {cat.skipBatchStep ? '⚡ Direct Spin' : '🎰 Two-Phase Reel'}
                          </span>
                          <span className="bg-slate-800 text-amber-400 font-bold px-2 py-0.5 rounded ml-auto">
                            {linkedPrizesCount} Prize{linkedPrizesCount !== 1 ? 's' : ''}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* --- PRIZES LIST --- */}
              {activeTab === 'prizes' && (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {state.prizes
                      .slice((prizePage - 1) * ITEMS_PER_PAGE, prizePage * ITEMS_PER_PAGE)
                      .map((prize) => {
                        const cat = state.categories.find(c => c.id === prize.categoryId);
                        return (
                          <div
                            key={prize.id}
                            className="bg-slate-900 border border-slate-700 rounded-xl p-3 flex items-center justify-between"
                          >
                            <div className="flex items-center gap-3">
                              {prize.image ? (
                                <img src={prize.image} alt={prize.name} className="w-12 h-12 object-cover rounded-lg border border-slate-700" />
                              ) : (
                                <div className="w-12 h-12 bg-slate-800 rounded-lg flex items-center justify-center text-amber-500">
                                  <Trophy size={20} />
                                </div>
                              )}
                              <div>
                                <div className="font-bold text-sm text-white">{prize.name}</div>
                                <div className="flex items-center gap-1.5 mt-0.5">
                                  <span
                                    className="text-[10px] font-bold px-2 py-0.5 rounded text-slate-950"
                                    style={{ backgroundColor: cat?.badgeColor || '#f59e0b' }}
                                  >
                                    {cat?.name || prize.categoryName || 'Major Prize'}
                                  </span>
                                  {prize.isAwarded && (
                                    <span className="text-[10px] bg-green-950 text-green-400 border border-green-800 px-1.5 py-0.5 rounded">
                                      Awarded
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                            <div className="flex gap-1">
                              <button
                                onClick={() => startEditPrize(prize)}
                                className="p-1.5 text-slate-400 hover:text-amber-400 hover:bg-slate-800 rounded"
                              >
                                <Edit2 size={14} />
                              </button>
                              <button
                                onClick={() => {
                                  if (window.confirm(`Delete prize "${prize.name}"?`)) {
                                    dispatchSafe({ type: 'DELETE_PRIZE', payload: prize.id });
                                  }
                                }}
                                className="p-1.5 text-slate-400 hover:text-red-400 hover:bg-slate-800 rounded"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                  </div>
                  <PaginationUI
                    current={prizePage}
                    total={state.prizes.length}
                    onPageChange={setPrizePage}
                  />
                </>
              )}

              {/* --- SETTINGS TAB PREVIEW & RESET --- */}
              {activeTab === 'settings' && (
                <div className="p-6 space-y-6">
                  <div className="bg-slate-900 border border-slate-700 rounded-xl p-5 space-y-3">
                    <h3 className="font-bold text-base flex items-center gap-2">
                      <FileSpreadsheet className="text-amber-500" size={18} />
                      Export Winner Audit Ledger
                    </h3>
                    <p className="text-xs text-slate-400">
                      Download a complete, timestamped CSV report of all winning alumni, prize allocations, ticket numbers, and draw cycles for sponsor liquidations and homecoming committee records.
                    </p>
                    <Button onClick={() => exportWinnersToCsv(state.prizes, state.participants)}>
                      <Download size={14} className="mr-1.5" /> Download Winners CSV Report
                    </Button>
                  </div>

                  <div className="bg-red-950/30 border border-red-800/50 rounded-xl p-5 space-y-3">
                    <h3 className="font-bold text-base text-red-300 flex items-center gap-2">
                      <Trash2 className="text-red-400" size={18} />
                      Factory Reset Data
                    </h3>
                    <p className="text-xs text-red-300/80">
                      Clears all participants, prizes, winners, and custom settings. Requires admin PIN authorization.
                    </p>
                    <Button
                      variant="danger"
                      onClick={async () => {
                        if (window.confirm('WARNING: This will erase all registered alumni and prize data! Proceed?')) {
                          await dispatchSafe({ type: 'RESET_DATA' });
                          alert('Database reset completed.');
                        }
                      }}
                    >
                      Reset Entire Raffle Database
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Bulk Upload Progress Modal */}
      <AnimatePresence>
        {isUploading && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4"
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              className="bg-slate-900 border border-slate-700 rounded-2xl p-8 max-w-md w-full shadow-2xl space-y-6"
            >
              <div className="flex justify-between items-center">
                <h3 className="text-xl font-bold flex items-center gap-2">
                  <Database className="text-amber-500" />
                  {isUploadComplete ? 'Upload Complete!' : 'Adding Prizes...'}
                </h3>
                {isUploadComplete && (
                  <button onClick={() => setIsUploading(false)} className="text-slate-500 hover:text-white">
                    <X size={20} />
                  </button>
                )}
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-slate-400">
                    {isUploadComplete ? `Successfully added ${uploadTotal} prizes` : `Processing ${uploadCurrent} of ${uploadTotal}`}
                  </span>
                  <span className="text-amber-500 font-bold">{uploadProgress}%</span>
                </div>
                <div className="h-3 w-full bg-slate-800 rounded-full overflow-hidden border border-slate-700">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${uploadProgress}%` }}
                    className="h-full bg-gradient-to-r from-amber-600 to-amber-400"
                  />
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};