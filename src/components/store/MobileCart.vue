<template>
  <!-- Ancla: se queda donde Vue la montó; solo el diálogo se mueve a <body> (ver mounted) -->
  <div class="mobile-cart-anchor">
    <div
      ref="dialog"
      class="mobile-cart"
      role="dialog"
      aria-modal="true"
      aria-labelledby="mobile-cart-title"
      @keydown.esc="$emit('close')"
    >
      <!-- div y no <header>: el layout oculta todos los <header> con body.modal-open -->
      <div class="mobile-cart__bar">
        <button
          ref="backButton"
          type="button"
          class="mobile-cart__bar-btn"
          aria-label="Volver a la tienda"
          @click="$emit('close')"
        >
          <svg class="mobile-cart__bar-icon" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M19 12H5M11 6l-6 6 6 6" />
          </svg>
        </button>
        <h2 id="mobile-cart-title" class="mobile-cart__bar-title">Mi carrito</h2>
        <button
          type="button"
          class="mobile-cart__bar-btn"
          aria-label="Cerrar carrito"
          @click="$emit('close')"
        >
          <svg class="mobile-cart__bar-icon" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </div>

      <div class="mobile-cart__body">
        <h3 class="mobile-cart__heading">Tu pedido</h3>

        <ul v-if="items.length" class="mobile-cart__list">
          <li v-for="(item, index) in items" :key="item.id || index" class="mobile-cart__item">
            <img class="mobile-cart__img" :src="item.img" :alt="item.name" />

            <div class="mobile-cart__info">
              <p class="mobile-cart__name">{{ item.name }}</p>
              <div class="mobile-cart__meta">
                <span class="mobile-cart__price">S/ {{ formatMoney(priceOf(item)) }}</span>
                <span class="mobile-cart__points">{{ item.points }} pts</span>
                <quantity-stepper
                  size="sm"
                  :value="Number(item.total) || 0"
                  :label="`Cantidad de ${item.name}`"
                  :max-reached="isMaxReached(item)"
                  @increase="$emit('increase', item)"
                  @decrease="$emit('decrease', item)"
                />
              </div>
            </div>

            <button
              type="button"
              class="mobile-cart__remove"
              :aria-label="`Quitar ${item.name} del carrito`"
              @click="$emit('remove', index)"
            >
              <i class="far fa-trash-alt" aria-hidden="true"></i>
            </button>
          </li>
        </ul>

        <div v-else class="mobile-cart__empty">
          <i class="fas fa-shopping-cart" aria-hidden="true"></i>
          <p>Tu carrito está vacío</p>
          <span>Agrega productos para comenzar</span>
        </div>
      </div>

      <!-- Pie fijo: resumen y acciones siempre visibles; solo la lista hace scroll -->
      <div class="mobile-cart__footer">
        <section v-if="items.length" class="mobile-cart__summary" aria-label="Resumen del pedido">
          <h3>Resumen</h3>
          <dl>
            <div class="mobile-cart__row">
              <dt>Total de productos</dt>
              <dd>{{ itemsCount }} {{ itemsCount === 1 ? 'producto' : 'productos' }}</dd>
            </div>
            <div class="mobile-cart__row">
              <dt>Total de puntos</dt>
              <dd>{{ formatPoints(points) }} pts</dd>
            </div>
            <div class="mobile-cart__row mobile-cart__row--total">
              <dt>Total a pagar</dt>
              <dd>S/ {{ formatMoney(total) }}</dd>
            </div>
          </dl>
        </section>

        <div class="mobile-cart__actions">
          <button
            type="button"
            class="mobile-cart__btn mobile-cart__btn--primary"
            :disabled="!items.length"
            @click="$emit('checkout')"
          >
            Ir a pagar
          </button>
          <button
            type="button"
            class="mobile-cart__btn mobile-cart__btn--secondary"
            @click="$emit('close')"
          >
            Seguir comprando
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import QuantityStepper from "./QuantityStepper";

/**
 * Carrito a pantalla completa para móvil. Solo presenta: los datos y las
 * acciones (cantidades, quitar, pagar) los resuelve la tienda.
 */
export default {
  name: "MobileCart",
  components: { QuantityStepper },
  props: {
    items: { type: Array, required: true },
    /** Precio unitario de un item (depende del tipo de usuario y de promociones). */
    priceOf: { type: Function, required: true },
    /** Devuelve true si el item ya no admite más unidades. */
    isMaxReached: { type: Function, default: () => false },
    itemsCount: { type: Number, required: true },
    points: { type: Number, required: true },
    total: { type: Number, required: true },
  },
  mounted() {
    // El diálogo se lleva a <body>: el layout aplica transform a .content y eso
    // haría que position: fixed se calcule respecto a ese contenedor y no a la
    // pantalla. La raíz ($el) se queda en su sitio para que Vue no pierda la
    // referencia al insertar o quitar nodos hermanos.
    const dialog = this.$refs.dialog;
    document.body.appendChild(dialog);
    // Foco dentro del diálogo para teclado y lectores de pantalla
    this.$refs.backButton.focus();
  },
  beforeDestroy() {
    const dialog = this.$refs.dialog;
    if (dialog && dialog.parentNode) dialog.parentNode.removeChild(dialog);
  },
  methods: {
    formatMoney(value) {
      return (Number(value) || 0).toFixed(2);
    },
    formatPoints(value) {
      const n = Number(value) || 0;
      return Number.isInteger(n) ? n : n.toFixed(2);
    },
  },
};
</script>

<style lang="stylus" scoped>
$pink = #d81b60
$pink-dark = #ad1457
$pink-soft = #fdf0f5
$pink-border = #f8bbd0
$text = #1a1a1a
$muted = #555
$border = #ece4e9

.mobile-cart {
  position: fixed;
  inset: 0;
  z-index: 9995; /* Sobre los botones flotantes (asistente: 9990–9992) */
  display: flex;
  flex-direction: column;
  background: #f6f3f6;
  font-family: 'Segoe UI', system-ui, -apple-system, Roboto, 'Helvetica Neue', Arial, sans-serif;
  color: $text;
}

/* Barra superior */
.mobile-cart__bar {
  display: grid;
  grid-template-columns: 48px 1fr 48px;
  align-items: center;
  flex-shrink: 0;
  height: 52px;
  padding-top: env(safe-area-inset-top, 0px);
  background: #231f24;
  color: #fff;
}

.mobile-cart__bar-title {
  margin: 0;
  color: #fff;
  font-size: 1rem;
  font-weight: 600;
  text-align: center;
}

.mobile-cart__bar-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 48px;
  height: 48px;
  border: 0;
  background: transparent;
  color: #fff;
  font-size: 1.15rem;
  cursor: pointer;
}

/* Iconos de línea fina, como los de la barra de navegación inferior */
.mobile-cart__bar-icon {
  width: 22px;
  height: 22px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.6;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.mobile-cart__bar-btn:focus-visible {
  outline: 2px solid #fff;
  outline-offset: -6px;
}

/* Contenido desplazable */
.mobile-cart__body {
  flex: 1;
  overflow-y: auto;
  overscroll-behavior: contain;
  -webkit-overflow-scrolling: touch;
  padding: 16px 16px 4px;
}

/* Pie fijo con el resumen y los botones */
.mobile-cart__footer {
  flex-shrink: 0;
  padding: 12px 16px calc(12px + env(safe-area-inset-bottom, 0px));
  background: #f6f3f6;
  border-top: 1px solid $border;
  box-shadow: 0 -6px 16px rgba(0, 0, 0, 0.05);
}

.mobile-cart__heading {
  margin: 0 0 12px;
  font-size: 1.6rem;
  font-weight: 700;
  color: $text;
}

.mobile-cart__list {
  margin: 0;
  padding: 0;
  list-style: none;
}

/* Item */
.mobile-cart__item {
  display: grid;
  grid-template-columns: 56px 1fr auto;
  align-items: center;
  gap: 12px;
  margin-bottom: 12px;
  padding: 14px;
  background: #fff;
  border: 1px solid $border;
  border-radius: 14px;
}

.mobile-cart__img {
  width: 56px;
  height: 56px;
  object-fit: contain;
}

.mobile-cart__info {
  min-width: 0;
}

.mobile-cart__name {
  overflow: hidden;
  margin: 0 0 8px;
  font-size: 0.95rem;
  font-weight: 700;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.mobile-cart__meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 8px;
}

.mobile-cart__price {
  font-size: 0.95rem;
  font-weight: 700;
  white-space: nowrap;
}

.mobile-cart__points {
  padding: 3px 7px;
  border-radius: 999px;
  background: #fce4ec;
  color: $pink-dark;
  font-size: 0.75rem;
  font-weight: 700;
  white-space: nowrap;
}

.mobile-cart__remove {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 38px;
  height: 38px;
  border: 1px solid $pink-border;
  border-radius: 10px;
  background: $pink-soft;
  color: $pink;
  font-size: 1rem;
  cursor: pointer;
}

.mobile-cart__remove:focus-visible,
.mobile-cart__btn:focus-visible {
  outline: 2px solid $pink;
  outline-offset: 2px;
}

/* Carrito vacío */
.mobile-cart__empty {
  margin-bottom: 16px;
  padding: 32px 16px;
  border: 1px solid $border;
  border-radius: 14px;
  background: #fff;
  color: $muted;
  text-align: center;
}

.mobile-cart__empty i {
  margin-bottom: 8px;
  color: #d9b3c4;
  font-size: 2rem;
}

.mobile-cart__empty p {
  margin: 0 0 4px;
  color: $text;
  font-weight: 700;
}

/* Resumen */
.mobile-cart__summary {
  margin-bottom: 12px;
  padding: 12px 16px;
  background: #fff;
  border: 1px solid $border;
  border-radius: 14px;
}

.mobile-cart__summary h3 {
  margin: 0 0 6px;
  font-size: 1.05rem;
  font-weight: 700;
}

.mobile-cart__summary dl {
  margin: 0;
}

.mobile-cart__row {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 12px;
  padding: 4px 0;
}

.mobile-cart__row dt {
  color: $muted;
  font-weight: 400;
}

.mobile-cart__row dd {
  margin: 0;
  font-weight: 700;
  text-align: right;
}

.mobile-cart__row--total {
  margin-top: 6px;
  padding-top: 12px;
  border-top: 1px solid $border;
}

.mobile-cart__row--total dt {
  color: $text;
  font-weight: 700;
}

.mobile-cart__row--total dd {
  font-size: 1.2rem;
  font-weight: 800;
}

/* Acciones */
.mobile-cart__actions {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.mobile-cart__btn {
  width: 100%;
  height: 44px;
  border-radius: 10px;
  font: inherit;
  font-size: 0.95rem;
  font-weight: 700;
  cursor: pointer;
  transition: background-color 0.2s ease;
}

.mobile-cart__btn--primary {
  border: 0;
  background: $pink;
  color: #fff;
}

.mobile-cart__btn--primary:hover {
  background: $pink-dark;
}

.mobile-cart__btn--primary:disabled {
  background: #e7b3c7;
  cursor: not-allowed;
}

.mobile-cart__btn--secondary {
  border: 1px solid $border;
  background: #fff;
  color: $text;
}
</style>
