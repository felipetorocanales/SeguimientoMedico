import { ExternalLink, LogIn, Megaphone, UserCheck } from 'lucide-react';
import { getStandaloneUrl } from '../firebase';
import type { DemoAccountInfo } from '../types';

interface DemoBannerProps {
  isDemo: boolean;
  isSignedIn: boolean;
  demoAccount: DemoAccountInfo | null;
  authNotice: string | null;
  showOpenInBrowser: boolean;
  announcementEnabled?: boolean;
  announcementText?: string;
  onSignIn: () => void;
  onSwitchToPersonal: () => void;
}

export function DemoBanner({
  isDemo,
  isSignedIn,
  demoAccount,
  authNotice,
  showOpenInBrowser,
  announcementEnabled,
  announcementText,
  onSignIn,
  onSwitchToPersonal,
}: DemoBannerProps) {
  const standaloneUrl = getStandaloneUrl();
  const hasAnnouncement = Boolean(announcementEnabled && announcementText?.trim());

  if (!hasAnnouncement && !isDemo && !authNotice) {
    return null;
  }

  return (
    <>
      {hasAnnouncement && (
        <div className="announcement-banner" role="status">
          <Megaphone size={14} aria-hidden="true" style={{ flexShrink: 0 }} />
          <span>{announcementText}</span>
        </div>
      )}

      {(isDemo || authNotice) && (
        <div className="demo-banner" role="region" aria-label="Aviso de modo de uso">
          <div className="demo-banner-info">
            {isDemo ? (
              <span>
                <strong>Modo demostración</strong> · Datos ficticios de{' '}
                {demoAccount?.name || 'María Morales'} (separados de tu cuenta personal).
              </span>
            ) : (
              <span>{authNotice}</span>
            )}
          </div>
          <div className="demo-banner-actions">
            {authNotice && isDemo && (
              <span style={{ color: '#9a5a12', fontWeight: 500 }}>{authNotice}</span>
            )}
            {showOpenInBrowser && !isSignedIn && (
              <a
                href={standaloneUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-secondary btn-sm"
              >
                <ExternalLink size={14} />
                Abrir en el navegador para iniciar sesión
              </a>
            )}
            {isDemo &&
              (isSignedIn ? (
                <button
                  type="button"
                  id="btn-banner-my-account"
                  className="btn btn-primary btn-sm"
                  onClick={onSwitchToPersonal}
                >
                  <UserCheck size={14} />
                  Volver a mi cuenta
                </button>
              ) : (
                <button
                  type="button"
                  id="btn-banner-google-signin"
                  className="btn btn-primary btn-sm"
                  onClick={onSignIn}
                >
                  <LogIn size={14} />
                  Iniciar sesión con Google
                </button>
              ))}
          </div>
        </div>
      )}
    </>
  );
}
