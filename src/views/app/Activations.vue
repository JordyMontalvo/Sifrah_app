<template>
  <App :session="session" :title="title">
    <div ref="root" v-cloak class="mc">
      <div v-if="loading" class="loading-container">
        <div class="loading-spinner-large"></div>
        <p>Cargando tus compras...</p>
      </div>

      <template v-else>
        <div class="mc-head">
          <div>
            <h1 class="mc-title">Mis compras</h1>
            <p class="mc-lead">Consulta tus pedidos y su recojo.</p>
          </div>
          <router-link class="mc-btn" :to="storePath">Ir a tienda</router-link>
        </div>

        <div v-if="loadError" class="mc-alert" role="alert">{{ loadError }}</div>

        <div v-else-if="!orders.length" class="mc-empty">
          <p class="mc-empty__title">Aún no tienes compras.</p>
          <p>Cuando compres en la tienda, verás aquí tus pedidos y su recojo.</p>
          <router-link class="mc-btn mc-btn--primary" :to="storePath">Ir a tienda</router-link>
        </div>

        <template v-else>
          <!-- Filtros (móvil): buscador y accesos rápidos por estado del recojo -->
          <div v-if="useCards" class="mc-filters mc-filters--cards">
            <label class="mc-search">
              <svg class="mc-ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5" /><path d="M16 16l4 4" /></svg>
              <span class="mc-sr">Buscar por código de pedido</span>
              <input v-model.trim="search" type="search" placeholder="Buscar por código de pedido" />
            </label>
            <div class="mc-chips" role="group" aria-label="Filtrar por recojo">
              <button
                v-for="chip in quickFilters"
                :key="chip.value"
                type="button"
                class="mc-chip"
                :class="{ 'is-active': quickFilter === chip.value }"
                :aria-pressed="String(quickFilter === chip.value)"
                @click="quickFilter = chip.value"
              >
                {{ chip.label }}
              </button>
            </div>
          </div>

          <!-- Filtros (web) -->
          <div v-else class="mc-filters">
            <label class="mc-search">
              <svg class="mc-ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5" /><path d="M16 16l4 4" /></svg>
              <span class="mc-sr">Buscar por código de pedido</span>
              <input v-model.trim="search" type="search" placeholder="Buscar por código de pedido" />
            </label>
            <label class="mc-select">
              <span class="mc-sr">Período</span>
              <select v-model="periodFilter">
                <option value="">Todos los períodos</option>
                <option v-for="opt in periodOptions" :key="opt.key" :value="opt.key">{{ opt.label }}</option>
              </select>
            </label>
            <label class="mc-select">
              <span class="mc-sr">Tipo</span>
              <select v-model="typeFilter">
                <option value="">Todos los tipos</option>
                <option value="activation">Recompra</option>
                <option value="affiliation">Afiliación</option>
              </select>
            </label>
            <label class="mc-select">
              <span class="mc-sr">Estado</span>
              <select v-model="stateFilter">
                <option value="">Todos los estados</option>
                <option v-for="opt in stateOptions" :key="opt.value" :value="opt.value">{{ opt.label }}</option>
              </select>
            </label>
          </div>

          <div class="mc-list" :class="{ 'is-mobile': useCards }">
            <!-- Web: encabezado de la tabla -->
            <div v-if="!useCards" class="mc-row mc-row--head" aria-hidden="true">
              <span>Pedido</span>
              <span>Fecha y período</span>
              <span>Tipo</span>
              <span>Monto total</span>
              <span>Puntos</span>
              <span>Pago</span>
              <span>Recojo</span>
              <span>Sede</span>
              <span class="mc-right">Detalle</span>
            </div>

            <p v-if="!filteredOrders.length" class="mc-noresults">No hay pedidos con esos filtros.</p>

            <article
              v-for="order in filteredOrders"
              :key="order.key"
              class="mc-order"
              :class="{ 'is-open': isOpen(order) }"
            >
              <!-- Resumen (móvil): tarjeta -->
              <div v-if="useCards" class="mc-card">
                <div class="mc-card__top">
                  <div class="mc-card__id">
                    <h3 class="mc-card__code">Pedido {{ order.order_code || '—' }}</h3>
                    <button
                      v-if="order.order_code"
                      type="button"
                      class="mc-icon-btn"
                      :aria-label="`Copiar código ${order.order_code}`"
                      @click="copyCode(order)"
                    >
                      <svg v-if="copiedKey === order.key" class="mc-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
                      <svg v-else class="mc-ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="8.5" y="8.5" width="11" height="11" rx="2" /><path d="M15.5 8.5V6a1.5 1.5 0 0 0-1.5-1.5H6A1.5 1.5 0 0 0 4.5 6v8A1.5 1.5 0 0 0 6 15.5h2.5" /></svg>
                    </button>
                  </div>
                  <div class="mc-card__money">
                    <span class="mc-card__amount">{{ formatMoney(order.price) }}</span>
                    <span class="mc-card__points">{{ formatPoints(order.points) }} pts</span>
                  </div>
                </div>
                <p class="mc-card__meta">{{ formatDate(order.date) }} · {{ typeLabel(order) }}</p>
                <p class="mc-card__meta">Período: {{ periodLabel(order) }}</p>
                <div class="mc-card__pills">
                  <span class="mc-pill" :class="`is-${payTone(order)}`">Pago {{ payLabel(order).toLowerCase() }}</span>
                  <span class="mc-pill" :class="`is-${pickupTone(order)}`">{{ pickupCardLabel(order) }}</span>
                </div>
                <!-- Abierto, el encabezado «Productos del pedido» hace de botón para cerrar -->
                <button
                  v-if="!isOpen(order)"
                  type="button"
                  class="mc-card__toggle"
                  aria-expanded="false"
                  :aria-controls="`mc-detail-${order.key}`"
                  @click="toggle(order)"
                >
                  Ver detalle
                  <svg class="mc-ico mc-toggle__chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
                </button>
              </div>

              <!-- Resumen (web): fila de la tabla -->
              <div v-else class="mc-row">
                <div class="mc-cell mc-code">
                  <span class="mc-code__text">{{ order.order_code || '—' }}</span>
                  <button
                    v-if="order.order_code"
                    type="button"
                    class="mc-icon-btn"
                    :aria-label="`Copiar código ${order.order_code}`"
                    :title="copiedKey === order.key ? 'Copiado' : 'Copiar código'"
                    @click="copyCode(order)"
                  >
                    <svg v-if="copiedKey === order.key" class="mc-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
                    <svg v-else class="mc-ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="8.5" y="8.5" width="11" height="11" rx="2" /><path d="M15.5 8.5V6a1.5 1.5 0 0 0-1.5-1.5H6A1.5 1.5 0 0 0 4.5 6v8A1.5 1.5 0 0 0 6 15.5h2.5" /></svg>
                  </button>
                </div>
                <div class="mc-cell mc-date">
                  <span class="mc-strong">{{ formatDate(order.date) }}</span>
                  <span class="mc-muted">Período: {{ periodLabel(order) }}</span>
                </div>
                <div class="mc-cell mc-strong">{{ typeLabel(order) }}</div>
                <div class="mc-cell mc-amount">
                  <span class="mc-strong">{{ formatMoney(order.price) }}</span>
                </div>
                <div class="mc-cell mc-points">
                  <span class="mc-strong">{{ formatPoints(order.points) }}</span>
                </div>
                <div class="mc-cell mc-pay">
                  <span class="mc-pill" :class="`is-${payTone(order)}`">{{ payLabel(order) }}</span>
                </div>
                <div class="mc-cell mc-pickup">
                  <span class="mc-pill" :class="`is-${pickupTone(order)}`">{{ pickupLabel(order) }}</span>
                </div>
                <div class="mc-cell mc-office">
                  <span class="mc-strong mc-ellipsis" :title="officeName(order)">{{ officeName(order) }}</span>
                </div>
                <div class="mc-cell mc-toggle-cell">
                  <button
                    type="button"
                    class="mc-toggle"
                    :aria-expanded="String(isOpen(order))"
                    :aria-controls="`mc-detail-${order.key}`"
                    @click="toggle(order)"
                  >
                    {{ isOpen(order) ? 'Ocultar' : 'Ver detalle' }}
                    <svg class="mc-ico mc-toggle__chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
                  </button>
                </div>
              </div>

              <!-- Detalle desplegable -->
              <div v-if="isOpen(order)" :id="`mc-detail-${order.key}`" class="mc-detail">
                <div class="mc-detail__head">
                  <button
                    v-if="useCards"
                    type="button"
                    class="mc-mhead"
                    aria-expanded="true"
                    :aria-controls="`mc-detail-${order.key}`"
                    @click="toggle(order)"
                  >
                    <span class="mc-mhead__text">
                      <span class="mc-detail__title">Productos del pedido</span>
                      <span class="mc-muted">{{ productsSummary(order) }}</span>
                    </span>
                    <svg class="mc-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 15l6-6 6 6" /></svg>
                    <span class="mc-sr">Ocultar detalle</span>
                  </button>
                  <div v-else>
                    <h2 class="mc-detail__title">Productos del pedido</h2>
                    <p class="mc-muted">{{ productsSummary(order) }}</p>
                  </div>
                  <div class="mc-docs">
                    <a
                      v-if="order.voucher"
                      class="mc-btn mc-btn--sm"
                      :href="order.voucher"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <svg class="mc-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3.5h7l4 4V20a.5.5 0 0 1-.5.5h-10A.5.5 0 0 1 7 20zM14 3.5V8h4M9.5 12.5h5M9.5 16h5" /></svg>
                      Ver voucher
                    </a>
                    <button v-else type="button" class="mc-btn mc-btn--sm" disabled title="Este pedido no tiene voucher">
                      <svg class="mc-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3.5h7l4 4V20a.5.5 0 0 1-.5.5h-10A.5.5 0 0 1 7 20zM14 3.5V8h4M9.5 12.5h5M9.5 16h5" /></svg>
                      Ver voucher
                    </button>
                    <router-link v-if="order.boleta_available" class="mc-btn mc-btn--sm" :to="boletaLink(order)">
                      <svg class="mc-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3.5h7l4 4V20a.5.5 0 0 1-.5.5h-10A.5.5 0 0 1 7 20zM14 3.5V8h4M9.5 12.5h5M9.5 16h5" /></svg>
                      Ver boleta
                    </router-link>
                    <button v-else type="button" class="mc-btn mc-btn--sm" disabled :title="boletaBlockedTitle(order)">
                      <svg class="mc-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3.5h7l4 4V20a.5.5 0 0 1-.5.5h-10A.5.5 0 0 1 7 20zM14 3.5V8h4M9.5 12.5h5M9.5 16h5" /></svg>
                      Ver boleta
                    </button>
                  </div>
                </div>

                <div class="mc-detail__body">
                  <!-- Productos: unidades pedidas, recogidas y estado de cada uno -->
                  <div class="mc-products">
                    <p v-if="!order.products.length" class="mc-products__empty">
                      {{ order.plan && order.plan.name ? `Paquete de afiliación ${order.plan.name}` : 'Paquete de afiliación' }}
                    </p>
                    <!-- Móvil: nombre y unidades a la izquierda; estado y avance a la derecha -->
                    <template v-else-if="useCards">
                      <div
                        v-for="product in order.products"
                        :key="product.id || product.name"
                        class="mc-mitem"
                        :class="{ 'is-pending': productState(order, product) === 'shipping' }"
                      >
                        <span class="mc-mitem__thumb">
                          <img v-if="product.img" :src="product.img" alt="" />
                          <svg v-else class="mc-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 8.5L12 4.2l8.5 4.3-8.5 4.3zM3.5 8.5v7.2l8.5 4.5 8.5-4.5V8.5M12 12.8V20" /></svg>
                        </span>
                        <span class="mc-mitem__text">
                          <span class="mc-mitem__name">{{ product.name }}</span>
                          <span class="mc-mitem__sub">{{ units(product.ordered) }}</span>
                        </span>
                        <span class="mc-mitem__state">
                          <span class="mc-mitem__label" :class="`is-${productStateTone(order, product)}`">{{ productStateLabel(order, product) }}</span>
                          <span class="mc-mitem__sub">{{ product.picked }} de {{ product.ordered }}</span>
                        </span>
                      </div>
                    </template>
                    <template v-else>
                      <div class="mc-prow mc-prow--head" aria-hidden="true">
                        <span>Producto</span><span class="mc-num">Pedido</span><span class="mc-num">Recogido</span><span>Estado</span>
                      </div>
                      <div
                        v-for="product in order.products"
                        :key="product.id || product.name"
                        class="mc-prow"
                        :class="{ 'is-pending': productState(order, product) === 'shipping' }"
                      >
                        <span class="mc-pname">
                          <img v-if="product.img" class="mc-pimg" :src="product.img" alt="" />
                          <svg v-else class="mc-ico mc-pimg mc-pimg--icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 8.5L12 4.2l8.5 4.3-8.5 4.3zM3.5 8.5v7.2l8.5 4.5 8.5-4.5V8.5M12 12.8V20" /></svg>
                          <span class="mc-strong">{{ product.name }}</span>
                        </span>
                        <span class="mc-num">{{ product.ordered }}</span>
                        <span class="mc-num">{{ product.picked }}</span>
                        <span class="mc-pstate" :class="`is-${productStateTone(order, product)}`">
                          <svg v-if="productState(order, product) === 'picked'" class="mc-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
                          <svg v-else-if="productState(order, product) !== 'unavailable'" class="mc-ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8" /><path d="M12 8v4.3l2.8 1.7" /></svg>
                          {{ productStateLabel(order, product) }}
                        </span>
                      </div>
                    </template>
                  </div>

                  <!-- Cartilla de seguimiento del recojo -->
                  <aside class="mc-status" :class="`is-${statusCard(order).tone}`">
                    <p class="mc-status__title">
                      <svg v-if="statusCard(order).tone === 'success'" class="mc-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
                      <svg v-else class="mc-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 8.5L12 4.2l8.5 4.3-8.5 4.3zM3.5 8.5v7.2l8.5 4.5 8.5-4.5V8.5M12 12.8V20" /></svg>
                      {{ statusCard(order).title }}
                    </p>
                    <p v-for="line in statusCard(order).lines" :key="line" class="mc-status__line">{{ line }}</p>
                    <p v-if="statusCard(order).office" class="mc-status__office">Sede: {{ statusCard(order).office }}</p>

                    <!-- Único cambio de sede: aprobado, 0 unidades recogidas y sin cambio previo -->
                    <template v-if="order.can_change_office">
                      <div v-if="pendingOffice && pendingOffice.orderKey === order.key" class="mc-change">
                        <p class="mc-change__text">
                          Nueva sede: <strong>{{ pendingOffice.name }}</strong>
                        </p>
                        <p class="mc-change__note">Solo puedes cambiar la sede una vez. Se aplicará a todo el pedido.</p>
                        <p v-if="changeError" class="mc-change__error" role="alert">{{ changeError }}</p>
                        <div class="mc-change__actions">
                          <button type="button" class="mc-btn mc-btn--sm" :disabled="savingOffice" @click="cancelOfficeChange">Cancelar</button>
                          <button type="button" class="mc-btn mc-btn--sm mc-btn--primary" :disabled="savingOffice" @click="saveOfficeChange(order)">
                            {{ savingOffice ? 'Guardando…' : 'Guardar cambio' }}
                          </button>
                        </div>
                      </div>
                      <button v-else type="button" class="mc-btn mc-btn--sm mc-status__action" @click="openOfficePicker(order)">
                        Cambiar sede de recojo
                      </button>
                    </template>
                  </aside>
                </div>
              </div>
            </article>
          </div>
        </template>
      </template>

      <!-- Lista de sedes para el cambio de sede -->
      <pickup-point-sheet
        class="mc-sheet"
        :open="officePicker.open"
        :offices="officePickerOptions"
        :selected-id="officePicker.selectedId"
        @select="onOfficePicked"
        @close="officePicker.open = false"
      />
    </div>
  </App>
</template>

<script>
import App from "@/views/layouts/App";
import api from "@/api";
import mobileViewport from "@/mixins/mobileViewport";
import PickupPointSheet from "@/components/checkout/PickupPointSheet";
import { STORE_PATH } from "@/constants/storeRoutes";
import { toTitleCase } from "@/utils/displayFormat";

const MONTHS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const MONTHS_SHORT = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

// Estados del filtro «Todos los estados»: pago y avance del recojo
const STATE_OPTIONS = Object.freeze([
  { value: "pay-pending", label: "Pago pendiente" },
  { value: "pay-rejected", label: "Pago rechazado" },
  { value: "pickup-pending", label: "Pendiente de recojo" },
  { value: "pickup-partial", label: "Recojo parcial" },
  { value: "pickup-complete", label: "Recogido" },
]);

// Accesos rápidos del móvil («Por recoger» incluye el recojo parcial)
const QUICK_FILTERS = Object.freeze([
  { value: "", label: "Todos" },
  { value: "to-pick", label: "Por recoger" },
  { value: "picked", label: "Recogidos" },
  { value: "pay-pending", label: "Pago pendiente" },
  { value: "pay-rejected", label: "Pago rechazado" },
]);

// Ancho mínimo (px) para mostrar la tabla web completa
const CARDS_BELOW_WIDTH = 860;

export default {
  name: "MisCompras",
  mixins: [mobileViewport],
  components: { App, PickupPointSheet },
  data() {
    return {
      orders: [],
      loading: true,
      loadError: "",
      storePath: STORE_PATH,
      title: "",
      search: "",
      periodFilter: "",
      typeFilter: "",
      stateFilter: "",
      stateOptions: STATE_OPTIONS,
      quickFilters: QUICK_FILTERS,
      quickFilter: "",
      // Todos los pedidos empiezan cerrados
      openKeys: [],
      copiedKey: "",
      offices: [],
      officePicker: { open: false, orderKey: "", selectedId: "" },
      pendingOffice: null,
      savingOffice: false,
      changeError: "",
      // Ancho disponible de la página: la tabla pasa a tarjetas si no cabe
      pageWidth: 0,
    };
  },
  computed: {
    session() {
      return this.$store.state.session;
    },
    // Tarjetas en móvil y cuando la tabla no cabe sin desplazamiento horizontal
    useCards() {
      return this.isMobileViewport || (this.pageWidth > 0 && this.pageWidth < CARDS_BELOW_WIDTH);
    },
    periodOptions() {
      const keys = [...new Set(this.orders.map((o) => this.periodKey(o)).filter(Boolean))];
      keys.sort((a, b) => (a < b ? 1 : -1));
      return keys.map((key) => ({ key, label: this.monthLabel(key) }));
    },
    filteredOrders() {
      const query = this.normalizeCode(this.search);
      return this.orders.filter((order) => {
        if (query && !this.normalizeCode(order.order_code).includes(query)) return false;
        if (this.periodFilter && this.periodKey(order) !== this.periodFilter) return false;
        if (this.typeFilter && order.type !== this.typeFilter) return false;
        if (this.stateFilter && !this.matchesState(order, this.stateFilter)) return false;
        if (this.useCards && this.quickFilter && !this.matchesQuick(order, this.quickFilter)) return false;
        return true;
      });
    },
    officePickerOptions() {
      return this.offices.map((office) => ({
        id: office.id,
        name: this.officeLabel(office.name),
        address: office.address || "",
      }));
    },
  },
  methods: {
    // ---- Formatos ----
    formatDate(value) {
      const d = new Date(value);
      if (!value || isNaN(d.getTime())) return "—";
      return `${d.getDate()} ${MONTHS_SHORT[d.getMonth()]} ${d.getFullYear()}`;
    },
    periodKey(order) {
      if (order.period_key) return order.period_key;
      const d = new Date(order.date);
      if (isNaN(d.getTime())) return "";
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    },
    monthLabel(key) {
      if (!/^\d{4}-\d{2}$/.test(key || "")) return key || "—";
      const [y, m] = key.split("-").map(Number);
      return `${MONTHS[m - 1]} ${y}`;
    },
    periodLabel(order) {
      return this.monthLabel(this.periodKey(order));
    },
    formatMoney(value) {
      return `S/ ${(Number(value) || 0).toFixed(2)}`;
    },
    formatPoints(value) {
      const n = Number(value) || 0;
      return Number.isInteger(n) ? String(n) : n.toFixed(2);
    },
    normalizeCode(value) {
      return String(value || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
    },
    typeLabel(order) {
      return order.type === "affiliation" ? "Afiliación" : "Recompra";
    },
    officeName(order) {
      if (order.pickup && order.pickup.method === "delivery") return "Delivery";
      return order.office_info ? this.officeLabel(order.office_info.name) : "—";
    },
    // «SAN JUAN DE LURIGANCHO» → «San Juan de Lurigancho»; las siglas cortas (SJL) se mantienen
    officeLabel(name) {
      const text = String(name || "").trim();
      return /^[A-ZÁÉÍÓÚÑ]{2,4}$/.test(text) ? text : toTitleCase(text);
    },
    units(n) {
      return `${n} ${n === 1 ? "unidad" : "unidades"}`;
    },

    // ---- Pago y recojo ----
    payLabel(order) {
      if (order.status === "approved") return "Aprobado";
      if (order.status === "rejected") return "Rechazado";
      return "Pendiente";
    },
    payTone(order) {
      if (order.status === "approved") return "success";
      if (order.status === "rejected") return "danger";
      return "warning";
    },
    isDelivery(order) {
      return order.pickup && order.pickup.method === "delivery";
    },
    pickupLabel(order) {
      const { state, picked, total } = order.pickup;
      const progress = total ? ` · ${picked} de ${total}` : "";
      if (state === "unavailable") return order.status === "rejected" ? "No habilitado" : "Sin habilitar";
      if (state === "complete") return `${this.isDelivery(order) ? "Entregado" : "Recogido"}${progress}`;
      if (state === "partial") return `Parcial${progress}`;
      return `${this.isDelivery(order) ? "Por entregar" : "Por recoger"}${progress}`;
    },
    // Etiqueta del recojo en la tarjeta móvil
    pickupCardLabel(order) {
      const { state, picked, total } = order.pickup;
      const delivery = this.isDelivery(order);
      const progress = total ? ` · ${picked} de ${total}` : "";
      if (state === "unavailable") return delivery ? "Entrega no habilitada" : "Recojo no habilitado";
      if (state === "complete") return delivery ? "Entregado" : "Recogido";
      if (state === "partial") return `${delivery ? "Entrega parcial" : "Recojo parcial"}${progress}`;
      return `${delivery ? "Por entregar" : "Por recoger"}${progress}`;
    },
    matchesQuick(order, value) {
      const state = order.pickup.state;
      if (value === "to-pick") return state === "pending" || state === "partial";
      if (value === "picked") return state === "complete";
      if (value === "pay-pending" || value === "pay-rejected") return this.matchesState(order, value);
      return true;
    },
    pickupTone(order) {
      const { state } = order.pickup;
      if (state === "complete") return "success";
      if (state === "unavailable") return "neutral";
      return "warning";
    },
    matchesState(order, value) {
      const state = order.pickup.state;
      if (value === "pay-pending") return order.status !== "approved" && order.status !== "rejected";
      if (value === "pay-rejected") return order.status === "rejected";
      if (value === "pickup-pending") return state === "pending";
      if (value === "pickup-partial") return state === "partial";
      if (value === "pickup-complete") return state === "complete";
      return true;
    },
    // Estado de cada producto: recogido, por recoger o pendiente de envío (tras un recojo parcial)
    productState(order, product) {
      const state = order.pickup.state;
      if (state === "unavailable") return "unavailable";
      if (product.ordered > 0 && product.picked >= product.ordered) return "picked";
      return state === "partial" ? "shipping" : "pending";
    },
    productStateLabel(order, product) {
      const state = this.productState(order, product);
      if (state === "picked") return this.isDelivery(order) ? "Entregado" : "Recogido";
      if (state === "shipping") return "Pendiente de envío";
      if (state === "pending") return this.isDelivery(order) ? "Por entregar" : "Por recoger";
      return "Sin habilitar";
    },
    productStateTone(order, product) {
      const state = this.productState(order, product);
      if (state === "picked") return "success";
      if (state === "unavailable") return "neutral";
      return "warning";
    },
    productsSummary(order) {
      if (!order.products.length) return this.typeLabel(order);
      const distinct = order.products.length;
      return `${distinct} ${distinct === 1 ? "producto distinto" : "productos distintos"} · ${this.units(order.pickup.total)}`;
    },
    statusCard(order) {
      const { state, picked, total } = order.pickup;
      const delivery = this.isDelivery(order);
      const office = delivery ? "" : this.officeName(order);
      if (state === "unavailable") {
        if (order.status === "rejected") {
          return { tone: "danger", title: "Pago rechazado", lines: ["Este pedido no se habilitó para recojo."], office: "" };
        }
        return { tone: "neutral", title: "Pago en revisión", lines: ["El recojo se habilitará cuando se apruebe el pago."], office };
      }
      if (state === "complete") {
        return {
          tone: "success",
          title: delivery ? "Entrega completa" : "Recojo completo",
          lines: total ? [`${picked} de ${total} unidades ${delivery ? "entregadas" : "recogidas"}`] : [],
          office: "",
        };
      }
      if (state === "partial") {
        const pending = order.products
          .filter((p) => p.picked < p.ordered)
          .map((p) => `${this.units(p.ordered - p.picked)} de ${p.name}`);
        return { tone: "warning", title: "Pendiente de envío", lines: pending, office: "" };
      }
      return {
        tone: "warning",
        title: delivery ? "Pendiente de entrega" : "Pendiente de recojo",
        lines: total ? [`${picked} de ${total} unidades ${delivery ? "entregadas" : "recogidas"}`] : [],
        office,
      };
    },
    boletaLink(order) {
      return `/boleta?id=${order.id}${order.type === "affiliation" ? "&type=affiliation" : ""}`;
    },
    boletaBlockedTitle(order) {
      return order.status === "rejected" ? "El pago fue rechazado: no se emitió boleta" : "La boleta se emite cuando se aprueba el pago";
    },

    // ---- Interacción ----
    isOpen(order) {
      return this.openKeys.includes(order.key);
    },
    toggle(order) {
      this.openKeys = this.isOpen(order)
        ? this.openKeys.filter((key) => key !== order.key)
        : [...this.openKeys, order.key];
      if (!this.isOpen(order) && this.pendingOffice && this.pendingOffice.orderKey === order.key) this.cancelOfficeChange();
    },
    async copyCode(order) {
      const text = order.order_code;
      try {
        await navigator.clipboard.writeText(text);
      } catch (err) {
        const area = document.createElement("textarea");
        area.value = text;
        area.setAttribute("readonly", "");
        area.style.position = "fixed";
        area.style.opacity = "0";
        document.body.appendChild(area);
        area.select();
        document.execCommand("copy");
        document.body.removeChild(area);
      }
      this.copiedKey = order.key;
      clearTimeout(this.copiedTimer);
      this.copiedTimer = setTimeout(() => {
        this.copiedKey = "";
      }, 1500);
    },
    async openOfficePicker(order) {
      this.changeError = "";
      if (!this.offices.length) {
        try {
          const { data } = await api.Offices.GET();
          this.offices = (data && data.offices) || [];
        } catch (err) {
          console.error("No se pudieron cargar las sedes:", err);
        }
      }
      if (!this.offices.length) {
        this.notify("error", "No se pudieron cargar las sedes. Intenta nuevamente.");
        return;
      }
      this.officePicker = { open: true, orderKey: order.key, selectedId: order.office || "" };
    },
    onOfficePicked(officeId) {
      const order = this.orders.find((o) => o.key === this.officePicker.orderKey);
      this.officePicker.open = false;
      if (!order || String(officeId) === String(order.office)) return;
      const office = this.offices.find((o) => String(o.id) === String(officeId));
      this.pendingOffice = { orderKey: order.key, id: officeId, name: this.officeLabel(office ? office.name : "") };
    },
    cancelOfficeChange() {
      this.pendingOffice = null;
      this.changeError = "";
    },
    async saveOfficeChange(order) {
      if (!this.pendingOffice || this.savingOffice) return;
      this.savingOffice = true;
      this.changeError = "";
      try {
        const { data } = await api.Activations.changeOffice(this.session, {
          id: order.id,
          type: order.type,
          officeId: this.pendingOffice.id,
        });
        if (data.error) throw new Error(data.msg || "No se pudo cambiar la sede.");
        // Se actualiza la sede de todo el pedido y se oculta el botón
        Object.assign(order, {
          office: data.office.id,
          office_info: data.office,
          office_changed: true,
          can_change_office: false,
        });
        this.pendingOffice = null;
        this.notify("success", "Sede de recojo actualizada.");
      } catch (err) {
        this.changeError = err.message || "No se pudo cambiar la sede.";
      } finally {
        this.savingOffice = false;
      }
    },
    notify(type, msg) {
      if (this.$toast && typeof this.$toast[type] === "function") this.$toast[type](msg);
    },
  },
  mounted() {
    if (typeof ResizeObserver === "undefined" || !this.$refs.root) return;
    this.resizeObserver = new ResizeObserver(([entry]) => {
      this.pageWidth = Math.round(entry.contentRect.width);
    });
    this.resizeObserver.observe(this.$refs.root);
  },
  beforeDestroy() {
    clearTimeout(this.copiedTimer);
    if (this.resizeObserver) this.resizeObserver.disconnect();
  },
  async created() {
    try {
      const { data } = await api.Activations.GET(this.session);

      if (data.error && data.msg == "invalid session") return this.$router.push("/login");
      if (data.error && data.msg == "unverified user") return this.$router.push("/verify");
      if (data.error) throw new Error(data.msg || "No se pudieron cargar tus compras.");

      this.$store.commit("SET_NAME", data.name);
      this.$store.commit("SET_LAST_NAME", data.lastName);
      this.$store.commit("SET_AFFILIATED", data.affiliated);
      this.$store.commit("SET_ACTIVATED", data.activated);
      this.$store.commit("SET__ACTIVATED", data._activated);
      this.$store.commit("SET_PLAN", data.plan);
      this.$store.commit("SET_COUNTRY", data.country);
      this.$store.commit("SET_PHOTO", data.photo);
      this.$store.commit("SET_TREE", data.tree);

      // Para el socio, una compra anulada se muestra igual que una rechazada
      this.orders = (data.activations || [])
        .filter((o) => o.order_type !== "savings_bonus")
        .map((o) => ({
          ...o,
          type: o.type || "activation",
          key: `${o.type || "activation"}:${o.id}`,
          status: o.status === "cancelled" ? "rejected" : o.status,
          products: o.products || [],
          pickup: o.pickup || { total: 0, picked: 0, state: "unavailable", method: "pickup" },
        }));
    } catch (e) {
      console.error(e);
      this.loadError = "No se pudieron cargar tus compras. Intenta nuevamente.";
    } finally {
      this.loading = false;
    }
  },
};
</script>

<style lang="stylus">
@import '../../assets/style/views/app/MisCompras.styl'
</style>
