<template>
  <div
    class="qty-stepper"
    :class="`qty-stepper--${size}`"
    role="group"
    :aria-label="label"
  >
    <button type="button" aria-label="Quitar una unidad" @click="$emit('decrease')">&minus;</button>
    <span aria-live="polite">{{ value }}</span>
    <button
      type="button"
      aria-label="Agregar una unidad"
      :disabled="maxReached"
      @click="$emit('increase')"
    >+</button>
  </div>
</template>

<script>
/** Selector de cantidad «− n +» de la tienda. La lógica de límites la decide el padre. */
export default {
  name: "QuantityStepper",
  props: {
    value: { type: Number, required: true },
    /** Nombre accesible del grupo, p. ej. «Cantidad de Detox pote». */
    label: { type: String, default: "Cantidad" },
    maxReached: { type: Boolean, default: false },
    /** md: ancho completo (cards). sm: compacto (filas del carrito). */
    size: {
      type: String,
      default: "md",
      validator: (v) => ["sm", "md"].includes(v),
    },
  },
};
</script>

<style lang="stylus" scoped>
$pink = #d81b60
$pink-dark = #ad1457
$pink-border = #f8bbd0

.qty-stepper {
  display: grid;
  grid-template-columns: 1fr 1fr 1fr;
  overflow: hidden;
  border: 1px solid $pink-border;
  border-radius: 10px;
  background: #fdf0f5;
}

.qty-stepper--md {
  width: 100%;
  height: 40px;
}

.qty-stepper--sm {
  width: 112px;
  height: 34px;
}

.qty-stepper button {
  border: 0;
  background: transparent;
  color: $pink-dark;
  font: inherit;
  font-size: 1.15rem;
  font-weight: 700;
  cursor: pointer;
}

.qty-stepper button:disabled {
  color: #d9b3c4;
  cursor: not-allowed;
}

.qty-stepper button:focus-visible {
  outline: 2px solid $pink;
  outline-offset: -2px;
}

.qty-stepper span {
  display: flex;
  align-items: center;
  justify-content: center;
  border-left: 1px solid $pink-border;
  border-right: 1px solid $pink-border;
  color: #1a1a1a;
  font-weight: 600;
}
</style>
