import {createClient} from '@supabase/supabase-js';

// Wartości pochodzą z host-games/.env (Vite wstawia je do bundla podczas builda)
const url = import.meta.env.VITE_SUPABASE_URL as string;
const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string;

// Gra uruchomiona lokalnie (localhost / 127.0.0.1) korzysta z testowej kopii bazy (schemat "test"),
// wdrożona - z produkcyjnej (schemat "public"). Storage i Edge Function są wspólne.
const LOCAL_HOSTS = ['localhost', '127.0.0.1', '[::1]'];
export const isTestDb = typeof window !== 'undefined' && LOCAL_HOSTS.includes(window.location.hostname);
export const dbSchema = isTestDb ? 'test' : 'public';

// Gry nie logują użytkowników, więc nie trzymamy sesji w przeglądarce
export const supabase = createClient(url, publishableKey, {
  auth: {persistSession: false, autoRefreshToken: false},
  db: {schema: dbSchema}
});

const MEDIA_BUCKET = 'games';

/**
 * Publiczny URL pliku z bucketa "games", np.
 * mediaUrl('potoczna-potyczka/sounds/round.mp3')
 */
export const mediaUrl = (path: string) =>
  supabase.storage.from(MEDIA_BUCKET).getPublicUrl(path).data.publicUrl;
