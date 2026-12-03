// Cierre automático de sesión del socio (inactividad, regreso a la pestaña y
// sesiones invalidadas en el servidor).
//
// La última actividad se guarda con su hora en localStorage, compartida entre
// pestañas. Al volver a SIFRAH (otra pestaña, otra app, celular bloqueado) se
// compara primero el tiempo transcurrido y recién después se cuenta la
// interacción: antes, el primer toque al volver reiniciaba el contador y la
// sesión seguía abierta.
import axios from "axios";

export const IDLE_TIMEOUT_MS = 15 * 60 * 1000; // 15 minutos (inactividad o tiempo fuera de la pestaña)
const ACTIVITY_KEY = "sifrah_last_activity";

// Identifica la sesión sin guardar el token completo una segunda vez
function fingerprint(session) {
  return String(session || "").slice(-12);
}

export function currentSession(store) {
  return (store && store.state && store.state.session) || localStorage.getItem("session") || null;
}

export function readLastActivity(session) {
  try {
    const rec = JSON.parse(localStorage.getItem(ACTIVITY_KEY) || "null");
    if (!rec || rec.s !== fingerprint(session)) return null;
    const t = Number(rec.t);
    return Number.isFinite(t) ? t : null;
  } catch (e) {
    return null;
  }
}

export function writeLastActivity(session, t = Date.now()) {
  try {
    localStorage.setItem(ACTIVITY_KEY, JSON.stringify({ s: fingerprint(session), t }));
  } catch (e) {
    // sin almacenamiento disponible: el servidor sigue aplicando el límite
  }
}

/** true si la sesión lleva más de 15 min sin actividad (en esta o en otra pestaña). */
export function isIdleExpired(session, now = Date.now()) {
  const last = readLastActivity(session);
  if (last == null) return false; // sesión nueva o sin registro: se registra en ese momento
  return now - last > IDLE_TIMEOUT_MS;
}

/** Consulta al servidor si la sesión sigue siendo válida (socio eliminado/bloqueado, vencida…). */
export async function pingSession(session) {
  const { data } = await axios.get("/app/session-ping", { params: { session } });
  return !(data && data.error && data.msg === "invalid session");
}

let interceptorInstalled = false;

/** Cualquier respuesta "invalid session" de la API cierra la sesión en el navegador. */
export function installInvalidSessionInterceptor(onInvalid) {
  if (interceptorInstalled) return;
  interceptorInstalled = true;
  axios.interceptors.response.use((response) => {
    const data = response && response.data;
    if (data && data.error === true && data.msg === "invalid session" && localStorage.getItem("session")) {
      onInvalid();
    }
    return response;
  });
}
