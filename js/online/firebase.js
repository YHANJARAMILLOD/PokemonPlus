/**
 * online/firebase.js — Dueño: Samu
 * Inicializa Firebase con el SDK por CDN (módulos ES, sin npm ni bundler) e inicia sesión anónima.
 *
 * TODO (Samu): descomentar cuando firebase-config.js tenga datos. Usar la misma versión en los 3 imports.
 */
import { firebaseConfig } from './firebase-config.js';

// import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
// import { getAuth, signInAnonymously } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
// import { getDatabase } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js';

export const firebaseListo = Boolean(firebaseConfig.databaseURL);

/** TODO (Samu): initializeApp + signInAnonymously; devuelve { db, uid }. */
export async function conectar() {
  throw new Error('Firebase aún no está configurado (ver README, sección Firebase)');
}
