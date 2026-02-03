"use client";

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Mail, FileText, Calendar, CheckSquare, TrendingUp, BarChart3 } from 'lucide-react';

interface StatsData {
  total: number;
  today: number;
  thisWeek: number;
  byType: {
    email: number;
    note: number;
    calendar: number;
    todo: number;
  };
  byCategory: Array<{
    name: string;
    count: number;
    color: string;
  }>;
  last7Days: Array<{
    day: string;
    count: number;
  }>;
}

interface StatsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function StatsModal({ isOpen, onClose }: StatsModalProps) {
  const [stats, setStats] = useState<StatsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isOpen) {
      fetchStats();
    }
  }, [isOpen]);

  const fetchStats = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/stats');
      if (response.ok) {
        const data = await response.json();
        setStats(data);
      }
    } catch (error) {
      console.error('Failed to fetch stats:', error);
    }
    setLoading(false);
  };

  const typeIcons = {
    email: <Mail size={16} />,
    note: <FileText size={16} />,
    calendar: <Calendar size={16} />,
    todo: <CheckSquare size={16} />,
  };

  const typeLabels = {
    email: 'Emails',
    note: 'Notizen',
    calendar: 'Termine',
    todo: 'To-Dos',
  };

  const maxTypeCount = stats ? Math.max(...Object.values(stats.byType), 1) : 1;
  const maxCategoryCount = stats?.byCategory?.[0]?.count || 1;
  const maxDayCount = stats ? Math.max(...stats.last7Days.map(d => d.count), 1) : 1;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center"
        >
          {/* Backdrop */}
          <div 
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={onClose}
          />
          
          {/* Modal - zentriert mit flexbox */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            transition={{ type: "spring", duration: 0.4 }}
            className="relative w-[500px] max-h-[80vh] overflow-y-auto
                       bg-gradient-to-b from-[#1a1a2e] to-[#0d0d15]
                       border border-cyan-500/30 rounded-2xl shadow-2xl"
            style={{ boxShadow: '0 0 60px rgba(0,255,255,0.1)' }}
          >
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-white/10">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-cyan-500/20">
                  <BarChart3 size={20} className="text-cyan-400" />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-white">Deine Statistik</h2>
                  <p className="text-xs text-white/40">Übersicht aller Einträge</p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="p-2 rounded-lg hover:bg-white/10 text-white/40 hover:text-white transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            {/* Content */}
            <div className="p-4 space-y-6">
              {loading ? (
                <div className="flex items-center justify-center py-12">
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                    className="w-8 h-8 border-2 border-cyan-500/30 border-t-cyan-500 rounded-full"
                  />
                </div>
              ) : stats ? (
                <>
                  {/* Hauptzahlen */}
                  <div className="grid grid-cols-3 gap-3">
                    {[
                      { label: 'Gesamt', value: stats.total, color: 'cyan' },
                      { label: 'Diese Woche', value: stats.thisWeek, color: 'emerald' },
                      { label: 'Heute', value: stats.today, color: 'amber' },
                    ].map((item) => (
                      <motion.div
                        key={item.label}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="p-4 rounded-xl text-center"
                        style={{ 
                          backgroundColor: item.color === 'cyan' ? 'rgba(0,255,255,0.1)' :
                                          item.color === 'emerald' ? 'rgba(16,185,129,0.1)' :
                                          'rgba(245,158,11,0.1)',
                          borderWidth: 1,
                          borderColor: item.color === 'cyan' ? 'rgba(0,255,255,0.2)' :
                                       item.color === 'emerald' ? 'rgba(16,185,129,0.2)' :
                                       'rgba(245,158,11,0.2)',
                        }}
                      >
                        <div className="text-3xl font-bold text-white">{item.value}</div>
                        <div className="text-xs text-white/50 mt-1">{item.label}</div>
                      </motion.div>
                    ))}
                  </div>

                  {/* Aktivität letzte 7 Tage */}
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 text-sm text-white/60">
                      <TrendingUp size={14} />
                      <span>Letzte 7 Tage</span>
                    </div>
                    <div className="flex items-end justify-between gap-1 h-24 px-2">
                      {stats.last7Days.map((day, i) => (
                        <div key={i} className="flex-1 flex flex-col items-center gap-1">
                          <motion.div
                            initial={{ height: 0 }}
                            animate={{ height: `${(day.count / maxDayCount) * 100}%` }}
                            transition={{ delay: i * 0.05, duration: 0.3 }}
                            className="w-full bg-gradient-to-t from-cyan-500/50 to-cyan-400/30 rounded-t min-h-[4px]"
                            style={{ minHeight: day.count > 0 ? '8px' : '4px' }}
                          />
                          <span className="text-[10px] text-white/40">{day.day}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Nach Typ */}
                  <div className="space-y-3">
                    <div className="text-sm text-white/60">Nach Typ</div>
                    <div className="space-y-2">
                      {Object.entries(stats.byType).map(([type, count]) => (
                        <div key={type} className="flex items-center gap-3">
                          <div className="w-6 text-white/60">
                            {typeIcons[type as keyof typeof typeIcons]}
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center justify-between mb-1">
                              <span className="text-sm text-white/80">
                                {typeLabels[type as keyof typeof typeLabels]}
                              </span>
                              <span className="text-sm text-white/50">{count}</span>
                            </div>
                            <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
                              <motion.div
                                initial={{ width: 0 }}
                                animate={{ width: `${(count / maxTypeCount) * 100}%` }}
                                transition={{ duration: 0.5 }}
                                className="h-full bg-gradient-to-r from-cyan-500 to-cyan-400 rounded-full"
                              />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Nach Kategorie */}
                  {stats.byCategory.length > 0 && (
                    <div className="space-y-3">
                      <div className="text-sm text-white/60">Top Kategorien</div>
                      <div className="space-y-2">
                        {stats.byCategory.map((cat, i) => (
                          <div key={i} className="flex items-center gap-3">
                            <div 
                              className="w-2 h-2 rounded-full"
                              style={{ backgroundColor: cat.color }}
                            />
                            <div className="flex-1">
                              <div className="flex items-center justify-between mb-1">
                                <span className="text-sm text-white/80">{cat.name}</span>
                                <span className="text-sm text-white/50">{cat.count}</span>
                              </div>
                              <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
                                <motion.div
                                  initial={{ width: 0 }}
                                  animate={{ width: `${(cat.count / maxCategoryCount) * 100}%` }}
                                  transition={{ duration: 0.5, delay: i * 0.1 }}
                                  className="h-full rounded-full"
                                  style={{ backgroundColor: cat.color }}
                                />
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div className="text-center py-8 text-white/40">
                  Keine Statistiken verfügbar
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
