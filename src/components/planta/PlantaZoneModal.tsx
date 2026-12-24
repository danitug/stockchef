import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import {
  PlantaStockChefCategory,
  PlantaZone,
  TrainingStation,
} from '../../types';
import { LV_ZONES } from '../../data/lvSeedData';

const STOCKCHEF_OPTIONS: Array<{
  key: PlantaStockChefCategory;
  label: string;
  desc: string;
}> = [
  { key: 'congelados', label: 'Congelados / Arcas', desc: 'Alertas de reabastecimento a meio do turno' },
  { key: 'recipientes', label: 'Recipientes', desc: 'Faltas de caixas ou tampas' },
  { key: 'pistolas', label: 'Pistolas', desc: 'Faltas de pistolas de molhos' },
];

interface PlantaZoneModalProps {
  isOpen: boolean;
  initialZone?: PlantaZone | null;
  stations: TrainingStation[];
  onClose: () => void;
  onSave: (data: {
    nome: string;
    lvZona?: string;
    formacaoPostos?: string[];
    stockChefCategorias?: PlantaStockChefCategory[];
  }) => void;
}

export const PlantaZoneModal: React.FC<PlantaZoneModalProps> = ({
  isOpen,
  initialZone,
  stations,
  onClose,
  onSave,
}) => {
  const [nome, setNome] = useState('');
  const [lvZona, setLvZona] = useState('');
  const [formacaoPostos, setFormacaoPostos] = useState<string[]>([]);
  const [stockChefCategorias, setStockChefCategorias] = useState<
    PlantaStockChefCategory[]
  >([]);

  useEffect(() => {
    if (!isOpen) return;
    setNome(initialZone?.nome || '');
    setLvZona(initialZone?.lvZona || '');
    setFormacaoPostos(initialZone?.formacaoPostos || []);
    setStockChefCategorias(initialZone?.stockChefCategorias || []);
  }, [isOpen, initialZone]);

  if (!isOpen) return null;

  const togglePosto = (id: string) => {
    setFormacaoPostos((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleCat = (cat: PlantaStockChefCategory) => {
    setStockChefCategorias((prev) =>
      prev.includes(cat) ? prev.filter((x) => x !== cat) : [...prev, cat]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = nome.trim();
    if (!trimmed) return;
    onSave({
      nome: trimmed,
      lvZona: lvZona || undefined,
      formacaoPostos: formacaoPostos.length > 0 ? formacaoPostos : undefined,
      stockChefCategorias:
        stockChefCategorias.length > 0 ? stockChefCategorias : undefined,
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

          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
              Postos de Formação associados
            </label>
            <div className="grid grid-cols-2 gap-2">
              {stations.map((st) => {
                const checked = formacaoPostos.includes(st.id);
                return (
                  <label
                    key={st.id}
                    className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium transition ${
                      checked
                        ? 'border-sky-400 bg-sky-50 text-sky-900 dark:border-sky-500/50 dark:bg-sky-500/15 dark:text-sky-200'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => togglePosto(st.id)}
                      className="rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                    />
                    <span className="truncate">{st.nome}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
              Alertas StockChef
            </label>
            <div className="space-y-2">
              {STOCKCHEF_OPTIONS.map((opt) => {
                const checked = stockChefCategorias.includes(opt.key);
                return (
                  <label
                    key={opt.key}
                    className={`flex cursor-pointer items-start gap-2.5 rounded-xl border px-3 py-2 transition ${
                      checked
                        ? 'border-amber-400 bg-amber-50 text-amber-950 dark:border-amber-500/50 dark:bg-amber-500/15 dark:text-amber-200'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleCat(opt.key)}
                      className="mt-0.5 rounded border-slate-300 text-amber-600 focus:ring-amber-500"
                    />
                    <div>
                      <div className="text-xs font-bold">{opt.label}</div>
                      <div className="text-[11px] opacity-80">{opt.desc}</div>
                    </div>
                  </label>
                );
              })}
            </div>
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
