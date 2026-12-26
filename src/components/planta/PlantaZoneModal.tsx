import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { PlantaZone } from '../../types';
import { LV_ZONES } from '../../data/lvSeedData';

interface PlantaZoneModalProps {
  isOpen: boolean;
  initialZone?: PlantaZone | null;
  onClose: () => void;
  onSave: (data: { nome: string; lvZona?: string }) => void;
}

export const PlantaZoneModal: React.FC<PlantaZoneModalProps> = ({
  isOpen,
  initialZone,
  onClose,
  onSave,
}) => {
  const [nome, setNome] = useState('');
  const [lvZona, setLvZona] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setNome(initialZone?.nome || '');
    setLvZona(initialZone?.lvZona || '');
  }, [isOpen, initialZone]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = nome.trim();
    if (!trimmed) return;
    onSave({
      nome: trimmed,
      lvZona: lvZona || undefined,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
            {initialZone ? 'Editar Zona da Planta' : 'Nova Zona da Planta'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            aria-label="Fechar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
              Nome da Zona *
            </label>
            <input
              type="text"
              required
              autoFocus
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              placeholder="Ex: Câmara Positiva"
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-amber-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
              Ligação LV (Volta de Gerente)
            </label>
            <select
              value={lvZona}
              onChange={(e) => setLvZona(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-amber-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              <option value="">Sem ligação</option>
              {LV_ZONES.map((z) => (
                <option key={z} value={z}>
                  {z}
                </option>
              ))}
            </select>
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-200 pt-4 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 shadow-xs hover:bg-amber-400"
            >
              {initialZone ? 'Guardar Alterações' : 'Criar Zona'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
