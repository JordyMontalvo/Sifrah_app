<template>
  <article
    class="store-card"
    :class="{
      'store-card--promo': promotion,
      'store-card--in-cart': quantity > 0,
    }"
    @click="$emit('open')"
  >
    <span v-if="!promotion && product.points" class="store-card__points">
      {{ product.points }} pts
    </span>

    <div class="store-card__media">
      <img :src="product.img" :alt="product.name" loading="lazy" />
    </div>

    <div class="store-card__body">
      <h4 class="store-card__name">{{ product.name }}</h4>
      <p class="store-card__desc">{{ product.subdescription || ' ' }}</p>
      <p class="store-card__price">S/ {{ price }}</p>
    </div>

    <!-- Las acciones no abren el detalle del producto -->
    <div class="store-card__actions" @click.stop>
      <button
        v-if="locked"
        type="button"
        class="store-card__btn store-card__btn--outline"
        @click="$emit('requirements')"
      >
        <i class="fas fa-lock" aria-hidden="true"></i>
        Ver requisitos
      </button>

      <quantity-stepper
        v-else-if="quantity > 0"
        :value="quantity"
        :label="`Cantidad de ${product.name}`"
        :max-reached="maxReached"
        @increase="$emit('increase')"
        @decrease="$emit('decrease')"
      />

      <button
        v-else
        type="button"
        class="store-card__btn store-card__btn--primary"
        @click="$emit('add')"
      >
        Agregar
      </button>
    </div>
  </article>
</template>

<script>
import QuantityStepper from "./QuantityStepper";

/**
 * Card de producto de la tienda (catálogo y promociones).
 * Solo presenta: la lógica de carrito y cupos la resuelve el padre.
 */
export default {
  name: "ProductCard",
  components: { QuantityStepper },
  props: {
    product: { type: Object, required: true },
    /** Precio ya calculado por el padre (depende del tipo de usuario). */
    price: { type: [Number, String], required: true },
    quantity: { type: Number, default: 0 },
    /** Card de promoción: sin badge de puntos y con fondo en la imagen. */
    promotion: { type: Boolean, default: false },
    /** Sin cupo para comprarla: muestra «Ver requisitos» en vez de «Agregar». */
    locked: { type: Boolean, default: false },
    /** Ya no se pueden sumar más unidades. */
    maxReached: { type: Boolean, default: false },
  },
};
</script>

<style lang="stylus" scoped>
$pink = #d81b60
$pink-dark = #ad1457
$pink-soft = #fce4ec
$pink-border = #f8bbd0
$text = #1a1a1a
$muted = #6b6b6b

.store-card {
  position: relative;
  display: flex;
  flex-direction: column;
  min-width: 0;
  padding: 12px;
  background: #fff;
  border: 1px solid #efe6eb;
  border-radius: 14px;
  font-family: 'Segoe UI', system-ui, -apple-system, Roboto, 'Helvetica Neue', Arial, sans-serif;
  text-align: center;
  cursor: pointer;
  transition: border-color 0.2s ease, box-shadow 0.2s ease;
}

.store-card:hover {
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.06);
}

.store-card--in-cart {
  border-color: $pink;
}

.store-card__points {
  position: absolute;
  top: 10px;
  right: 10px;
  z-index: 1;
  padding: 4px 9px;
  border-radius: 999px;
  background: $pink-soft;
  color: $pink-dark;
  font-size: 0.75rem;
  font-weight: 700;
  line-height: 1.2;
}

.store-card__media {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 120px;
  margin-bottom: 10px;
  border-radius: 10px;
}

.store-card--promo .store-card__media {
  background: #fbf1f6;
}

/* Las fotos traen fondo blanco: «multiply» lo funde con el fondo rosado */
.store-card--promo .store-card__media img {
  mix-blend-mode: multiply;
}

.store-card__media img {
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
}

.store-card__body {
  margin-bottom: 10px;
}

.store-card__name {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  margin: 0 0 4px;
  color: $text;
  font-size: 1rem;
  font-weight: 700;
  line-height: 1.25;
}

.store-card__desc {
  overflow: hidden;
  margin: 0 0 6px;
  color: $muted;
  font-size: 0.85rem;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.store-card__price {
  margin: 0;
  color: $text;
  font-size: 1.35rem;
  font-weight: 800;
  line-height: 1.2;
}

/* Las acciones quedan alineadas abajo aunque los textos ocupen distinto alto */
.store-card__actions {
  margin-top: auto;
}

.store-card__btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: 100%;
  height: 40px;
  border-radius: 10px;
  font: inherit;
  font-size: 0.9rem;
  font-weight: 700;
  cursor: pointer;
  transition: background-color 0.2s ease, border-color 0.2s ease;
}

.store-card__btn--primary {
  border: 0;
  background: $pink;
  color: #fff;
}

.store-card__btn--primary:hover {
  background: $pink-dark;
}

.store-card__btn--outline {
  border: 1px solid $pink-border;
  background: #fff;
  color: $pink-dark;
}

.store-card__btn--outline:hover {
  background: $pink-soft;
}

.store-card__btn:focus-visible {
  outline: 2px solid $pink;
  outline-offset: 2px;
}

@media (min-width: 1024px) {
  .store-card {
    padding: 14px;
  }

  .store-card__media {
    height: 160px;
  }
}

@media (max-width: 480px) {
  .store-card {
    padding: 10px;
  }

  .store-card__media {
    height: 100px;
  }

  .store-card__name {
    font-size: 0.95rem;
  }

  .store-card__price {
    font-size: 1.2rem;
  }
}
</style>
