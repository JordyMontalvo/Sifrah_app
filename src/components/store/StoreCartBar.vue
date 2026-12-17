<template>
  <div class="store-cart-bar">
    <svg class="store-cart-bar__icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M2.5 3h2.2l2.4 11.2a1.8 1.8 0 0 0 1.8 1.4h8.6a1.8 1.8 0 0 0 1.7-1.3L21 7H5.6" />
      <circle cx="9.5" cy="20" r="1.4" />
      <circle cx="17" cy="20" r="1.4" />
    </svg>

    <div class="store-cart-bar__info">
      <span class="store-cart-bar__total">S/ {{ formatMoney(total) }}</span>
      <span class="store-cart-bar__meta">
        {{ formatPoints(points) }} pts · {{ itemsCount }} {{ itemsCount === 1 ? "producto" : "productos" }}
      </span>
    </div>

    <button type="button" class="store-cart-bar__btn" @click="$emit('open')">Ver carrito</button>
  </div>
</template>

<script>
/**
 * Resumen compacto del carrito en la tienda móvil: total, puntos, cantidad
 * y el botón que abre «Mi carrito».
 *
 * @emits open al tocar «Ver carrito»
 */
export default {
  name: "StoreCartBar",
  props: {
    total: { type: Number, default: 0 },
    points: { type: Number, default: 0 },
    itemsCount: { type: Number, default: 0 },
  },
  methods: {
    formatMoney(value) {
      return Number(value || 0).toFixed(2);
    },
    formatPoints(value) {
      return Number(value || 0).toLocaleString("es-PE", { maximumFractionDigits: 2 });
    },
  },
};
</script>

<style scoped>
.store-cart-bar {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  font-family: "Segoe UI", -apple-system, BlinkMacSystemFont, Roboto, "Helvetica Neue", Arial, sans-serif;
}

.store-cart-bar__icon {
  width: 22px;
  height: 22px;
  flex-shrink: 0;
  fill: none;
  stroke: #ad1457;
  stroke-width: 1.6;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.store-cart-bar__info {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.store-cart-bar__total {
  color: #1a1a1a;
  font-size: 1.2rem;
  font-weight: 800;
  line-height: 1.2;
}

.store-cart-bar__meta {
  overflow: hidden;
  color: #6b6b6b;
  font-size: 0.85rem;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.store-cart-bar__btn {
  flex-shrink: 0;
  height: 44px;
  padding: 0 18px;
  border: 0;
  border-radius: 10px;
  background: #d81b60;
  color: #fff;
  font: inherit;
  font-size: 0.95rem;
  font-weight: 700;
  cursor: pointer;
  transition: background-color 0.15s ease;
}

.store-cart-bar__btn:hover {
  background: #ad1457;
}

.store-cart-bar__btn:focus-visible {
  outline: 2px solid #ad1457;
  outline-offset: 2px;
}
</style>
