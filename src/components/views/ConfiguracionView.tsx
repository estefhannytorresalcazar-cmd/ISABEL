import React, { useState } from 'react';
import { Plus, RotateCcw, Save, UserCheck, UserX } from 'lucide-react';
import { GastrobarSettings, StaffMember } from '../../types/gastrobar';

interface ConfiguracionViewProps {
  subView: 'admin-datos' | 'admin-personal';
  settings: GastrobarSettings;
  staff: StaffMember[];
  onSaveSettings: (next: GastrobarSettings) => void;
  onToggleStaffActive: (staffId: string) => void;
  onToggleStaffShift: (staffId: string) => void;
  onAddStaff: (member: Omit<StaffMember, 'id'>) => void;
  onResetAllData: () => void;
}

export const ConfiguracionView: React.FC<ConfiguracionViewProps> = ({
  subView,
  settings,
  staff,
  onSaveSettings,
  onToggleStaffActive,
  onToggleStaffShift,
  onAddStaff,
  onResetAllData,
}) => {
  const [formSettings, setFormSettings] = useState<GastrobarSettings>(settings);
  const [savedNotice, setSavedNotice] = useState(false);

  const [showAddStaff, setShowAddStaff] = useState(false);
  const [stName, setStName] = useState('');
  const [stRole, setStRole] = useState<StaffMember['role']>('Mesero');
  const [stShift, setStShift] = useState<StaffMember['shift']>('Noche (18:00 - 01:00)');
  const [stPhone, setStPhone] = useState('');

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveSettings(formSettings);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 3000);
  };

  const handleAddMember = (e: React.FormEvent) => {
    e.preventDefault();
    if (!stName.trim()) return;
    onAddStaff({
      name: stName.trim(),
      role: stRole,
      shift: stShift,
      active: true,
      phone: stPhone.trim() || '+51 900 000 000',
    });
    setStName('');
    setStPhone('');
    setShowAddStaff(false);
  };

  if (subView === 'admin-datos') {
    return (
      <div className="max-w-3xl space-y-6">
        <div className="rounded-xl border border-zinc-200 bg-white p-6">
          <h2 className="font-display text-xl font-bold text-zinc-900">
            Datos del Gastrobar
          </h2>
          <p className="mt-1 text-xs text-zinc-500">
            Configuración general de atención, dirección, aforo y tasa impositiva.
          </p>

          <form onSubmit={handleSave} className="mt-6 space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-zinc-700">
                  Nombre Comercial
                </label>
                <input
                  type="text"
                  value={formSettings.name}
                  onChange={(e) =>
                    setFormSettings({ ...formSettings, name: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-700">
                  Teléfono de Reservas
                </label>
                <input
                  type="text"
                  value={formSettings.phone}
                  onChange={(e) =>
                    setFormSettings({ ...formSettings, phone: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-700">
                Dirección del Local
              </label>
              <input
                type="text"
                value={formSettings.address}
                onChange={(e) =>
                  setFormSettings({ ...formSettings, address: e.target.value })
                }
                className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-semibold text-zinc-700">
                  Horario de Atención
                </label>
                <input
                  type="text"
                  value={formSettings.schedule}
                  onChange={(e) =>
                    setFormSettings({ ...formSettings, schedule: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-700">
                  Aforo Máximo (pers.)
                </label>
                <input
                  type="number"
                  min="1"
                  value={formSettings.capacity}
                  onChange={(e) =>
                    setFormSettings({
                      ...formSettings,
                      capacity: Number(e.target.value) || 0,
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 font-mono text-sm focus:border-orange-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-700">
                  Impuesto (%) / Moneda
                </label>
                <div className="mt-1 flex gap-2">
                  <input
                    type="number"
                    min="0"
                    max="35"
                    value={formSettings.taxRate}
                    onChange={(e) =>
                      setFormSettings({
                        ...formSettings,
                        taxRate: Number(e.target.value) || 0,
                      })
                    }
                    className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 font-mono text-sm focus:border-orange-500 focus:outline-none"
                  />
                  <input
                    type="text"
                    maxLength={3}
                    value={formSettings.currencySymbol}
                    onChange={(e) =>
                      setFormSettings({
                        ...formSettings,
                        currencySymbol: e.target.value || '$',
                      })
                    }
                    className="w-16 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-center font-mono text-sm focus:border-orange-500 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-100 pt-4">
              <button
                type="button"
                onClick={onResetAllData}
                className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-100"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Restablecer Datos Iniciales</span>
              </button>

              <div className="flex items-center gap-3">
                {savedNotice && (
                  <span className="text-xs font-semibold text-orange-700">
                    Cambios guardados
                  </span>
                )}
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 rounded-lg bg-orange-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-orange-700"
                >
                  <Save className="h-4 w-4" />
                  <span>Guardar Cambios</span>
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    );
  }

  // Personal & Turnos View
  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-zinc-200 bg-white p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-xl font-bold text-zinc-900">
              Personal y Turnos de Servicio
            </h2>
            <p className="mt-1 text-xs text-zinc-500">
              Equipo asignado a parrilla, barra, salón y caja en Palos Llanos Gastrobar.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowAddStaff((prev) => !prev)}
            className="inline-flex items-center gap-2 rounded-lg bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-orange-700 whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" />
            <span>{showAddStaff ? 'Cancelar' : 'Agregar Colaborador'}</span>
          </button>
        </div>

        {showAddStaff && (
          <form
            onSubmit={handleAddMember}
            className="mt-5 grid grid-cols-1 gap-3 rounded-xl border border-orange-200 bg-orange-50/40 p-4 sm:grid-cols-2 lg:grid-cols-5"
          >
            <input
              type="text"
              required
              value={stName}
              onChange={(e) => setStName(e.target.value)}
              placeholder="Nombre completo"
              className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
            />
            <select
              value={stRole}
              onChange={(e) => setStRole(e.target.value as StaffMember['role'])}
              className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
            >
              <option value="Parrillero">Parrillero</option>
              <option value="Mesero">Mesero</option>
              <option value="Bartender">Bartender</option>
              <option value="Cajero">Cajero</option>
              <option value="Cocina">Cocina</option>
            </select>
            <select
              value={stShift}
              onChange={(e) => setStShift(e.target.value as StaffMember['shift'])}
              className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
            >
              <option value="Noche (18:00 - 01:00)">Noche (18:00 - 01:00)</option>
              <option value="Mañana (11:00 - 18:00)">Mañana (11:00 - 18:00)</option>
            </select>
            <input
              type="text"
              value={stPhone}
              onChange={(e) => setStPhone(e.target.value)}
              placeholder="Teléfono"
              className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800"
            >
              Registrar
            </button>
          </form>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {staff.map((member) => (
          <div
            key={member.id}
            className="flex flex-col justify-between rounded-xl border border-zinc-200 bg-white p-5"
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-display text-base font-bold text-zinc-900">
                    {member.name}
                  </h3>
                  <p className="mt-0.5 text-xs font-semibold text-orange-700">{member.role}</p>
                </div>
                <span
                  className={`text-xs font-bold ${
                    member.active ? 'text-orange-700' : 'text-zinc-500'
                  }`}
                >
                  {member.active ? 'En turno' : 'Descanso'}
                </span>
              </div>

              <div className="mt-3 space-y-1 text-xs text-zinc-600">
                <div>Horario: {member.shift}</div>
                <div className="font-mono">{member.phone}</div>
              </div>
            </div>

            <div className="mt-4 flex items-center gap-2 border-t border-zinc-100 pt-3">
              <button
                type="button"
                onClick={() => onToggleStaffShift(member.id)}
                className="flex-1 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-100 whitespace-nowrap"
              >
                Cambiar Turno
              </button>
              <button
                type="button"
                onClick={() => onToggleStaffActive(member.id)}
                className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap ${
                  member.active
                    ? 'border border-red-200 bg-red-50 text-red-700 hover:bg-red-100'
                    : 'bg-orange-600 text-white hover:bg-orange-700'
                }`}
              >
                {member.active ? (
                  <>
                    <UserX className="h-3.5 w-3.5" />
                    <span>Descanso</span>
                  </>
                ) : (
                  <>
                    <UserCheck className="h-3.5 w-3.5" />
                    <span>Activar</span>
                  </>
                )}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
