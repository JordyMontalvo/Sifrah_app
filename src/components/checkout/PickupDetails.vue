<template>
  <div class="pickup-details">
    <dl v-if="details.length" class="pickup-details__list">
      <div v-for="detail in details" :key="detail.label" class="pickup-details__row">
        <dt>{{ detail.label }}</dt>
        <dd :class="{ 'is-strong': detail.strong }">{{ detail.value }}</dd>
      </div>
    </dl>

    <a
      v-if="mapUrl"
      :href="mapUrl"
      target="_blank"
      rel="noopener noreferrer"
      class="pickup-details__map"
    >
      Ver en mapa
    </a>
  </div>
</template>

<script>
/**
 * Datos del despacho en filas «etiqueta: valor» y botón «Ver en mapa».
 * Lo usan la tarjeta del paso 1 y el desplegable del paso 2 (checkout móvil).
 *
 * @prop details [{ label, value, strong? }]
 * @prop mapUrl enlace al mapa; sin él no se muestra el botón
 */
export default {
  name: "PickupDetails",
  props: {
    details: { type: Array, default: () => [] },
    mapUrl: { type: String, default: "" },
  },
};
</script>

<style scoped>
.pickup-details__list {
  display: grid;
  grid-template-columns: auto 1fr;
  column-gap: 18px;
  row-gap: 8px;
  margin: 0;
}

/* Cada fila aporta sus dos celdas a la grilla de dos columnas */
.pickup-details__row {
  display: contents;
}

.pickup-details__row dt,
.pickup-details__row dd {
  margin: 0;
  font-size: 0.9rem;
  line-height: 1.35;
}

.pickup-details__row dt {
  color: #6b6b6b;
  font-weight: 600;
}

.pickup-details__row dd {
  color: #1a1a1a;
}

.pickup-details__row dd.is-strong {
  font-weight: 700;
}

.pickup-details__map {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 42px;
  margin-top: 14px;
  border: 1px solid #e3d9df;
  border-radius: 10px;
  background: #fff;
  color: #ad1457;
  font-size: 0.95rem;
  font-weight: 700;
  text-decoration: none;
  transition: border-color 0.15s ease, background-color 0.15s ease;
}

.pickup-details__map:hover {
  border-color: #f8bbd0;
  background: #fdf0f5;
}

.pickup-details__map:focus-visible {
  outline: 2px solid #d81b60;
  outline-offset: 2px;
}
</style>
