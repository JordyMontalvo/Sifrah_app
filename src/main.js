import Vue from "vue";
import App from "./App.vue";
import router from "./router";
import store from "./store";
import api from "./api";
import GAuth from "vue-google-oauth2";
import * as Sentry from "@sentry/vue";
import { Integrations } from "@sentry/tracing";
import { startVersionCheck } from "./utils/version-check";



Vue.config.productionTip = false;

// Deshabilitar todos los logs en producción
if (process.env.NODE_ENV === 'production') {
  console.log = () => {};
  console.warn = () => {};
  console.error = () => {};
  console.info = () => {};
  console.debug = () => {};
}


const gauthOption = {
  clientId:
    "511469100162-s6f2f9qbkr533hbvaoevbr6m0mhfdrvk.apps.googleusercontent.com",
  scope: "profile email",
  prompt: "select_account",
};
Vue.use(GAuth, gauthOption);

Sentry.init({
  Vue,
  dsn: "https://9af376f4cdcbfb9a945fc2668bc6addd@o4511123210436608.ingest.us.sentry.io/4511123448070144",
  integrations: [
    new Integrations.BrowserTracing({
      routingInstrumentation: Sentry.vueRouterInstrumentation(router),
      tracingOrigins: ["localhost", /^\//],
    }),
  ],

  // Set tracesSampleRate to 1.0 to capture 100%
  // of transactions for performance monitoring.
  // We recommend adjusting this value in production
  tracesSampleRate: 1.0,
});


// ¿Es el componente de página que monta el router (no uno interno, como una tarjeta)?
function isRouteComponent(vm) {
  if (!vm.$route) return false;
  return vm.$route.matched.some((record) => Object.values(record.instances).includes(vm));
}

// Global Mixin para logout y scroll
Vue.mixin({
  mounted() {
    // Scroll hacia arriba solo al montar una página. Los componentes internos
    // (p. ej. el selector de cantidad al agregar un producto) se montan con la
    // página ya en uso y no deben mover el scroll.
    if (!isRouteComponent(this)) return;

    this.scrollToTop();
    
    // Scroll adicional después de que el DOM esté completamente cargado
    this.$nextTick(() => {
      setTimeout(() => {
        this.scrollToTop();
      }, 200);
    });
  },
  
  methods: {
    // Método helper para scroll hacia arriba
    scrollToTop() {
      // Método más agresivo para móviles
      try {
        // Método 1: Scroll inmediato
        window.scrollTo(0, 0);
        document.documentElement.scrollTop = 0;
        document.body.scrollTop = 0;
        
        // Método 2: Para contenedores con scroll
        const scrollableElements = document.querySelectorAll('[style*="overflow"], .scrollable, .content');
        scrollableElements.forEach(el => {
          if (el.scrollTop > 0) {
            el.scrollTop = 0;
          }
        });
        
        // Método 3: Scroll suave para móviles
        if (window.scrollTo) {
          window.scrollTo({
            top: 0,
            left: 0,
            behavior: 'auto' // Cambiado a 'auto' para ser más inmediato
          });
        }
        
        // Método 4: Forzar scroll en el viewport
        if (window.pageYOffset > 0) {
          window.scrollTo(0, 0);
        }
        
        console.log('Scroll to top ejecutado');
      } catch (error) {
        console.warn('Error en scrollToTop:', error);
      }
    },
    
    logout() {
      // Limpiar todos los mensajes de notificación del DOM
      const notifications = document.querySelectorAll('.affiliation-required-notification, .affiliation-notification');
      notifications.forEach(notification => {
        if (notification.parentElement) {
          notification.remove();
        }
      });
      
      // Limpiar store
      this.$store.dispatch('clearState');
      
      // Limpiar localStorage
      localStorage.clear();
      
      // Logout en API
      api.logout(this.session);

      // Redirigir según el tipo de usuario
      const office = localStorage.getItem("office");
      if (office == "true") {
        const office_id = localStorage.getItem("office_id");
        const path = localStorage.getItem("path");
        const url = `/login/${office_id}?path=${path}`;
        this.$router.push(url);
      } else {
        this.$router.push("/login");
      }
    },
    logout2() {
      // Limpiar todos los mensajes de notificación del DOM
      const notifications = document.querySelectorAll('.affiliation-required-notification, .affiliation-notification');
      notifications.forEach(notification => {
        if (notification.parentElement) {
          notification.remove();
        }
      });
      
      // Limpiar store
      this.$store.dispatch('clearState');
      
      // Limpiar localStorage
      localStorage.clear();
      
      // Logout en API
      api.logout(this.session);

      // Redirigir a login
      this.$router.push("/login");
    },
  },
  
  // Watcher para cambios de ruta
  watch: {
    '$route': {
      handler(to, from) {
        // Scroll hacia arriba cuando cambia la ruta (una sola vez, desde la página)
        if (!isRouteComponent(this)) return;
        this.$nextTick(() => {
          setTimeout(() => {
            this.scrollToTop();
          }, 100);
        });
      },
      immediate: false,
      deep: true
    }
  }
});

// Modo oscuro/claro toggle
function setTheme(theme) {
  if (theme === "dark") {
    document.body.classList.add("dark-mode");
    document.body.classList.remove("light-mode");
    localStorage.setItem("theme", "dark");
  } else {
    document.body.classList.remove("dark-mode");
    document.body.classList.add("light-mode");
    localStorage.setItem("theme", "light");
  }
}

// Inicializar tema al cargar
const savedTheme =
  localStorage.getItem("theme") ||
  (window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light");
setTheme(savedTheme);

// Método global para cambiar tema
document.setTheme = setTheme;

function getOfficeEmbedBootstrap() {
  const path = window.location.pathname || "";
  const params = new URLSearchParams(window.location.search || "");
  const embedDni = params.get("dni") ? String(params.get("dni")).trim() : "";
  const isLoginEmbed =
    path.startsWith("/login/") &&
    (params.get("office_id") || params.get("embed") === "office" || path.split("/")[2]);
  const isSudoLogin =
    path === "/sudo-login" &&
    params.get("session") &&
    (params.get("embed") === "office" || params.get("office_id"));
  const isOfficeEmbedRoute =
    path === "/office/embed" &&
    params.get("dni") &&
    (params.get("embed") === "office" || params.get("office_id"));
  return {
    isOfficeEmbed: !!(isLoginEmbed || isSudoLogin || isOfficeEmbedRoute) && !!embedDni,
    embedDni,
  };
}

// Función para inicializar la aplicación después de restaurar el estado
async function initializeApp() {
  try {
    const { isOfficeEmbed, embedDni } = getOfficeEmbedBootstrap();
    if (isOfficeEmbed) {
      await store.dispatch("resetForOfficeEmbed", embedDni);
    } else {
      await store.dispatch("restoreState");
    }
    
    // Crear la instancia de Vue después de restaurar el estado
    new Vue({
      router,
      store,
      render: (h) => h(App),
    }).$mount("#app");
  } catch (error) {
    console.error('Error al inicializar la aplicación:', error);
    // Crear la instancia de Vue incluso si hay error
    new Vue({
      router,
      store,
      render: (h) => h(App),
    }).$mount("#app");
  }
}

// Inicializar la aplicación
initializeApp();
startVersionCheck();
