<template>
  <!-- Contenedor fijo: la página siempre lo encuentra en su lugar -->
  <div class="pickup-sheet-host">
  <transition name="pickup-sheet">
    <div
      v-if="open"
      ref="sheet"
      class="pickup-sheet"
      :class="{ 'is-on-top': appendToBody }"
      @keydown.esc="$emit('close')"
    >
      <div class="pickup-sheet__backdrop" aria-hidden="true" @click="$emit('close')"></div>

      <div
        ref="panel"
        class="pickup-sheet__panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="pickup-sheet-title"
        aria-describedby="pickup-sheet-desc"
        tabindex="-1"
      >
        <span class="pickup-sheet__handle" aria-hidden="true"></span>

        <div class="pickup-sheet__header">
          <h2 id="pickup-sheet-title" class="pickup-sheet__title">Elige tu sede</h2>
          <button type="button" class="pickup-sheet__close" aria-label="Cerrar" @click="$emit('close')">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        </div>
        <p id="pickup-sheet-desc" class="pickup-sheet__desc">Selecciona dónde recogerás tu pedido.</p>

        <ul v-if="offices.length" class="pickup-sheet__list">
          <li v-for="office in offices" :key="office.id">
            <button
              type="button"
              class="pickup-sheet__option"
              :class="{ 'is-selected': isSelected(office) }"
              :aria-pressed="String(isSelected(office))"
              @click="$emit('select', office.id)"
            >
              <svg class="pickup-sheet__pin" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z" />
                <circle cx="12" cy="10" r="2.4" />
              </svg>
              <span class="pickup-sheet__text">
                <span class="pickup-sheet__name">{{ office.name }}</span>
                <span v-if="office.address" class="pickup-sheet__address">{{ office.address }}</span>
              </span>
              <svg v-if="isSelected(office)" class="pickup-sheet__check" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M5 12.5l4.5 4.5L19 7.5" />
              </svg>
            </button>
          </li>
        </ul>

        <p v-else class="pickup-sheet__empty">No hay sedes disponibles en este momento.</p>
      </div>
    </div>
  </transition>
  </div>
</template>

<script>
/**
 * Hoja inferior (bottom sheet) para elegir la sede de recojo en móvil.
 * Solo presenta y emite: el checkout decide qué hacer con la sede elegida.
 *
 * @emits select (officeId) al tocar una sede
 * @emits close al tocar el fondo, la X o pulsar Esc
 */
export default {
  name: "PickupPointSheet",
  props: {
    open: { type: Boolean, default: false },
    offices: { type: Array, default: () => [] },
    selectedId: { type: [String, Number], default: "" },
    // Al abrirse, la hoja se lleva a <body> para quedar por encima de la barra
    // inferior y de cualquier contenedor de la página que la recorte
    appendToBody: { type: Boolean, default: false },
  },
  beforeDestroy() {
    const sheet = this.$refs.sheet;
    if (this.appendToBody && sheet && sheet.parentNode === document.body) document.body.removeChild(sheet);
  },
  watch: {
    open(isOpen) {
      if (isOpen) {
        // Solo se mueve la hoja abierta; al cerrarse, Vue la quita de donde esté
        if (this.appendToBody) {
          this.$nextTick(() => {
            if (this.$refs.sheet && this.$refs.sheet.parentNode !== document.body) document.body.appendChild(this.$refs.sheet);
          });
        }
        // El foco entra al diálogo para que Esc y los lectores de pantalla funcionen,
        // y al cerrar vuelve al control que lo abrió
        this.returnFocusTo = document.activeElement;
        this.$nextTick(() => this.$refs.panel && this.$refs.panel.focus());
      } else if (this.returnFocusTo && this.returnFocusTo.isConnected) {
        this.returnFocusTo.focus();
        this.returnFocusTo = null;
      }
    },
  },
  methods: {
    isSelected(office) {
      return this.selectedId !== "" && String(office.id) === String(this.selectedId);
    },
  },
};
</script>

<style scoped>
.pickup-sheet-host {
  display: contents;
}

.pickup-sheet.is-on-top {
  z-index: 3000;
}

.pickup-sheet {
  position: fixed;
  inset: 0;
  z-index: 60;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  font-family: "Segoe UI", -apple-system, BlinkMacSystemFont, Roboto, "Helvetica Neue", Arial, sans-serif;
}

.pickup-sheet__backdrop {
  position: absolute;
  inset: 0;
  background: rgba(35, 31, 36, 0.45);
}

.pickup-sheet__panel {
  position: relative;
  display: flex;
  flex-direction: column;
  max-height: 85%;
  padding: 8px 16px calc(20px + env(safe-area-inset-bottom, 0px));
  overflow-y: auto;
  overscroll-behavior: contain;
  border-radius: 20px 20px 0 0;
  background: #fff;
  box-shadow: 0 -8px 24px rgba(0, 0, 0, 0.12);
  outline: none;
}

.pickup-sheet__handle {
  align-self: center;
  width: 44px;
  height: 4px;
  margin-bottom: 12px;
  border-radius: 4px;
  background: #d9d3d7;
}

.pickup-sheet__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.pickup-sheet__title {
  margin: 0;
  color: #1a1a1a;
  font-size: 1.25rem;
  font-weight: 700;
}

.pickup-sheet__close {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  flex-shrink: 0;
  padding: 0;
  border: 0;
  border-radius: 10px;
  background: #f4f1f3;
  color: #1a1a1a;
  cursor: pointer;
}

.pickup-sheet__close svg,
.pickup-sheet__pin,
.pickup-sheet__check {
  width: 22px;
  height: 22px;
  flex-shrink: 0;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.6;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.pickup-sheet__desc {
  margin: 4px 0 14px;
  color: #6b6b6b;
  font-size: 0.9rem;
}

.pickup-sheet__list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.pickup-sheet__option {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  min-height: 62px;
  padding: 10px 14px;
  border: 1px solid #ece4e9;
  border-radius: 12px;
  background: #fff;
  color: #1a1a1a;
  font: inherit;
  text-align: left;
  cursor: pointer;
  transition: border-color 0.15s ease, background-color 0.15s ease;
}

.pickup-sheet__option:hover {
  border-color: #f8bbd0;
}

.pickup-sheet__option.is-selected {
  border-color: #d81b60;
  background: #fdf0f5;
}

.pickup-sheet__option:focus-visible,
.pickup-sheet__close:focus-visible {
  outline: 2px solid #d81b60;
  outline-offset: 2px;
}

.pickup-sheet__pin,
.pickup-sheet__check {
  color: #ad1457;
}

.pickup-sheet__text {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.pickup-sheet__name {
  font-size: 0.95rem;
  font-weight: 700;
}

.pickup-sheet__address {
  color: #6b6b6b;
  font-size: 0.82rem;
}

.pickup-sheet__empty {
  margin: 8px 0;
  color: #6b6b6b;
  font-size: 0.9rem;
}

/* Entrada: el fondo aparece y el panel sube */
.pickup-sheet-enter-active,
.pickup-sheet-leave-active {
  transition: opacity 0.2s ease;
}

.pickup-sheet-enter-active .pickup-sheet__panel,
.pickup-sheet-leave-active .pickup-sheet__panel {
  transition: transform 0.25s ease;
}

.pickup-sheet-enter,
.pickup-sheet-leave-to {
  opacity: 0;
}

.pickup-sheet-enter .pickup-sheet__panel,
.pickup-sheet-leave-to .pickup-sheet__panel {
  transform: translateY(100%);
}

/* En pantallas grandes (p. ej. Mis compras en web) la lista se muestra como diálogo centrado */
@media (min-width: 768px) {
  .pickup-sheet {
    align-items: center;
    justify-content: center;
    padding: 24px;
  }

  .pickup-sheet__panel {
    width: 100%;
    max-width: 480px;
    max-height: 80vh;
    padding-bottom: 20px;
    border-radius: 16px;
  }

  .pickup-sheet__handle {
    display: none;
  }

  .pickup-sheet-enter .pickup-sheet__panel,
  .pickup-sheet-leave-to .pickup-sheet__panel {
    transform: translateY(16px);
  }
}

@media (prefers-reduced-motion: reduce) {
  .pickup-sheet-enter-active,
  .pickup-sheet-leave-active,
  .pickup-sheet-enter-active .pickup-sheet__panel,
  .pickup-sheet-leave-active .pickup-sheet__panel {
    transition: none;
  }
}
</style>
