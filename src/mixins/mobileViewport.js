/**
 * Expone `isMobileViewport` (reactivo) para vistas que cambian de estructura
 * en móvil, no solo de estilo. Usa matchMedia, así que solo reacciona al
 * cruzar el punto de corte y no en cada evento resize.
 *
 * El punto de corte coincide con los @media (max-width: 767px) de los estilos.
 */
export const MOBILE_QUERY = "(max-width: 767px)";

export default {
  data() {
    return {
      isMobileViewport: window.matchMedia(MOBILE_QUERY).matches,
    };
  },

  mounted() {
    this.mobileViewportQuery = window.matchMedia(MOBILE_QUERY);
    this.mobileViewportQuery.addEventListener("change", this.onMobileViewportChange);
  },

  beforeDestroy() {
    if (this.mobileViewportQuery) {
      this.mobileViewportQuery.removeEventListener("change", this.onMobileViewportChange);
    }
  },

  methods: {
    onMobileViewportChange(event) {
      this.isMobileViewport = event.matches;
    },
  },
};
