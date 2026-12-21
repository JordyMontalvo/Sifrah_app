<template>
  <section class="m-accordion">
    <button
      type="button"
      class="m-accordion__toggle"
      :aria-expanded="String(isOpen)"
      :aria-controls="panelId"
      @click="isOpen = !isOpen"
    >
      <span v-if="$slots.icon" class="m-accordion__icon" aria-hidden="true"><slot name="icon" /></span>
      <span class="m-accordion__heading">
        <span class="m-accordion__title">{{ title }}</span>
        <span v-if="subtitle" class="m-accordion__subtitle">{{ subtitle }}</span>
      </span>
      <svg class="m-accordion__chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
    </button>

    <div v-show="isOpen" :id="panelId" class="m-accordion__panel">
      <slot />
    </div>
  </section>
</template>

<script>
/**
 * Tarjeta desplegable del checkout móvil (resumen del pedido, punto de recojo…).
 * El ícono va en el slot «icon» y el contenido en el slot por defecto.
 */
export default {
  name: "MobileAccordion",
  props: {
    title: { type: String, required: true },
    subtitle: { type: String, default: "" },
    defaultOpen: { type: Boolean, default: false },
  },
  data() {
    return {
      isOpen: this.defaultOpen,
    };
  },
  computed: {
    panelId() {
      return `m-accordion-panel-${this._uid}`;
    },
  },
};
</script>

<style scoped>
.m-accordion {
  margin-bottom: 12px;
  border: 1px solid #ece4e9;
  border-radius: 14px;
  background: #fff;
  overflow: hidden;
}

.m-accordion__toggle {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  min-height: 56px;
  padding: 10px 16px;
  border: 0;
  background: transparent;
  color: #1a1a1a;
  font: inherit;
  text-align: left;
  cursor: pointer;
}

.m-accordion__toggle:focus-visible {
  outline: 2px solid #d81b60;
  outline-offset: -2px;
  border-radius: 14px;
}

.m-accordion__icon {
  display: flex;
  color: #ad1457;
}

.m-accordion__heading {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.m-accordion__title {
  font-size: 0.97rem;
  font-weight: 600;
}

.m-accordion__subtitle {
  overflow: hidden;
  color: #6b6b6b;
  font-size: 0.85rem;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.m-accordion__chevron {
  width: 20px;
  height: 20px;
  flex-shrink: 0;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.6;
  stroke-linecap: round;
  stroke-linejoin: round;
  transition: transform 0.2s ease;
}

.m-accordion__toggle[aria-expanded="true"] .m-accordion__chevron {
  transform: rotate(180deg);
}

.m-accordion__panel {
  margin: 0 16px;
  padding: 14px 0 16px;
  border-top: 1px solid #ece4e9;
}

@media (prefers-reduced-motion: reduce) {
  .m-accordion__chevron {
    transition: none;
  }
}
</style>
