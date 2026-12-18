<template>
  <App :session="session" :office_id="office_id" :title="title">
    <div v-cloak>
      <div v-if="loading" class="loading-container">
        <Spinner :size="36" color="#e91e63" />
        <p>Cargando canjes...</p>
      </div>

      <div v-else class="redemptions-bg">
        <h2 class="redemptions-title">Mis Canjes</h2>
        <div class="redemptions-info-banner">
          <i class="fas fa-info-circle"></i>
          <span>
            Historial de canjes realizados en la Tienda Bono Ahorro. Los canjes
            (incluyendo pagos mixtos) no generan puntos.
          </span>
        </div>

        <section class="redemptions-section">
          <div class="redemptions-actions">
            <router-link class="shop-link-btn" to="/savings-bonus">
              <i class="fas fa-piggy-bank"></i> Ir a Tienda Bono Ahorro
            </router-link>
          </div>

          <div v-if="errorMsg" class="redemptions-error">
            <i class="fas fa-exclamation-triangle"></i>
            <p>{{ errorMsg }}</p>
          </div>

          <div v-else-if="!redemptions || !redemptions.length" class="empty-view">
            <i class="fas fa-box-open"></i>
            <h3>Aún no tienes canjes registrados.</h3>
            <p>
              Aquí aparecerán los productos que hayas canjeado con tu Bono Ahorro.
            </p>
            <router-link class="empty-cta-btn" to="/savings-bonus">
              Explorar Tienda Bono Ahorro
            </router-link>
          </div>

          <div v-else>
            <div class="period-filter-wrap">
              <label class="period-filter-label" for="redemptions-period-filter">
                Período
              </label>
              <select
                id="redemptions-period-filter"
                class="period-filter-select"
                v-model="periodFilter"
              >
                <option value="">Todos (agrupado por mes)</option>
                <option
                  v-for="opt in periodOptions"
                  :key="opt.key"
                  :value="opt.key"
                >
                  {{ opt.label }} ({{ opt.key }})
                </option>
              </select>
            </div>

            <div class="scroll">
              <table class="redemptions-table">
                <thead>
                  <tr>
                    <th>Fecha</th>
                    <th>Modalidad</th>
                    <th>Periodo</th>
                    <th>Productos</th>
                    <th>Detalle de pago</th>
                    <th>Voucher</th>
                    <th>Estado</th>
                    <th>Boleta</th>
                  </tr>
                </thead>
                <tbody v-if="periodFilter && !filteredRedemptions.length">
                  <tr>
                    <td colspan="8" class="redemptions-empty-msg">
                      No hay canjes en este período.
                    </td>
                  </tr>
                </tbody>
                <tbody v-else-if="periodFilter">
                  <tr v-for="item in filteredRedemptions" :key="item.id">
                    <td>{{ item.date | date }}</td>
                    <td>
                      <span
                        :class="[
                          'mode-chip',
                          item.payment_breakdown &&
                          item.payment_breakdown.mode === 'mixed'
                            ? 'is-mixed'
                            : 'is-bonus',
                        ]"
                      >
                        {{ modeText(item) }}
                      </span>
                    </td>
                    <td>{{ periodLabel(item) }}</td>
                    <td>
                      <div class="product-chips">
                        <span
                          v-for="(product, idx) in validProducts(item)"
                          class="product-chip"
                          :key="`${item.id}-${product.id || product.name}-${idx}`"
                        >
                          {{ product.name }}
                          <span class="product-chip-total"
                            >x{{ product.total }}</span
                          >
                        </span>
                        <span v-if="!validProducts(item).length">—</span>
                      </div>
                    </td>
                    <td>
                      <div class="payment-detail">
                        <strong class="payment-total">{{
                          item.price | price
                        }}</strong>
                        <span class="payment-line">
                          Bono: {{ paidSavings(item) | price }}
                        </span>
                        <span
                          v-if="additionalDue(item) > 0.0001"
                          class="payment-line is-extra"
                        >
                          Adicional: {{ additionalDue(item) | price }}
                        </span>
                      </div>
                    </td>
                    <td>
                      <a
                        v-if="item.voucher"
                        :href="item.voucher"
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <img :src="item.voucher" class="voucher-img" />
                      </a>
                      <span v-else class="no-voucher">—</span>
                    </td>
                    <td>
                      <div class="status-cell">
                        <span :class="['status-badge', item.status]">
                          <span
                            v-if="item.status === 'pending'"
                            class="status-icon"
                            >⏳</span
                          >
                          <span
                            v-else-if="item.status === 'approved'"
                            class="status-icon"
                            >✔️</span
                          >
                          <span
                            v-else-if="item.status === 'rejected'"
                            class="status-icon"
                            >❌</span
                          >
                          {{ item.status | status }}
                        </span>
                        <span v-if="item.delivered" class="delivered-chip">
                          Entregado
                        </span>
                      </div>
                    </td>
                    <td>
                      <router-link
                        :to="`/boleta?id=${item.id}`"
                        class="invoice-link-btn"
                        v-if="item.status === 'approved'"
                      >
                        <span class="invoice-icon">🧾</span> Boleta
                      </router-link>
                    </td>
                  </tr>
                </tbody>
                <template v-else>
                  <tbody v-for="group in groupedRedemptions" :key="group.key">
                    <tr class="period-group-header">
                      <td colspan="8">{{ group.label }}</td>
                    </tr>
                    <tr v-for="item in group.items" :key="item.id">
                      <td>{{ item.date | date }}</td>
                      <td>
                        <span
                          :class="[
                            'mode-chip',
                            item.payment_breakdown &&
                            item.payment_breakdown.mode === 'mixed'
                              ? 'is-mixed'
                              : 'is-bonus',
                          ]"
                        >
                          {{ modeText(item) }}
                        </span>
                      </td>
                      <td>{{ periodLabel(item) }}</td>
                      <td>
                        <div class="product-chips">
                          <span
                            v-for="(product, idx) in validProducts(item)"
                            class="product-chip"
                            :key="`${item.id}-${product.id || product.name}-${idx}`"
                          >
                            {{ product.name }}
                            <span class="product-chip-total"
                              >x{{ product.total }}</span
                            >
                          </span>
                          <span v-if="!validProducts(item).length">—</span>
                        </div>
                      </td>
                      <td>
                        <div class="payment-detail">
                          <strong class="payment-total">{{
                            item.price | price
                          }}</strong>
                          <span class="payment-line">
                            Bono: {{ paidSavings(item) | price }}
                          </span>
                          <span
                            v-if="additionalDue(item) > 0.0001"
                            class="payment-line is-extra"
                          >
                            Adicional: {{ additionalDue(item) | price }}
                          </span>
                        </div>
                      </td>
                      <td>
                        <a
                          v-if="item.voucher"
                          :href="item.voucher"
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <img :src="item.voucher" class="voucher-img" />
                        </a>
                        <span v-else class="no-voucher">—</span>
                      </td>
                      <td>
                        <div class="status-cell">
                          <span :class="['status-badge', item.status]">
                            <span
                              v-if="item.status === 'pending'"
                              class="status-icon"
                              >⏳</span
                            >
                            <span
                              v-else-if="item.status === 'approved'"
                              class="status-icon"
                              >✔️</span
                            >
                            <span
                              v-else-if="item.status === 'rejected'"
                              class="status-icon"
                              >❌</span
                            >
                            {{ item.status | status }}
                          </span>
                          <span v-if="item.delivered" class="delivered-chip">
                            Entregado
                          </span>
                        </div>
                      </td>
                      <td>
                        <router-link
                          :to="`/boleta?id=${item.id}`"
                          class="invoice-link-btn"
                          v-if="item.status === 'approved'"
                        >
                          <span class="invoice-icon">🧾</span> Boleta
                        </router-link>
                      </td>
                    </tr>
                  </tbody>
                </template>
              </table>
            </div>
          </div>
        </section>
      </div>
    </div>
  </App>
</template>

<script>
import App from "@/views/layouts/App";
import api from "@/api";
import Spinner from "@/components/Spinner.vue";

export default {
  components: {
    App,
    Spinner,
  },
  data() {
    return {
      redemptions: [],
      loading: true,
      errorMsg: "",
      periodFilter: "",
    };
  },
  computed: {
    session() {
      return this.$store.state.session;
    },
    office_id() {
      return this.$store.state.office_id;
    },
    title() {
      return "Mis Canjes";
    },
    periodOptions() {
      if (!this.redemptions || !this.redemptions.length) return [];
      const keys = [
        ...new Set(
          this.redemptions.map((item) => this.periodKey(item)).filter(Boolean)
        ),
      ];
      keys.sort((a, b) => (a < b ? 1 : a > b ? -1 : 0));
      return keys.map((k) => ({
        key: k,
        label: this.monthLabelFromKey(k),
      }));
    },
    filteredRedemptions() {
      if (!this.redemptions || !this.periodFilter) return [];
      return this.redemptions.filter(
        (item) => this.periodKey(item) === this.periodFilter
      );
    },
    groupedRedemptions() {
      if (!this.redemptions || this.periodFilter) return [];
      const map = new Map();
      for (const item of this.redemptions) {
        const k = this.periodKey(item);
        if (!k) continue;
        if (!map.has(k)) map.set(k, []);
        map.get(k).push(item);
      }
      const keys = [...map.keys()].sort().reverse();
      return keys.map((k) => ({
        key: k,
        label: this.monthLabelFromKey(k),
        items: map
          .get(k)
          .sort(
            (a, b) =>
              new Date(b.approved_at || b.date || 0) -
              new Date(a.approved_at || a.date || 0)
          ),
      }));
    },
  },
  methods: {
    modeText(item) {
      return item &&
        item.payment_breakdown &&
        item.payment_breakdown.mode === "mixed"
        ? "Bono Ahorro (Mixto)"
        : "Bono Ahorro";
    },
    validProducts(item) {
      if (!item || !Array.isArray(item.products)) return [];
      return item.products.filter((p) => Number(p.total) > 0);
    },
    paidSavings(item) {
      if (!item) return 0;
      if (
        item.payment_breakdown &&
        item.payment_breakdown.paid_savings != null
      ) {
        return Number(item.payment_breakdown.paid_savings) || 0;
      }
      return Number(item.price) || 0;
    },
    additionalDue(item) {
      if (!item || !item.payment_breakdown) return 0;
      return Number(item.payment_breakdown.due) || 0;
    },
    periodKey(item) {
      if (item && item.period_key) return item.period_key;
      return this.periodKeyFromDate(item && item.date);
    },
    periodKeyFromDate(val) {
      if (!val) return "";
      const d = new Date(val);
      if (isNaN(d.getTime())) return "";
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    },
    periodLabel(item) {
      if (item && item.period_label) return item.period_label;
      if (!item || !item.date) return "-";
      const d = new Date(item.date);
      if (isNaN(d.getTime())) return "-";
      const raw = d.toLocaleDateString("es-PE", {
        month: "long",
        year: "numeric",
      });
      const normalized = raw.replace(/\s+de\s+/gi, " ").trim();
      return normalized.charAt(0).toUpperCase() + normalized.slice(1);
    },
    monthLabelFromKey(key) {
      const MONTHS_ES = [
        "Enero",
        "Febrero",
        "Marzo",
        "Abril",
        "Mayo",
        "Junio",
        "Julio",
        "Agosto",
        "Septiembre",
        "Octubre",
        "Noviembre",
        "Diciembre",
      ];
      if (!key || !/^\d{4}-\d{2}$/.test(key)) return key || "";
      const [y, m] = key.split("-").map(Number);
      return `${MONTHS_ES[m - 1] || ""} ${y}`;
    },
  },
  filters: {
    date(val) {
      if (!val) return "-";
      return new Date(val).toLocaleDateString();
    },
    price(val) {
      const num = Number(val) || 0;
      return `S/. ${num % 1 === 0 ? num : num.toFixed(2)}`;
    },
    status(val) {
      if (val === "pending") return "Pendiente";
      if (val === "approved") return "Aprobada";
      if (val === "rejected") return "Rechazada";
      return val || "-";
    },
  },
  async created() {
    try {
      const res = await api.SavingsBonus.redemptions(this.session);
      const data = res && res.data ? res.data : {};

      if (data.error && data.msg === "invalid session") {
        return this.$router.push("/login");
      }
      if (data.error) {
        this.errorMsg = "No se pudieron cargar tus canjes. Intenta nuevamente.";
        console.error("[MyRedemptions] API error:", data.msg || data.error);
        return;
      }

      if (data.name !== undefined) this.$store.commit("SET_NAME", data.name);
      if (data.lastName !== undefined)
        this.$store.commit("SET_LAST_NAME", data.lastName);
      if (data.affiliated !== undefined)
        this.$store.commit("SET_AFFILIATED", data.affiliated);
      if (data.activated !== undefined)
        this.$store.commit("SET_ACTIVATED", data.activated);
      if (data._activated !== undefined)
        this.$store.commit("SET__ACTIVATED", data._activated);
      if (data.plan !== undefined) this.$store.commit("SET_PLAN", data.plan);
      if (data.country !== undefined)
        this.$store.commit("SET_COUNTRY", data.country);
      if (data.photo !== undefined) this.$store.commit("SET_PHOTO", data.photo);
      if (data.tree !== undefined) this.$store.commit("SET_TREE", data.tree);

      const list = Array.isArray(data.redemptions) ? data.redemptions : [];
      this.redemptions = list.map((item) =>
        item.status === "cancelled" ? { ...item, status: "rejected" } : item
      );
    } catch (err) {
      console.error("[MyRedemptions] Load error:", err);
      this.errorMsg =
        "Ocurrió un error al cargar tus canjes. Intenta nuevamente.";
    } finally {
      this.loading = false;
    }
  },
};
</script>

<style scoped>
.loading-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 50vh;
  gap: 12px;
  color: #555;
}

.redemptions-bg {
  min-height: 100vh;
  padding: 0 16px 80px;
}

.redemptions-title {
  text-align: center;
  font-size: 2rem;
  font-weight: 700;
  color: #e91e63;
  margin: 28px 0 12px;
  letter-spacing: 0.5px;
}

.redemptions-info-banner {
  max-width: 960px;
  margin: 0 auto 18px;
  padding: 12px 16px;
  border-radius: 12px;
  background: #fdf2f8;
  border: 1px solid #f9a8d4;
  color: #831843;
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 14px;
  line-height: 1.4;
}

.redemptions-info-banner i {
  font-size: 16px;
  color: #e91e63;
  flex-shrink: 0;
}

.redemptions-section {
  max-width: 1120px;
  margin: 0 auto;
}

.redemptions-actions {
  display: flex;
  justify-content: flex-start;
  margin-bottom: 14px;
}

.shop-link-btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  background: #e91e63;
  color: #fff;
  text-decoration: none;
  font-weight: 600;
  font-size: 14px;
  padding: 10px 18px;
  border-radius: 10px;
  box-shadow: 0 2px 8px rgba(233, 30, 99, 0.2);
  transition: background 0.2s ease;
}

.shop-link-btn:hover {
  background: #c2185b;
}

.redemptions-error {
  padding: 36px 20px;
  text-align: center;
  background: #fff5f5;
  border: 1px solid #fecaca;
  border-radius: 12px;
  color: #b91c1c;
}

.redemptions-error i {
  font-size: 32px;
  margin-bottom: 10px;
}

.empty-view {
  padding: 50px 20px;
  text-align: center;
  color: #636e72;
  background: #fff;
  border-radius: 14px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.05);
}

.empty-view i {
  font-size: 56px;
  margin-bottom: 16px;
  color: #e91e63;
}

.empty-view h3 {
  margin: 0 0 8px;
  color: #2d3436;
  font-size: 20px;
}

.empty-view p {
  margin: 0 0 20px;
  font-size: 14px;
}

.empty-cta-btn {
  display: inline-block;
  background: #e91e63;
  color: #fff;
  text-decoration: none;
  font-weight: 600;
  padding: 10px 20px;
  border-radius: 10px;
}

.period-filter-wrap {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
  margin: 8px 0 16px;
  padding: 12px 16px;
  background: #fff;
  border-radius: 12px;
  box-shadow: 0 1px 8px rgba(0, 0, 0, 0.06);
}

.period-filter-label {
  font-weight: 600;
  color: #444;
  font-size: 15px;
}

.period-filter-select {
  flex: 1;
  min-width: 220px;
  max-width: 420px;
  padding: 10px 14px;
  border-radius: 10px;
  border: 1.5px solid rgba(233, 30, 99, 0.27);
  font-size: 15px;
  color: #333;
  background: #fff;
  cursor: pointer;
}

.period-filter-select:focus {
  outline: none;
  border-color: #e91e63;
  box-shadow: 0 0 0 2px rgba(233, 30, 99, 0.15);
}

.scroll {
  overflow-x: auto;
  margin-top: 12px;
  border-radius: 12px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.06);
  background: #fff;
}

.redemptions-table {
  width: 100%;
  min-width: 780px;
  border-collapse: collapse;
  background: #fff;
}

.redemptions-table thead th {
  background: #e91e63;
  color: #fff;
  font-weight: 600;
  font-size: 14px;
  text-align: left;
  padding: 13px 12px;
  white-space: nowrap;
}

.redemptions-table tbody td {
  padding: 12px;
  border-bottom: 1px solid #f1f5f9;
  font-size: 14px;
  color: #334155;
  vertical-align: middle;
}

.redemptions-table tbody tr:hover td {
  background: #fdf8fa;
}

.period-group-header td {
  background: #f8fafc !important;
  color: #475569 !important;
  font-weight: 700;
  font-size: 14px;
  padding: 10px 14px !important;
  border-bottom: 1px solid #e2e8f0;
}

.redemptions-empty-msg {
  text-align: center;
  padding: 28px 16px !important;
  color: #64748b;
}

.mode-chip {
  display: inline-block;
  padding: 4px 10px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
  white-space: nowrap;
}

.mode-chip.is-bonus {
  background: #fce7f3;
  color: #be185d;
}

.mode-chip.is-mixed {
  background: #ede9fe;
  color: #6d28d9;
}

.product-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.product-chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  background: #f1f5f9;
  color: #1e293b;
  padding: 4px 9px;
  border-radius: 8px;
  font-size: 12px;
  font-weight: 500;
}

.product-chip-total {
  color: #e91e63;
  font-weight: 700;
}

.payment-detail {
  display: flex;
  flex-direction: column;
  gap: 2px;
  white-space: nowrap;
}

.payment-total {
  color: #0f172a;
  font-size: 14px;
}

.payment-line {
  font-size: 12px;
  color: #64748b;
}

.payment-line.is-extra {
  color: #6d28d9;
  font-weight: 600;
}

.voucher-img {
  width: 48px;
  height: 48px;
  object-fit: cover;
  border-radius: 8px;
  border: 1px solid #e2e8f0;
  display: block;
}

.no-voucher {
  color: #94a3b8;
}

.status-cell {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;
}

.status-badge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 10px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
  white-space: nowrap;
}

.status-badge.pending {
  background: #fef3c7;
  color: #92400e;
}

.status-badge.approved {
  background: #dcfce7;
  color: #166534;
}

.status-badge.rejected {
  background: #fee2e2;
  color: #991b1b;
}

.delivered-chip {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 600;
  background: #e0f2fe;
  color: #0369a1;
}

.invoice-link-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 6px 12px;
  border-radius: 8px;
  background: #fdf2f8;
  color: #be185d;
  border: 1px solid #fbcfe8;
  text-decoration: none;
  font-size: 13px;
  font-weight: 600;
  white-space: nowrap;
}

.invoice-link-btn:hover {
  background: #fce7f3;
}
</style>
