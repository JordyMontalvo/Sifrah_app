<template>
  <transition name="voucher-sheet">
    <div v-if="open" class="voucher-sheet" @keydown.esc="$emit('close')">
      <div class="voucher-sheet__backdrop" aria-hidden="true" @click="$emit('close')"></div>

      <div
        ref="panel"
        class="voucher-sheet__panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="voucher-sheet-title"
        aria-describedby="voucher-sheet-desc"
        tabindex="-1"
      >
        <div class="voucher-sheet__body">
          <span class="voucher-sheet__handle" aria-hidden="true"></span>

          <div class="voucher-sheet__header">
            <h2 id="voucher-sheet-title" class="voucher-sheet__title">Pago con comprobante</h2>
            <button type="button" class="voucher-sheet__close" aria-label="Cerrar" @click="$emit('close')">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
            </button>
          </div>
          <p id="voucher-sheet-desc" class="voucher-sheet__desc">Elige dónde hiciste o harás el pago.</p>

          <!-- Canal: los métodos de pago activos configurados en el admin -->
          <h3 class="voucher-sheet__subtitle">Selecciona un canal</h3>
          <p v-if="loading" class="voucher-sheet__note">Cargando canales…</p>
          <p v-else-if="methods.length === 0" class="voucher-sheet__note">No hay canales de pago disponibles.</p>
          <div v-else class="voucher-sheet__channels" role="radiogroup" aria-label="Canal de pago">
            <button
              v-for="method in methods"
              :key="method.id"
              type="button"
              role="radio"
              class="voucher-sheet__channel"
              :class="{ 'is-selected': isSelected(method) }"
              :aria-checked="String(isSelected(method))"
              @click="$emit('select', method.id)"
            >
              {{ channelLabel(method) }}
            </button>
          </div>

          <!-- Datos del canal elegido -->
          <section v-if="selectedMethod" class="voucher-sheet__account" aria-live="polite">
            <h3 class="voucher-sheet__account-title">{{ accountTitle }}</h3>
            <p v-if="isCash && !accountRows.length" class="voucher-sheet__account-text">
              {{ selectedMethod.type || "Realiza el pago en efectivo y registra aquí tu comprobante." }}
            </p>
            <div v-for="row in accountRows" :key="row.label" class="voucher-sheet__row">
              <div class="voucher-sheet__row-text">
                <span class="voucher-sheet__row-label">{{ row.label }}</span>
                <span class="voucher-sheet__row-value">{{ row.value }}</span>
              </div>
              <button
                v-if="row.copy"
                type="button"
                class="voucher-sheet__copy"
                :aria-label="`Copiar ${row.label.toLowerCase()}`"
                @click="copy(row)"
              >
                {{ copiedLabel === row.label ? "Copiado" : "Copiar" }}
              </button>
            </div>
          </section>

          <!-- Comprobante 1 (obligatorio) -->
          <section class="voucher-sheet__card">
            <h3 class="voucher-sheet__card-title">Comprobante</h3>
            <input
              class="voucher-sheet__input"
              type="text"
              inputmode="numeric"
              placeholder="Ingresa el número de operación"
              aria-label="Número de operación"
              :value="voucherNumber"
              @input="$emit('number-input', $event, 'voucherNumber')"
            />
            <input id="sheet-voucher-file" class="voucher-sheet__file" type="file" accept="image/*" @change="$emit('file-change', $event)" />
            <label for="sheet-voucher-file" class="voucher-sheet__attach">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V4M7.5 8.5L12 4l4.5 4.5M4 15v3.5A1.5 1.5 0 0 0 5.5 20h13a1.5 1.5 0 0 0 1.5-1.5V15" /></svg>
              {{ voucherPreview ? "Cambiar comprobante" : "Adjuntar comprobante" }}
            </label>
            <img v-if="voucherPreview" :src="voucherPreview" class="voucher-sheet__preview" alt="Comprobante de pago" />
          </section>

          <!-- Comprobante 2 (opcional): al adjuntarlo, su número de operación es obligatorio -->
          <section v-if="showSecond" class="voucher-sheet__card">
            <div class="voucher-sheet__card-head">
              <h3 class="voucher-sheet__card-title">Segundo comprobante</h3>
              <button type="button" class="voucher-sheet__remove" @click="removeSecond">Quitar</button>
            </div>
            <input
              class="voucher-sheet__input"
              type="text"
              inputmode="numeric"
              placeholder="Ingresa el número de operación"
              aria-label="Número de operación del segundo comprobante"
              :value="voucherNumber2"
              @input="$emit('number-input', $event, 'voucherNumber2')"
            />
            <input id="sheet-voucher-file-2" class="voucher-sheet__file" type="file" accept="image/*" @change="$emit('file-change-2', $event)" />
            <label for="sheet-voucher-file-2" class="voucher-sheet__attach">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V4M7.5 8.5L12 4l4.5 4.5M4 15v3.5A1.5 1.5 0 0 0 5.5 20h13a1.5 1.5 0 0 0 1.5-1.5V15" /></svg>
              {{ voucherPreview2 ? "Cambiar comprobante" : "Adjuntar comprobante" }}
            </label>
            <img v-if="voucherPreview2" :src="voucherPreview2" class="voucher-sheet__preview" alt="Segundo comprobante de pago" />
          </section>
          <button v-else type="button" class="voucher-sheet__add" @click="secondOpen = true">
            + Añadir otro comprobante
          </button>

          <p v-if="error" class="voucher-sheet__error" role="alert">{{ error }}</p>
        </div>

        <div class="voucher-sheet__footer">
          <div class="voucher-sheet__total">
            <span>Total a pagar</span>
            <strong>S/ {{ amount.toFixed(2) }}</strong>
          </div>
          <button type="button" class="voucher-sheet__submit" :disabled="!canSubmit || sending" @click="$emit('submit')">
            <template v-if="sending"><i class="fas fa-spinner fa-spin" aria-hidden="true"></i> Enviando…</template>
            <template v-else>Enviar comprobante</template>
          </button>
          <p class="voucher-sheet__footnote">Tu pago quedará en revisión.</p>
        </div>
      </div>
    </div>
  </transition>
</template>

<script>
import { toTitleCase } from "@/utils/displayFormat";

/**
 * Hoja inferior del pago con comprobante en el checkout móvil.
 * Solo presenta y emite: el checkout guarda el canal, los números de operación
 * y los archivos, y decide cuándo se puede enviar (canProcessOrder).
 *
 * @emits select (methodId)            al elegir un canal
 * @emits number-input (event, field)  al escribir un número de operación
 * @emits file-change / file-change-2  al adjuntar el comprobante 1 / 2
 * @emits remove-second                al quitar el segundo comprobante
 * @emits submit                       al tocar «Enviar comprobante»
 * @emits close                        al tocar el fondo, la X o pulsar Esc
 */
export default {
  name: "VoucherPaymentSheet",
  props: {
    open: { type: Boolean, default: false },
    methods: { type: Array, default: () => [] },
    selectedId: { type: [String, Number], default: "" },
    loading: { type: Boolean, default: false },
    amount: { type: Number, default: 0 },
    voucherNumber: { type: String, default: "" },
    voucherPreview: { type: String, default: null },
    voucherNumber2: { type: String, default: "" },
    voucherPreview2: { type: String, default: null },
    canSubmit: { type: Boolean, default: false },
    sending: { type: Boolean, default: false },
    error: { type: String, default: null },
  },
  data() {
    return {
      secondOpen: false,
      copiedLabel: "",
    };
  },
  computed: {
    selectedMethod() {
      return this.methods.find((method) => this.isSelected(method)) || null;
    },
    channelName() {
      return this.selectedMethod ? this.channelLabel(this.selectedMethod) : "";
    },
    isCash() {
      return /efectivo/i.test(this.channelName);
    },
    isWallet() {
      return /yape|plin/i.test(this.channelName);
    },
    accountTitle() {
      if (this.isCash) return "Pago en efectivo";
      if (/yape/i.test(this.channelName)) return "Datos para yapear";
      if (/plin/i.test(this.channelName)) return "Datos para plinear";
      return `Datos de la cuenta ${this.channelName}`;
    },
    accountRows() {
      const method = this.selectedMethod;
      if (!method) return [];
      return [
        { label: "Titular", value: method.holder },
        { label: this.isWallet ? "Número de celular" : "Número de cuenta", value: method.account, copy: true },
        { label: "CCI", value: method.cci, copy: true },
      ].filter((row) => row.value && String(row.value).trim());
    },
    showSecond() {
      return this.secondOpen || Boolean(this.voucherPreview2);
    },
  },
  watch: {
    open(isOpen) {
      if (isOpen) {
        // El foco entra al diálogo y al cerrar vuelve al control que lo abrió
        this.returnFocusTo = document.activeElement;
        this.$nextTick(() => this.$refs.panel && this.$refs.panel.focus());
      } else if (this.returnFocusTo && this.returnFocusTo.isConnected) {
        this.returnFocusTo.focus();
        this.returnFocusTo = null;
      }
    },
  },
  beforeDestroy() {
    clearTimeout(this.copiedTimer);
  },
  methods: {
    // «INTERBANK» → «Interbank»; las siglas (BCP, BBVA) se mantienen
    channelLabel(method) {
      return toTitleCase(method.name);
    },
    isSelected(method) {
      return this.selectedId !== "" && String(method.id) === String(this.selectedId);
    },
    removeSecond() {
      this.secondOpen = false;
      this.$emit("remove-second");
    },
    async copy(row) {
      const text = String(row.value).trim();
      try {
        await navigator.clipboard.writeText(text);
      } catch (err) {
        // Respaldo para navegadores sin la API del portapapeles (o sin permiso)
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
      this.copiedLabel = row.label;
      clearTimeout(this.copiedTimer);
      this.copiedTimer = setTimeout(() => {
        this.copiedLabel = "";
      }, 1500);
    },
  },
};
</script>

<style scoped>
.voucher-sheet {
  position: fixed;
  inset: 0;
  z-index: 60;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  font-family: "Segoe UI", -apple-system, BlinkMacSystemFont, Roboto, "Helvetica Neue", Arial, sans-serif;
  color: #1a1a1a;
}

.voucher-sheet__backdrop {
  position: absolute;
  inset: 0;
  background: rgba(35, 31, 36, 0.45);
}

/* Contenido con scroll y pie (total + enviar) siempre visible */
.voucher-sheet__panel {
  position: relative;
  display: flex;
  flex-direction: column;
  max-height: 92%;
  border-radius: 20px 20px 0 0;
  background: #fff;
  box-shadow: 0 -8px 24px rgba(0, 0, 0, 0.12);
  outline: none;
}

.voucher-sheet__body {
  display: flex;
  flex-direction: column;
  min-height: 0;
  padding: 8px 16px 16px;
  overflow-y: auto;
  overscroll-behavior: contain;
}

/* Con contenido largo el cuerpo hace scroll: ningún bloque se encoge */
.voucher-sheet__body > * {
  flex-shrink: 0;
}

.voucher-sheet__handle {
  align-self: center;
  width: 44px;
  height: 4px;
  margin-bottom: 12px;
  border-radius: 4px;
  background: #d9d3d7;
}

.voucher-sheet__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.voucher-sheet__title {
  margin: 0;
  font-size: 1.25rem;
  font-weight: 700;
}

.voucher-sheet__close {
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

.voucher-sheet__close svg,
.voucher-sheet__attach svg {
  width: 22px;
  height: 22px;
  flex-shrink: 0;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.6;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.voucher-sheet__desc {
  margin: 2px 0 12px;
  color: #6b6b6b;
  font-size: 0.88rem;
}

.voucher-sheet__subtitle {
  margin: 0 0 8px;
  font-size: 1rem;
  font-weight: 700;
}

.voucher-sheet__note {
  margin: 0 0 12px;
  color: #6b6b6b;
  font-size: 0.88rem;
}

/* Control segmentado de canales; si hay muchos, se desplaza en horizontal */
.voucher-sheet__channels {
  display: flex;
  gap: 2px;
  margin-bottom: 12px;
  padding: 4px;
  overflow-x: auto;
  border: 1px solid #ece4e9;
  border-radius: 12px;
  background: #f6f3f6;
  scrollbar-width: none;
}

.voucher-sheet__channels::-webkit-scrollbar {
  display: none;
}

.voucher-sheet__channel {
  position: relative;
  flex: 1 0 auto;
  min-width: 72px;
  min-height: 40px;
  padding: 6px 10px;
  border: 0;
  border-radius: 9px;
  background: transparent;
  color: #1a1a1a;
  font: inherit;
  font-size: 0.85rem;
  font-weight: 700;
  white-space: nowrap;
  cursor: pointer;
  transition: background-color 0.15s ease, color 0.15s ease;
}

/* Separador entre canales no elegidos */
.voucher-sheet__channel + .voucher-sheet__channel::before {
  content: "";
  position: absolute;
  top: 10px;
  bottom: 10px;
  left: -1px;
  width: 1px;
  background: #cfc6cb;
}

.voucher-sheet__channel.is-selected::before,
.voucher-sheet__channel.is-selected + .voucher-sheet__channel::before {
  content: none;
}

.voucher-sheet__channel.is-selected {
  background: #fce4ec;
  color: #ad1457;
  text-decoration: underline;
  text-decoration-thickness: 2px;
  text-underline-offset: 5px;
}

.voucher-sheet__channel:focus-visible,
.voucher-sheet__close:focus-visible,
.voucher-sheet__copy:focus-visible,
.voucher-sheet__add:focus-visible,
.voucher-sheet__remove:focus-visible,
.voucher-sheet__submit:focus-visible {
  outline: 2px solid #d81b60;
  outline-offset: 2px;
}

/* Datos del canal elegido */
.voucher-sheet__account {
  margin-bottom: 12px;
  padding: 14px;
  border: 1px solid #f8d7e3;
  border-radius: 12px;
  background: #fff5f8;
}

.voucher-sheet__account-title {
  margin: 0 0 8px;
  font-size: 0.95rem;
  font-weight: 700;
}

.voucher-sheet__account-text {
  margin: -4px 0 0;
  color: #333;
  font-size: 0.85rem;
}

.voucher-sheet__row {
  display: flex;
  align-items: center;
  gap: 12px;
}

.voucher-sheet__row + .voucher-sheet__row {
  margin-top: 8px;
}

.voucher-sheet__row-text {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.voucher-sheet__row-label {
  color: #555;
  font-size: 0.82rem;
}

.voucher-sheet__row-value {
  font-size: 0.88rem;
  font-weight: 700;
  overflow-wrap: anywhere;
}

.voucher-sheet__copy {
  flex-shrink: 0;
  min-width: 68px;
  min-height: 38px;
  padding: 6px 12px;
  border: 1px solid #f1a7c3;
  border-radius: 10px;
  background: #fff;
  color: #ad1457;
  font: inherit;
  font-size: 0.88rem;
  font-weight: 700;
  cursor: pointer;
}

/* Tarjeta de cada comprobante */
.voucher-sheet__card {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-bottom: 8px;
  padding: 14px;
  border: 1px solid #ece4e9;
  border-radius: 14px;
  background: #fff;
}

.voucher-sheet__card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.voucher-sheet__card-title {
  margin: 0;
  font-size: 1rem;
  font-weight: 700;
}

.voucher-sheet__remove {
  padding: 4px 2px;
  border: 0;
  background: none;
  color: #ad1457;
  font: inherit;
  font-size: 0.85rem;
  font-weight: 700;
  cursor: pointer;
}

.voucher-sheet__input {
  width: 100%;
  box-sizing: border-box;
  min-height: 44px;
  padding: 10px 14px;
  border: 1px solid #ece4e9;
  border-radius: 10px;
  background: #fff;
  color: #1a1a1a;
  font: inherit;
  font-size: 0.95rem;
}

.voucher-sheet__input::placeholder {
  color: #7a7378;
}

.voucher-sheet__input:focus {
  outline: none;
  border-color: #f48fb1;
  box-shadow: 0 0 0 3px rgba(233, 30, 99, 0.12);
}

/* Input de archivo oculto pero accesible: la etiqueta es el botón */
.voucher-sheet__file {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  padding: 0;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
  border: 0;
}

.voucher-sheet__attach {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 44px;
  padding: 8px 12px;
  border: 1px solid #ece4e9;
  border-radius: 10px;
  background: #fff;
  font-size: 0.88rem;
  font-weight: 700;
  cursor: pointer;
}

.voucher-sheet__attach svg {
  width: 20px;
  height: 20px;
}

.voucher-sheet__file:focus-visible + .voucher-sheet__attach {
  outline: 2px solid #d81b60;
  outline-offset: 2px;
}

.voucher-sheet__preview {
  display: block;
  max-width: 100%;
  max-height: 200px;
  border-radius: 10px;
  object-fit: contain;
}

.voucher-sheet__add {
  width: 100%;
  min-height: 42px;
  margin-top: 4px;
  border: 1px solid #f1a7c3;
  border-radius: 10px;
  background: #fff;
  color: #ad1457;
  font: inherit;
  font-size: 0.95rem;
  font-weight: 700;
  cursor: pointer;
}

.voucher-sheet__error {
  margin: 12px 0 0;
  padding: 10px 12px;
  border-radius: 10px;
  background: #fdecea;
  color: #b3261e;
  font-size: 0.88rem;
  font-weight: 600;
}

/* Pie: total y envío */
.voucher-sheet__footer {
  flex-shrink: 0;
  padding: 14px 16px calc(12px + env(safe-area-inset-bottom, 0px));
  border-top: 1px solid #ece4e9;
  background: #fff;
}

.voucher-sheet__total {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 10px;
  font-size: 0.9rem;
  font-weight: 700;
}

.voucher-sheet__total strong {
  font-size: 1.3rem;
  font-weight: 800;
  white-space: nowrap;
}

.voucher-sheet__submit {
  width: 100%;
  height: 46px;
  border: 0;
  border-radius: 12px;
  background: #d81b60;
  color: #fff;
  font: inherit;
  font-size: 1rem;
  font-weight: 700;
  cursor: pointer;
  transition: background-color 0.15s ease;
}

.voucher-sheet__submit:hover:not(:disabled) {
  background: #ad1457;
}

.voucher-sheet__submit:disabled {
  background: #ebe5e9;
  color: #8f868b;
  cursor: not-allowed;
}

.voucher-sheet__footnote {
  margin: 8px 0 0;
  color: #555;
  font-size: 0.8rem;
}

/* Entrada: el fondo aparece y el panel sube */
.voucher-sheet-enter-active,
.voucher-sheet-leave-active {
  transition: opacity 0.2s ease;
}

.voucher-sheet-enter-active .voucher-sheet__panel,
.voucher-sheet-leave-active .voucher-sheet__panel {
  transition: transform 0.25s ease;
}

.voucher-sheet-enter,
.voucher-sheet-leave-to {
  opacity: 0;
}

.voucher-sheet-enter .voucher-sheet__panel,
.voucher-sheet-leave-to .voucher-sheet__panel {
  transform: translateY(100%);
}

@media (prefers-reduced-motion: reduce) {
  .voucher-sheet-enter-active,
  .voucher-sheet-leave-active,
  .voucher-sheet-enter-active .voucher-sheet__panel,
  .voucher-sheet-leave-active .voucher-sheet__panel {
    transition: none;
  }
}
</style>
