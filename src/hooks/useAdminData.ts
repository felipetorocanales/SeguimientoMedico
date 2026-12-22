import { useCallback, useState } from 'react';
import { auth } from '../firebase';
import type {
  AccountStatus,
  AdminOverviewPayload,
  LoginLog,
  PublicSystemSettings,
  SystemSettings,
  UserAccount,
} from '../types';

export function useAdminData() {
  const [overview, setOverview] = useState<AdminOverviewPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const getAuthHeaders = useCallback(async () => {
    const currentUser = auth.currentUser;
    if (!currentUser) {
      throw new Error('Debes iniciar sesión como administrador.');
    }
    const token = await currentUser.getIdToken();
    return {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    };
  }, []);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const headers = await getAuthHeaders();
      const response = await fetch('/api/admin/overview', {
        headers,
        cache: 'no-store',
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(
          typeof payload.error === 'string'
            ? payload.error
            : `No pudimos cargar el panel (HTTP ${response.status}).`
        );
      }
      setOverview(payload as AdminOverviewPayload);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Error al cargar datos de administración.'
      );
    } finally {
      setLoading(false);
    }
  }, [getAuthHeaders]);

  const updateUser = useCallback(
    async (
      uid: string,
      patch: { status?: AccountStatus; adminNotes?: string }
    ): Promise<UserAccount> => {
      setSaving(true);
      setError(null);
      try {
        const headers = await getAuthHeaders();
        const response = await fetch(`/api/admin/users/${encodeURIComponent(uid)}`, {
          method: 'PATCH',
          headers,
          body: JSON.stringify(patch),
        });
        const payload = (await response.json().catch(() => ({}))) as {
          user?: UserAccount;
          logEntry?: LoginLog;
          error?: string;
        };
        if (!response.ok || !payload.user) {
          throw new Error(
            payload.error || `No pudimos actualizar el usuario (HTTP ${response.status}).`
          );
        }

        setOverview((prev) => {
          if (!prev) return prev;
          const nextUsers = prev.users.map((u) =>
            u.uid === uid ? { ...u, ...payload.user } : u
          );
          const activeUsers = nextUsers.filter((u) => u.status === 'active').length;
          const disabledUsers = nextUsers.filter((u) => u.status === 'disabled').length;
          const nextLogs = payload.logEntry
            ? [payload.logEntry, ...prev.loginLogs].slice(0, 100)
            : prev.loginLogs;
          return {
            ...prev,
            users: nextUsers,
            loginLogs: nextLogs,
            stats: {
              ...prev.stats,
              activeUsers,
              disabledUsers,
            },
          };
        });

        return payload.user;
      } finally {
        setSaving(false);
      }
    },
    [getAuthHeaders]
  );

  const saveSettings = useCallback(
    async (next: PublicSystemSettings): Promise<SystemSettings> => {
      setSaving(true);
      setError(null);
      try {
        const headers = await getAuthHeaders();
        const response = await fetch('/api/admin/settings', {
          method: 'PUT',
          headers,
          body: JSON.stringify(next),
        });
        const payload = (await response.json().catch(() => ({}))) as {
          settings?: SystemSettings;
          logEntry?: LoginLog;
          error?: string;
        };
        if (!response.ok || !payload.settings) {
          throw new Error(
            payload.error || `No pudimos guardar la configuración (HTTP ${response.status}).`
          );
        }

        setOverview((prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            settings: payload.settings!,
            loginLogs: payload.logEntry
              ? [payload.logEntry, ...prev.loginLogs].slice(0, 100)
              : prev.loginLogs,
          };
        });

        return payload.settings;
      } finally {
        setSaving(false);
      }
    },
    [getAuthHeaders]
  );

  return {
    overview,
    loading,
    saving,
    error,
    loadOverview,
    updateUser,
    saveSettings,
  };
}
