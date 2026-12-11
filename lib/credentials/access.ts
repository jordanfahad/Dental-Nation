import 'server-only';
import { currentUser } from '@/lib/auth/role';
import type { Who } from '@/lib/smileclub/alerts';

/**
 * Who may use the Password credentials sub-tab: Mr Akbar, Dr Luvi, Gautam and
 * Ms Shadi by their named dashboard logins (lane_e.dashboard_users ids), and
 * Fahad on the main admin password. Every view by the four emails a one-time
 * code to all four; Fahad's views email the code to Fahad only (Fahad, 11 Dec 2026).
 */
export const CREDENTIAL_VIEWERS: Record<string, Who> = { '1': 'akbar', '2': 'luvi', '3': 'gautam', '5': 'shadi' };
export const ALERT_TO: readonly Who[] = ['akbar', 'luvi', 'gautam', 'shadi'];

export interface Viewer { who: Who; silent: boolean }

export async function credentialViewer(): Promise<Viewer | null> {
  const me = await currentUser();
  if (!me) return null;
  if (me.uid == null) return me.role === 'admin' ? { who: 'fahad', silent: true } : null;
  const who = CREDENTIAL_VIEWERS[me.uid];
  return who ? { who, silent: false } : null;
}
