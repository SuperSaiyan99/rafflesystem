import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Trash2, Plus, Upload, Database, Settings, RefreshCw, LogOut, Edit2, Check, X, ArrowLeft } from 'lucide-react';
import { Button } from './ui/Button';
import { v4 as uuidv4 } from 'uuid';
import { AppStage, Prize } from '../types';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';

export const AdminPanel: React.FC = () => {
  const { state, dispatch } = useApp();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'participants' | 'prizes' | 'settings'>('participants');

  // Bulk Upload Progress State
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadCurrent, setUploadCurrent] = useState(0);
  const [uploadTotal, setUploadTotal] = useState(0);
  const [isUploadComplete, setIsUploadComplete] = useState(false);
  const cancelUploadRef = React.useRef(false);

  // Participant State
  const [nameInput, setNameInput] = useState('');
  const [batchInput, setBatchInput] = useState('');
  const [bulkInput, setBulkInput] = useState('');
  const [bulkMode, setBulkMode] = useState(false);

  // Prize State
  const [prizeName, setPrizeName] = useState('');
  const [prizeImage, setPrizeImage] = useState<string | undefined>(undefined);
  const [prizeCategory, setPrizeCategory] = useState<'NORMAL' | 'SPECIAL'>('NORMAL');
  const [prizeQuantity, setPrizeQuantity] = useState(1);
  const [editingPrizeId, setEditingPrizeId] = useState<string | null>(null);

  // Optimization State
  const [isOptimizing, setIsOptimizing] = useState(false);

  // Pagination State
  const ITEMS_PER_PAGE = 10;
  const [participantPage, setParticipantPage] = useState(1);
  const [prizePage, setPrizePage] = useState(1);

  // Reset pagination on tab change
  React.useEffect(() => {
    setParticipantPage(1);
    setPrizePage(1);
  }, [activeTab]);

  // Helper Pagination Component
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

  const handleAddParticipant = (e: React.FormEvent) => {
    e.preventDefault();
    if (nameInput && batchInput) {
      dispatch({
        type: 'ADD_PARTICIPANT',
        payload: { id: uuidv4(), name: nameInput, batch: batchInput, hasWon: false }
      });
      setNameInput('');
      // Keep batch input for faster entry of same batch
    }
  };

  const handleBulkAdd = () => {
    // Format: "Name - Batch" or just separated by comma if we assume current batch input
    // Let's assume CSV style: Name, Batch (one per line)
    const lines = bulkInput.split('\n');
    const newParticipants = lines.map(line => {
      const parts = line.split(',');
      if (parts.length >= 2) {
        return {
          id: uuidv4(),
          name: parts[0].trim(),
          batch: parts[1].trim(),
          hasWon: false
        };
      }
      return null;
    }).filter(Boolean) as any[];

    if (newParticipants.length > 0) {
      dispatch({ type: 'BULK_ADD_PARTICIPANTS', payload: newParticipants });
      setBulkInput('');
      alert(`Added ${newParticipants.length} participants`);
    }
  };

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

          // Max dimensions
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

          // Compress to low quality JPEG as requested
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
    if (!prizeName) return;

    if (editingPrizeId) {
      // Update existing
      const existing = state.prizes.find(p => p.id === editingPrizeId);
      if (existing) {
        await dispatch({
          type: 'UPDATE_PRIZE',
          payload: {
            ...existing,
            name: prizeName,
            category: prizeCategory,
            image: prizeImage
          }
        });
      }
      setEditingPrizeId(null);
    } else {
      // Add new (potentially bulk)
      if (prizeQuantity > 1) {
        setIsUploading(true);
        setIsUploadComplete(false);
        setUploadProgress(0);
        setUploadCurrent(0);
        setUploadTotal(prizeQuantity);
        cancelUploadRef.current = false;

        const newPrizes = Array.from({ length: prizeQuantity }).map((_, i) => ({
          id: uuidv4(),
          name: `${prizeName} #${i + 1}`,
          category: prizeCategory,
          image: prizeImage,
          isAwarded: false
        }));

        // Chunking: Process 10% or at least 1 at a time to avoid payload size issues
        const chunkSize = Math.max(1, Math.floor(newPrizes.length * 0.1));

        for (let i = 0; i < newPrizes.length; i += chunkSize) {
          if (cancelUploadRef.current) {
            alert("Upload cancelled.");
            break;
          }

          const chunk = newPrizes.slice(i, i + chunkSize);
          await dispatch({ type: 'BULK_ADD_PRIZES', payload: chunk });

          const currentCount = Math.min(i + chunkSize, newPrizes.length);
          setUploadCurrent(currentCount);
          setUploadProgress(Math.round((currentCount / newPrizes.length) * 100));
        }

        setIsUploadComplete(true);
      } else {
        await dispatch({
          type: 'ADD_PRIZE',
          payload: {
            id: uuidv4(),
            name: prizeName,
            category: prizeCategory,
            image: prizeImage,
            isAwarded: false
          }
        });
      }
    }
    setPrizeName('');
    setPrizeImage(undefined);
    setPrizeCategory('NORMAL');
    setPrizeQuantity(1);
  };

  const startEditPrize = (prize: Prize) => {
    setEditingPrizeId(prize.id);
    setPrizeName(prize.name);
    setPrizeImage(prize.image);
    setPrizeCategory(prize.category);
  };

  const cancelEditPrize = () => {
    setEditingPrizeId(null);
    setPrizeName('');
    setPrizeImage(undefined);
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    handleImageUpload(e, (val) => dispatch({ type: 'SET_EVENT_LOGO', payload: val }));
  };

  const handleOptimizeImages = async () => {
    if (!confirm("This will compress all existing images to save space and improve speed. Continue?")) return;

    setIsOptimizing(true);
    try {
      const response = await fetch('/api/optimize-images', { method: 'POST' });
      const result = await response.json();
      if (result.success) {
        alert(`Successfully optimized ${result.optimizedCount} images! Saved ${result.totalSavingsMB}MB.`);
        // Reload state to get new image paths
        window.location.reload();
      } else {
        alert("Optimization failed: " + result.error);
      }
    } catch (error) {
      console.error(error);
      alert("An error occurred during optimization.");
    } finally {
      setIsOptimizing(false);
    }
  };

  const uniqueBatches = Array.from(new Set(state.participants.map(p => p.batch))).sort();

  return (
    <div className="min-h-screen p-6 bg-slate-900 text-slate-100 flex flex-col gap-6 max-w-7xl mx-auto">
      <header className="flex justify-between items-center bg-slate-800/50 p-4 rounded-xl border border-slate-700">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Settings className="text-amber-500" />
          Event Admin
        </h1>
        <div className="flex gap-4">
          <Button variant="danger" size="sm" className="bg-red-600 hover:bg-red-700 shadow-none border-none" onClick={() => {
            if (confirm("Are you sure you want to delete all data?")) dispatch({ type: 'RESET_DATA' });
          }}>
            <Trash2 size={16} /> Reset All
          </Button>
          <Button variant="primary" className="px-6" onClick={() => navigate('/')}>
            <LogOut size={16} /> Launch Display
          </Button>
        </div>
      </header>

      <div className="flex gap-2 mb-4">
        <Button
          variant={activeTab === 'participants' ? 'primary' : 'secondary'}
          onClick={() => setActiveTab('participants')}
        >
          Participants ({state.participants.length})
        </Button>
        <Button
          variant={activeTab === 'prizes' ? 'primary' : 'secondary'}
          onClick={() => setActiveTab('prizes')}
        >
          Prizes ({state.prizes.length})
        </Button>
        <Button
          variant={activeTab === 'settings' ? 'primary' : 'secondary'}
          onClick={() => setActiveTab('settings')}
        >
          Settings
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Col: Input */}
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-slate-800 p-6 rounded-xl border border-slate-700 shadow-lg">
            {activeTab === 'participants' && (
              <>
                <div className="flex justify-between items-center mb-4">
                  <h2 className="text-xl font-semibold">Add Alumni</h2>
                  <button
                    onClick={() => setBulkMode(!bulkMode)}
                    className="text-xs text-amber-400 hover:underline"
                  >
                    {bulkMode ? 'Switch to Single' : 'Switch to Bulk'}
                  </button>
                </div>

                {bulkMode ? (
                  <div className="space-y-4">
                    <p className="text-xs text-slate-400">Format per line: Name, Batch</p>
                    <textarea
                      className="w-full h-64 bg-slate-900 border border-slate-700 rounded-lg p-3 text-sm focus:border-amber-500 focus:outline-none font-mono"
                      placeholder="John Doe, 1999&#10;Jane Smith, 2001"
                      value={bulkInput}
                      onChange={(e) => setBulkInput(e.target.value)}
                    />
                    <Button onClick={handleBulkAdd} className="w-full">
                      <Database size={16} /> Import Bulk
                    </Button>
                  </div>
                ) : (
                  <form onSubmit={handleAddParticipant} className="space-y-4">
                    <div>
                      <label className="block text-sm text-slate-400 mb-1">Name</label>
                      <input
                        type="text"
                        value={nameInput}
                        onChange={e => setNameInput(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 focus:border-amber-500 focus:outline-none"
                        placeholder="Ex: Juan Dela Cruz"
                        autoFocus
                      />
                    </div>
                    <div>
                      <label className="block text-sm text-slate-400 mb-1">Batch Year</label>
                      <input
                        type="text"
                        value={batchInput}
                        onChange={e => setBatchInput(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 focus:border-amber-500 focus:outline-none"
                        placeholder="Ex: 1998"
                      />
                    </div>
                    <Button type="submit" className="w-full">
                      <Plus size={16} /> Add Entry
                    </Button>
                  </form>
                )}
              </>
            )}

            {activeTab === 'prizes' && (
              <>
                <h2 className="text-xl font-semibold mb-4">{editingPrizeId ? 'Edit Prize' : 'Add Prize'}</h2>
                <form onSubmit={handlePrizeSubmit} className="space-y-4">
                  <div>
                    <label className="block text-sm text-slate-400 mb-1">Prize Name</label>
                    <input
                      type="text"
                      value={prizeName}
                      onChange={e => setPrizeName(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 focus:border-amber-500 focus:outline-none"
                      placeholder="Ex: Motorcycle 150cc"
                      autoFocus
                    />
                  </div>
                  <div className="flex gap-4">
                    <div className="flex-1">
                      <label className="block text-sm text-slate-400 mb-1">Category</label>
                      <select
                        value={prizeCategory}
                        onChange={e => setPrizeCategory(e.target.value as any)}
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 focus:border-amber-500 focus:outline-none"
                      >
                        <option value="NORMAL">Normal</option>
                        <option value="SPECIAL">Special (Everyone)</option>
                      </select>
                    </div>
                    {!editingPrizeId && (
                      <div className="w-24">
                        <label className="block text-sm text-slate-400 mb-1">Qty</label>
                        <input
                          type="number"
                          min="1"
                          value={prizeQuantity}
                          onChange={e => setPrizeQuantity(parseInt(e.target.value) || 1)}
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 focus:border-amber-500 focus:outline-none"
                        />
                      </div>
                    )}
                  </div>
                  <div>
                    <label className="block text-sm text-slate-400 mb-1">Image</label>
                    <div className="relative border-2 border-dashed border-slate-600 rounded-lg p-4 hover:bg-slate-800/50 transition-colors text-center cursor-pointer">
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleImageUpload(e, setPrizeImage)}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                      />
                      {prizeImage ? (
                        <img src={prizeImage} alt="Preview" className="h-32 mx-auto object-contain rounded" />
                      ) : (
                        <div className="flex flex-col items-center text-slate-400">
                          <Upload size={24} className="mb-2" />
                          <span className="text-sm">Click to Upload</span>
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button type="submit" className="flex-1">
                      {editingPrizeId ? <Check size={16} /> : <Plus size={16} />}
                      {editingPrizeId ? 'Update' : 'Add Prize'}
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

            {activeTab === 'settings' && (
              <>
                <h2 className="text-xl font-semibold mb-4">Event Branding</h2>
                <div className="space-y-6">
                  <div>
                    <label className="block text-sm text-slate-400 mb-1">Event/Company Logo</label>
                    <div className="relative border-2 border-dashed border-slate-600 rounded-lg p-6 hover:bg-slate-800/50 transition-colors text-center cursor-pointer">
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleLogoUpload}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                      />
                      {state.eventLogo ? (
                        <img src={state.eventLogo} alt="Event Logo" className="h-40 mx-auto object-contain rounded" />
                      ) : (
                        <div className="flex flex-col items-center text-slate-400">
                          <Upload size={32} className="mb-2" />
                          <span className="text-sm">Upload Event Logo</span>
                        </div>
                      )}
                    </div>
                    <div className="mt-2 text-right">
                      {state.eventLogo && (
                        <Button size="sm" variant="danger" onClick={() => dispatch({ type: 'SET_EVENT_LOGO', payload: undefined })}>
                          Remove Logo
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Right Col: List */}
        <div className="lg:col-span-2">
          <div className="bg-slate-800/50 rounded-xl border border-slate-700 overflow-hidden flex flex-col h-[600px]">
            <div className="p-4 bg-slate-800 border-b border-slate-700 font-semibold flex justify-between">
              <span>
                {activeTab === 'participants' && "Registered Participants"}
                {activeTab === 'prizes' && "Prize List"}
                {activeTab === 'settings' && "Preview"}
              </span>
              {activeTab === 'participants' && <span className="text-sm font-normal text-slate-400">{uniqueBatches.length} Batches Total</span>}
            </div>
            <div className="overflow-y-auto flex-1 p-2">
              {activeTab === 'participants' && (
                <>
                  <table className="w-full text-left text-sm">
                    <thead className="text-slate-500 bg-slate-900/50 sticky top-0">
                      <tr>
                        <th className="p-3">Name</th>
                        <th className="p-3">Batch</th>
                        <th className="p-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-700">
                      {state.participants.length === 0 && (
                        <tr><td colSpan={3} className="p-8 text-center text-slate-500">No participants yet</td></tr>
                      )}
                      {[...state.participants]
                        .reverse()
                        .slice((participantPage - 1) * ITEMS_PER_PAGE, participantPage * ITEMS_PER_PAGE)
                        .map(p => (
                          <tr key={p.id} className="hover:bg-slate-700/30">
                            <td className="p-3 font-medium">{p.name}</td>
                            <td className="p-3 text-amber-500">{p.batch}</td>
                            <td className="p-3 text-right">
                              <button
                                onClick={() => dispatch({ type: 'DELETE_PARTICIPANT', payload: p.id })}
                                className="text-red-400 hover:bg-red-900/30 p-1 rounded"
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

              {activeTab === 'prizes' && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4">
                    {state.prizes.length === 0 && (
                      <div className="col-span-2 text-center text-slate-500 py-8">No prizes added</div>
                    )}
                    {state.prizes
                      .slice((prizePage - 1) * ITEMS_PER_PAGE, prizePage * ITEMS_PER_PAGE)
                      .map(prize => (
                        <div key={prize.id} className={`bg-slate-900 border ${prize.id === editingPrizeId ? 'border-amber-500' : 'border-slate-700'} rounded-lg p-4 flex gap-4 items-center relative group transition-all`}>
                          {prize.image ? (
                            <img src={prize.image} alt={prize.name} className="w-16 h-16 object-cover rounded bg-slate-800" />
                          ) : (
                            <div className="w-16 h-16 bg-slate-800 rounded flex items-center justify-center text-slate-600">No Img</div>
                          )}
                          <div className="flex-1">
                            <div className="font-bold">{prize.name}</div>
                            <div className="flex items-center gap-2">
                              <span className={`text-[10px] px-1.5 py-0.5 rounded uppercase font-bold ${prize.category === 'SPECIAL' ? 'bg-purple-900/50 text-purple-400 border border-purple-500/30' : 'bg-slate-800 text-slate-400 border border-slate-700'}`}>
                                {prize.category}
                              </span>
                              <div className={`text-xs ${prize.isAwarded ? 'text-green-500 font-semibold' : 'text-slate-500'}`}>
                                {prize.isAwarded ? (
                                  <span className="flex items-center gap-1"><Check size={12} /> Won by {prize.winnerName}</span>
                                ) : 'Available'}
                              </div>
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <button
                              onClick={() => startEditPrize(prize)}
                              className="p-2 bg-slate-800 rounded text-slate-400 hover:text-white hover:bg-slate-700"
                            >
                              <Edit2 size={16} />
                            </button>
                            <button
                              onClick={() => dispatch({ type: 'DELETE_PRIZE', payload: prize.id })}
                              className="p-2 bg-slate-800 rounded text-slate-400 hover:text-red-500 hover:bg-slate-700"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </div>
                      ))}
                  </div>
                  <PaginationUI
                    current={prizePage}
                    total={state.prizes.length}
                    onPageChange={setPrizePage}
                  />
                </>
              )}

              {activeTab === 'settings' && (
                <div className="p-8 flex items-center justify-center h-full text-slate-500">
                  {state.eventLogo ? (
                    <div className="text-center">
                      <p className="mb-4">Logo Preview on Dark Background</p>
                      <img src={state.eventLogo} alt="Logo" className="max-w-[200px] opacity-90" />
                    </div>
                  ) : (
                    <p>No logo uploaded.</p>
                  )}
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

              <div className="flex gap-3">
                {isUploadComplete ? (
                  <Button className="w-full" onClick={() => setIsUploading(false)}>
                    Close Modal
                  </Button>
                ) : (
                  <Button
                    variant="danger"
                    className="w-full"
                    onClick={() => cancelUploadRef.current = true}
                  >
                    <X size={16} className="mr-2" /> Cancel Upload
                  </Button>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};