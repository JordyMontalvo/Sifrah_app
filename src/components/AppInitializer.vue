<template>
  <div v-if="!initialized" class="app-initializer">
    <div class="loading-container">
      <div class="loading-spinner"></div>
      <p>Inicializando aplicación...</p>
    </div>
  </div>
  <div v-else>
    <slot />
  </div>
</template>

<script>
import api from "@/api";
import {
  currentSession,
  writeLastActivity,
  readLastActivity,
  isIdleExpired,
  pingSession,
  installInvalidSessionInterceptor,
} from "@/sessionGuard";

const ACTIVITY_EVENTS = ['mousedown', 'mousemove', 'keydown', 'scroll', 'wheel', 'touchstart'];
const ACTIVITY_WRITE_EVERY_MS = 5 * 1000;   // registrar actividad como máximo cada 5 s
const SERVER_TOUCH_EVERY_MS = 4 * 60 * 1000; // mantener viva la sesión en el servidor mientras hay actividad
const RETURN_CHECK_EVERY_MS = 15 * 1000;     // validar en el servidor al volver, como máximo cada 15 s
const IDLE_CHECK_EVERY_MS = 20 * 1000;       // revisión periódica con la pestaña abierta

export default {
  name: 'AppInitializer',
  data() {
    return {
      initialized: false,
      idleInterval: null,
      lastActivityWrite: 0,
      lastServerTouch: 0,
      lastReturnCheck: 0,
      expiring: false,
    }
  },
  async created() {
    try {
      console.log('AppInitializer: Iniciando verificación de estado...');
      
      // Esperar un poco para que el router se inicialice completamente
      await this.$nextTick();
      await this.loadSocialLinks();
      
      // Verificar si hay una sesión activa
      const session = this.$store.state.session || localStorage.getItem('session');
      
      if (session) {
        console.log('AppInitializer: Sesión encontrada, verificando estado en servidor...');
        
        let affiliated = null;
        
        try {
          // Obtener datos frescos del servidor
          const { data } = await api.Afiliation.GET(session);
          
          if (data && !data.error) {
            console.log('AppInitializer: Datos de usuario actualizados desde servidor');
            
            // Actualizar store con datos frescos
            const userInfo = data;
            
            if (userInfo.name) this.$store.commit("SET_NAME", userInfo.name);
            if (userInfo.lastName) this.$store.commit("SET_LAST_NAME", userInfo.lastName);
            if (userInfo.email) this.$store.commit("SET_EMAIL", userInfo.email);
            if (userInfo.photo) this.$store.commit("SET_PHOTO", userInfo.photo);
            if (userInfo.plan) this.$store.commit("SET_PLAN", userInfo.plan);
            if (userInfo.total_points !== undefined) this.$store.commit("SET_TOTAL_POINTS", userInfo.total_points);
            
            // Establecer estado de afiliación y otros campos
            this.$store.commit("SET_AFFILIATED", userInfo.affiliated);
            
            if (userInfo.tree !== undefined) this.$store.commit("SET_TREE", userInfo.tree);
            if (userInfo.activated !== undefined) this.$store.commit("SET_ACTIVATED", userInfo.activated);
            if (userInfo._activated !== undefined) this.$store.commit("SET__ACTIVATED", userInfo._activated);
            if (userInfo.country) this.$store.commit("SET_COUNTRY", userInfo.country);
            if (userInfo.balance !== undefined) this.$store.commit("SET_BALANCE", userInfo.balance);
            if (userInfo._balance !== undefined) this.$store.commit("SET__BALANCE", userInfo._balance);
            
            // Usar el valor fresco de afiliación
            affiliated = userInfo.affiliated;
            
            // Esperar a que el store se actualice
            await this.$nextTick();
            
          } else if (data && data.error && data.msg === 'invalid session') {
             console.error('AppInitializer: Invalid session detected. Logging out.');
             this.$store.dispatch('clearState');
             localStorage.clear();
             this.initialized = true;
             // En páginas públicas (tienda compartida, libro de reclamaciones…) solo se
             // limpia la sesión vencida: el visitante sigue en la página que abrió.
             if (!this.isPublicRoute()) {
               alert('Tu sesión ha finalizado. Por favor, vuelve a iniciar sesión.');
               this.$router.push('/login');
             }
             this.setupInactivityTimeout();
             return;
          } else {
             console.warn('AppInitializer: No se pudieron obtener datos frescos, usando caché local');
             throw new Error('API Error or no data');
          }
        } catch (e) {
          console.error('AppInitializer: Error al obtener datos del servidor:', e);
          // Fallback a lógica original (localStorage/Store actual)
          if (this.$store.state.affiliated !== null && this.$store.state.affiliated !== undefined) {
            affiliated = this.$store.state.affiliated;
          } else {
            const localAffiliated = localStorage.getItem('affiliated');
            affiliated = localAffiliated === 'true';
            if (affiliated !== null) {
              this.$store.commit('SET_AFFILIATED', affiliated);
            }
          }
        }
        
        console.log('AppInitializer: Estado de afiliación final:', affiliated);
        console.log('AppInitializer: Ruta actual:', this.$route.path);
        console.log('AppInitializer: Store state:', {
          session: this.$store.state.session,
          affiliated: this.$store.state.affiliated
        });
        console.log('AppInitializer: localStorage:', {
          session: localStorage.getItem('session'),
          affiliated: localStorage.getItem('affiliated')
        });
        
        // Permitir acceso a registro con código de referido incluso con sesión activa
        if (this.$route.path.startsWith('/register/')) {
          console.log('AppInitializer: Permitiendo acceso a registro con código de referido a pesar de sesión activa');
          // No redirigir
        }
        // Si está afiliado y está en la página de afiliación, redirigir al dashboard
        else if (affiliated && this.$route.path === '/affiliation') {
          console.log('AppInitializer: Usuario afiliado, redirigiendo a dashboard...');
          this.$router.push('/dashboard');
        }
        // Si está afiliado y está en la raíz, redirigir al dashboard
        else if (affiliated && this.$route.path === '/') {
          console.log('AppInitializer: Usuario afiliado en raíz, redirigiendo a dashboard...');
          this.$router.push('/dashboard');
        }
        // Solo redirigir si es necesario y no estamos ya en la ruta correcta
        // Permitir acceso a checkout y activation para que usuarios nuevos puedan pagar su paquete de afiliación
        else if (!affiliated) {
          const allowedRoutesForNonAffiliated = ['/affiliation', '/profile', '/password', '/security', '/checkout', '/activation', '/terminos', '/privacidad', '/terms', '/privacy', '/libro-de-reclamaciones', '/reclamaciones'];
          if (!allowedRoutesForNonAffiliated.includes(this.$route.path)) {
            console.log('AppInitializer: Usuario no afiliado, redirigiendo a affiliation...');
            this.$router.push('/affiliation');
          }
        }
      } else {
        console.log('AppInitializer: No hay sesión activa');
        
        // Permitir acceso directo a registro con código de referido sin redireccionar
        if (this.$route.path.startsWith('/register/')) {
          console.log('AppInitializer: Permitiendo acceso directo a registro con código de referido sin sesión activa');
          // No redirigir
        }
        // Permitir acceso a tienda compartida sin sesión
        else if (this.$route.path.startsWith('/tienda/')) {
          console.log('AppInitializer: Permitiendo acceso a tienda compartida sin sesión');
          // No redirigir
        }
        else if (['/terminos', '/privacidad', '/terms', '/privacy', '/libro-de-reclamaciones', '/reclamaciones'].includes(this.$route.path)) {
          // Documentos legales públicos y Libro de Reclamaciones
        }
        // Si no hay sesión y no está en login, redirigir a login
        else if (this.$route.path !== '/login' && this.$route.path !== '/welcome' && this.$route.path !== '/register' && this.$route.path !== '/remember' && this.$route.path !== '/reset-password') {
          console.log('AppInitializer: No hay sesión, redirigiendo a login...');
          this.$router.push('/login');
        }
      }
      
      this.initialized = true;
      this.setupInactivityTimeout();
      console.log('AppInitializer: Inicialización completada');
      
    } catch (error) {
      console.error('AppInitializer: Error durante la inicialización:', error);
      this.initialized = true; // Continuar aunque haya error
    }
  },
  
  beforeDestroy() {
    this.clearInactivityTimeout();
  },
  
  // También verificar cuando cambie la ruta
  watch: {
    '$route'(to, from) {
      console.log('AppInitializer: Ruta cambiada de', from.path, 'a', to.path);
      
      // Solo verificar si ya está inicializado
      if (this.initialized) {
        this.checkAndRedirect();
      }
    }
  },
  
  methods: {
    async loadSocialLinks() {
      try {
        const { data } = await api.socialLinks();
        if (data && !data.error && data.links) {
          this.$store.commit("SET_SOCIAL_LINKS", data.links);
        }
      } catch (err) {
        console.warn("AppInitializer: No se pudieron cargar los enlaces de redes", err);
      }
    },
    // Cierre automático de sesión: inactividad de 15 min, regreso a la pestaña tras
    // 15 min fuera y sesiones que el servidor ya no reconoce (ver src/sessionGuard.js).
    setupInactivityTimeout() {
      this.onActivity = this.onActivity.bind(this);
      this.onReturn = this.onReturn.bind(this);
      this.onVisibility = this.onVisibility.bind(this);
      this.onStorage = this.onStorage.bind(this);

      // Los listeners quedan activos toda la vida de la app (también tras volver a iniciar sesión)
      ACTIVITY_EVENTS.forEach((event) => window.addEventListener(event, this.onActivity, { passive: true }));
      document.addEventListener('visibilitychange', this.onVisibility);
      window.addEventListener('focus', this.onReturn);
      window.addEventListener('pageshow', this.onReturn);
      window.addEventListener('storage', this.onStorage);
      installInvalidSessionInterceptor(() => this.expireSession('closed'));

      this.idleInterval = setInterval(() => {
        const s = currentSession(this.$store);
        if (s && isIdleExpired(s)) this.expireSession('idle');
      }, IDLE_CHECK_EVERY_MS);

      const session = currentSession(this.$store);
      if (session && readLastActivity(session) == null) writeLastActivity(session);
      // Si ya venció mientras la app estaba cerrada, se cierra antes de usarla
      if (session && isIdleExpired(session)) this.expireSession('idle');
    },
    clearInactivityTimeout() {
      ACTIVITY_EVENTS.forEach((event) => window.removeEventListener(event, this.onActivity));
      document.removeEventListener('visibilitychange', this.onVisibility);
      window.removeEventListener('focus', this.onReturn);
      window.removeEventListener('pageshow', this.onReturn);
      window.removeEventListener('storage', this.onStorage);
      if (this.idleInterval) clearInterval(this.idleInterval);
    },
    onActivity() {
      const session = currentSession(this.$store);
      if (!session || this.expiring) return;
      // Primero se mira cuánto tiempo pasó: el primer toque al volver no reinicia el contador
      if (isIdleExpired(session)) {
        this.expireSession('idle');
        return;
      }
      const now = Date.now();
      if (now - this.lastActivityWrite > ACTIVITY_WRITE_EVERY_MS) {
        this.lastActivityWrite = now;
        writeLastActivity(session, now);
      }
      // Mientras el socio está activo, el servidor también debe saberlo
      if (now - this.lastServerTouch > SERVER_TOUCH_EVERY_MS) {
        this.lastServerTouch = now;
        this.checkWithServer(session);
      }
    },
    onVisibility() {
      if (document.visibilityState === 'visible') this.onReturn();
    },
    onReturn() {
      const session = currentSession(this.$store);
      if (!session || this.expiring) return;
      if (isIdleExpired(session)) {
        this.expireSession('idle');
        return;
      }
      const now = Date.now();
      if (now - this.lastReturnCheck > RETURN_CHECK_EVERY_MS) {
        this.lastReturnCheck = now;
        this.checkWithServer(session);
      }
    },
    onStorage(e) {
      // Se cerró la sesión en otra pestaña: esta también sale
      if ((e.key === 'session' || e.key === null) && !localStorage.getItem('session') && this.$store.state.session) {
        this.$store.dispatch('clearState');
        if (!this.isPublicRoute() && this.$route.path !== '/login') this.$router.push('/login');
      }
    },
    async checkWithServer(session) {
      try {
        const valid = await pingSession(session);
        if (!valid) this.expireSession('closed');
      } catch (e) {
        // Sin conexión: se vuelve a intentar en la próxima actividad o regreso
      }
    },
    isPublicRoute() {
      return this.$route.matched.some((r) => r.meta && r.meta.public) || this.$route.path.startsWith('/tienda/');
    },
    expireSession(reason) {
      if (this.expiring) return;
      const session = currentSession(this.$store);
      if (!session) return;
      this.expiring = true;
      console.log('AppInitializer: cierre automático de sesión:', reason);

      // Usuarios de oficina (PDE) vuelven a su pantalla de ingreso
      const isOffice = localStorage.getItem('office') === 'true';
      const officeId = localStorage.getItem('office_id');
      const officePath = localStorage.getItem('path');

      this.$store.dispatch('clearState');
      localStorage.clear();
      api.logout(session).catch(() => {});

      const publicRoute = this.isPublicRoute();
      if (!publicRoute) {
        alert(
          reason === 'idle'
            ? 'Tu sesión se cerró por inactividad. Por favor, vuelve a iniciar sesión.'
            : 'Tu sesión ha finalizado. Por favor, vuelve a iniciar sesión.'
        );
        const target = isOffice && officeId ? `/login/${officeId}?path=${officePath || ''}` : '/login';
        if (this.$route.fullPath !== target) this.$router.push(target).catch(() => {});
      }
      this.expiring = false;
    },
    checkAndRedirect() {
      const session = this.$store.state.session || localStorage.getItem('session');
      
      if (session) {
        const affiliated = this.$store.state.affiliated !== null 
          ? this.$store.state.affiliated 
          : (localStorage.getItem('affiliated') === 'true');
        
        // Permitir acceso a registro con código de referido incluso con sesión activa
        if (this.$route.path.startsWith('/register/')) {
          console.log('AppInitializer: Permitiendo acceso a registro con código de referido a pesar de sesión activa');
          // No redirigir
          return;
        }
        
        // Si no está afiliado y no está en una ruta permitida
        // Permitir acceso a checkout y activation para que usuarios nuevos puedan pagar su paquete de afiliación
        const allowedRoutesForNonAffiliated = ['/affiliation', '/profile', '/password', '/security', '/checkout', '/activation', '/terminos', '/privacidad', '/terms', '/privacy'];
        if (!affiliated && !allowedRoutesForNonAffiliated.includes(this.$route.path)) {
          console.log('AppInitializer: Redirección por cambio de ruta - usuario no afiliado');
          this.$router.push('/affiliation');
        }
        // IMPORTANTE: NO redirigir usuarios afiliados desde afiliación
        // Ellos pueden querer acceder para ver historial
      }
    }
  }
}
</script>

<style scoped>
.app-initializer {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 9999;
}

.loading-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
}

.loading-spinner {
  width: 50px;
  height: 50px;
  border: 4px solid #f3f3f3;
  border-top: 4px solid #e91e63;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin-bottom: 20px;
}

.loading-container p {
  color: #666;
  font-size: 16px;
  margin: 0;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}
</style>
