import React, { useState } from 'react';
import { Check, Pencil, Plus, Store, Trash2, X } from 'lucide-react';
import { StoreProfile } from '../types';

interface ProfileModalProps {
  isOpen: boolean;
  profiles: StoreProfile[];
  activeProfileId: string;
  onClose: () => void;
  onSwitch: (id: string) => void;
  onCreate: (nome: string, mode: 'default' | 'clone') => void;
  onRename: (id: string, nome: string) => void;
  onDelete: (id: string) => void;
}

export const ProfileModal: React.FC<ProfileModalProps> = ({
  isOpen,
  profiles,
  activeProfileId,
  onClose,
  onSwitch,
  onCreate,
  onRename,
  onDelete,
}) => {
  const [newName, setNewName] = useState('');
  const [createMode, setCreateMode] = useState<'default' | 'clone'>('clone');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');

  if (!isOpen) return null;

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    onCreate(newName.trim(), createMode);
    setNewName('');
  };

  const startEdit = (profile: StoreProfile) => {
    setEditingId(profile.id);
    setEditingName(profile.nome);
  };

  const commitEdit = () => {
    if (editingId && editingName.trim()) {
      onRename(editingId, editingName.trim());
    }
    setEditingId(null);
    setEditingName('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-xl dark:border-slate-700 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300">
              <Store className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Perfis de Loja
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Alterne ou crie configurações independentes por restaurante
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5">
          <div className="max-h-60 space-y-2 overflow-y-auto pr-1">
            {profiles.map((profile) => {
              const isActive = profile.id === activeProfileId;
              const isEditing = editingId === profile.id;
              return (
                <div
                  key={profile.id}
                  className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 transition ${
                    isActive
                      ? 'border-amber-300 bg-amber-50/70 dark:border-amber-500/40 dark:bg-amber-500/10'
                      : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700/70'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    {isEditing ? (
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={editingName}
                          onChange={(e) => setEditingName(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') commitEdit();
                            if (e.key === 'Escape') setEditingId(null);
                          }}
                          autoFocus
                          className="w-full rounded-md border border-amber-400 bg-white px-2 py-1 text-sm font-medium text-slate-900 focus:outline-none dark:bg-slate-900 dark:text-white"
                        />
                        <button
                          type="button"
                          onClick={commitEdit}
                          className="rounded-md bg-amber-500 p-1 text-slate-950 hover:bg-amber-600"
                        >
                          <Check className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onSwitch(profile.id)}
                        className="w-full text-left"
                      >
                        <div className="flex items-center gap-2">
                          <span className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                            {profile.nome}
                          </span>
                          {isActive && (
                            <span className="rounded-full bg-amber-500 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-950">
                              Ativa
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {profile.sheets.length} folha(s) OCR ·{' '}
                          {profile.containers.length} recip. ·{' '}
                          {profile.guns.length} pistolas · Pico:{' '}
                          {profile.params.vPico.toLocaleString('pt-PT')} €
                        </p>
                      </button>
                    )}
                  </div>

                  {!isEditing && (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => startEdit(profile)}
                        title="Renomear loja"
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-700"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      {profiles.length > 1 && (
                        <button
                          type="button"
                          onClick={() => onDelete(profile.id)}
                          title="Apagar perfil de loja"
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/20"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <form
            onSubmit={handleCreate}
            className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800/60"
          >
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              Criar Novo Perfil de Loja
            </h4>
            <div className="mt-3 space-y-3">
              <input
                type="text"
                placeholder="Ex: McDrive Norte, Shopping Centro..."
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-amber-500 focus:outline-none dark:border-slate-600 dark:bg-slate-900 dark:text-white"
              />
              <div className="grid grid-cols-2 gap-2 text-xs">
                {[
                  { id: 'clone', label: 'Clonar loja atual' },
                  { id: 'default', label: 'Dados de origem (OCR)' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setCreateMode(opt.id as 'default' | 'clone')}
                    className={`rounded-lg border px-2 py-1.5 font-medium transition ${
                      createMode === opt.id
                        ? 'border-amber-500 bg-amber-50 text-amber-900 dark:bg-amber-500/20 dark:text-amber-200'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              <button
                type="submit"
                disabled={!newName.trim()}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-40 dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400"
              >
                <Plus className="h-4 w-4" />
                Criar e Ativar Perfil
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
