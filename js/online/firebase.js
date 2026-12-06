/**
 * online/firebase.js — Dueño: Samu
 * Inicializa Firebase con el SDK por CDN (módulos ES, sin npm ni bundler) e inicia sesión anónima.
 */
import { firebaseConfig } from './firebase-config.js';

export const FIREBASE_VERSION = '10.12.2';

export const firebaseListo = Boolean(
  firebaseConfig?.apiKey && firebaseConfig?.databaseURL && firebaseConfig?.projectId,
);

let promesaDatabaseSdk = null;
let promesaConexion = null;

/** Carga perezosa y cacheada del SDK modular de Realtime Database desde gstatic. */
export async function cargarDatabaseSdk() {
  if (!promesaDatabaseSdk) {
    promesaDatabaseSdk = import(
      `https://www.gstatic.com/firebasejs/${FIREBASE_VERSION}/firebase-database.js`
    ).catch((error) => {
      promesaDatabaseSdk = null;
      throw error;
    });
  }
  return promesaDatabaseSdk;
}

/** Inicializa Firebase App + Auth anónima + Realtime Database y devuelve { app, auth, db, uid }. */
export async function conectar() {
  if (!firebaseListo) {
    throw new Error('Modo online pendiente de configurar: pega tus credenciales en js/online/firebase-config.js.');
  }

  if (!promesaConexion) {
    promesaConexion = (async () => {
      const base = `https://www.gstatic.com/firebasejs/${FIREBASE_VERSION}`;
      const [appSdk, authSdk, dbSdk] = await Promise.all([
        import(`${base}/firebase-app.js`),
        import(`${base}/firebase-auth.js`),
        cargarDatabaseSdk(),
      ]);

      const app = appSdk.getApps().length ? appSdk.getApp() : appSdk.initializeApp(firebaseConfig);
      const auth = authSdk.getAuth(app);
      if (typeof auth.authStateReady === 'function') await auth.authStateReady();
      const usuario = auth.currentUser ?? (await authSdk.signInAnonymously(auth)).user;
      const db = dbSdk.getDatabase(app);

      return { app, auth, db, uid: usuario.uid };
    })().catch((error) => {
      promesaConexion = null;
      throw error;
    });
  }

  return promesaConexion;
}
