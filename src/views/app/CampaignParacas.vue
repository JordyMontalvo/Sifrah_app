<template>
  <App :session="session" :office_id="office_id" :title="campaign ? campaign.title : 'Viaje a Paracas'">
    <Spinner v-if="loading" :size="40" color="#e91e63" />

    <div v-else-if="campaign" class="cp-view">
      <!-- Banner -->
      <section class="cp-hero" :style="heroStyle">
        <div class="cp-hero-content">
          <div class="cp-hero-head">
            <i class="fas fa-bus cp-hero-icon" aria-hidden="true"></i>
            <h1 class="cp-hero-title">{{ campaign.title }}</h1>
          </div>
          <p class="cp-hero-desc" v-if="campaign.description">{{ campaign.description }}</p>
          <span class="cp-hero-line"></span>
          <p class="cp-hero-period">{{ periodText }}</p>
          <span v-if="campaign.status === 'upcoming'" class="cp-hero-badge">Próximamente</span>
          <span v-else-if="campaign.status === 'finished'" class="cp-hero-badge">Calificación finalizada</span>
        </div>
      </section>

      <p v-if="!campaign.enabled" class="cp-empty">Esta campaña no está disponible por el momento.</p>

      <template v-else-if="q">
        <h2 class="cp-section-title">
          <i class="fas fa-bullseye" aria-hidden="true"></i>
          Tu calificación
        </h2>

        <div class="cp-grid" :class="{ 'cp-grid--swap': !q.firstSilver.active && q.team.active }">
          <!-- Tu primer Plata -->
          <article class="cp-card cp-card--silver" :class="{ 'cp-card--locked': !q.firstSilver.active }">
            <header class="cp-card-head">
              <i class="fas fa-award cp-icon-silver" aria-hidden="true"></i>
              <h3>Tu primer Plata</h3>
            </header>

            <template v-if="q.firstSilver.active">
              <span class="cp-pill" v-if="q.firstSilver.nextLabel">Ahora vas por {{ q.firstSilver.nextLabel }}</span>
              <span class="cp-pill cp-pill--ok" v-else>Ya alcanzaste Plata</span>

              <div class="cp-ranks">
                <template v-for="(m, i) in q.firstSilver.milestones">
                  <i v-if="i > 0" :key="'arrow-' + m.key" class="fas fa-long-arrow-alt-right cp-rank-arrow" aria-hidden="true"></i>
                  <div
                    :key="m.key"
                    class="cp-rank"
                    :class="{
                      'cp-rank--on': m.done,
                      'cp-rank--win': m.key === 'PLATA' && q.firstSilver.completed,
                    }"
                  >
                    <span class="cp-rank-medal"><i class="fas fa-award"></i></span>
                    <strong>{{ m.label }}</strong>
                  </div>
                </template>
              </div>

              <div class="cp-divider"></div>
              <div class="cp-promo-row">
                <span>Promociones del mes</span>
                <span><b :class="{ 'cp-ok': promotions.completed }">{{ promotions.current }}</b> / {{ promotions.target }}</span>
              </div>
              <p v-if="q.firstSilver.completed" class="cp-qualified">
                <i class="fas fa-check-circle"></i> Ya calificaste al viaje a Paracas
              </p>
              <router-link to="/rango" class="cp-btn cp-btn--outline">Ver mi progreso de rango</router-link>
            </template>

            <div v-else class="cp-locked">
              <i class="fas fa-lock" aria-hidden="true"></i>
              <p>Ya cerraste Plata o superior<br />en un ciclo anterior</p>
            </div>
          </article>

          <!-- Compras personales -->
          <article class="cp-card">
            <header class="cp-card-head">
              <i class="fas fa-shopping-cart cp-icon-pink" aria-hidden="true"></i>
              <h3>Compras personales</h3>
            </header>

            <div class="cp-bars">
              <div class="cp-bar-row" v-for="row in personalRows" :key="row.key">
                <template v-if="row.key === 'products'">
                  <h4 class="cp-points-title">{{ row.label }}</h4>
                  <p class="cp-points-goal">Meta: {{ formatNum(row.target) }} puntos (aprox. {{ approxProducts(row.target) }})</p>
                </template>
                <div class="cp-bar-label" v-else>
                  <span>{{ row.label }}</span>
                  <span v-if="row.activeText" class="cp-ok">{{ row.activeText }}</span>
                  <span v-else><b>{{ formatNum(row.current) }}</b> / {{ formatNum(row.target) }}{{ row.unit }}</span>
                </div>
                <div class="cp-bar">
                  <div class="cp-bar-fill" :style="{ width: (row.activeText ? 100 : pct(row.current, row.target)) + '%' }"></div>
                </div>
                <div class="cp-points-info" v-if="row.key === 'products'">
                  <p>Avance: {{ formatNum(row.current) }} puntos (aprox. {{ approxProducts(row.current) }})</p>
                  <p v-if="row.current < row.target">Te faltan {{ formatNum(row.target - row.current) }} puntos</p>
                  <p v-else class="cp-ok">¡Meta de puntos cumplida!</p>
                </div>
              </div>
            </div>

            <p v-if="q.personal.completed" class="cp-qualified">
              <i class="fas fa-check-circle"></i> Ya calificaste al viaje a Paracas
            </p>
            <router-link to="/activation" class="cp-btn cp-btn--solid">Ir a la tienda</router-link>
          </article>

          <!-- Volumen de equipo -->
          <article class="cp-card cp-card--team" :class="{ 'cp-card--locked': !q.team.active }">
            <template v-if="q.team.active">
              <header class="cp-card-head">
                <i class="fas fa-users cp-icon-pink" aria-hidden="true"></i>
                <h3>Volumen de equipo</h3>
                <button type="button" class="cp-toggle" :class="{ 'is-open': teamOpen }" @click="teamOpen = !teamOpen" :aria-expanded="teamOpen ? 'true' : 'false'" :aria-label="teamOpen ? 'Ocultar detalle' : 'Ver detalle'">
                  <i class="fas fa-chevron-down" aria-hidden="true"></i>
                </button>
              </header>

              <div v-show="teamOpen" class="cp-team-detail">
              <ul class="cp-cycles">
                <li v-for="c in q.team.cycles" :key="c.label">
                  <span>{{ c.label }}</span><span>{{ formatNum(c.points) }} pts</span>
                </li>
              </ul>

              <div class="cp-team-summary">
                <div><strong>Promedio</strong><strong>{{ formatNum(q.team.average) }} pts</strong></div>
              </div>
              </div>

              <div class="cp-team-summary" :class="{ 'cp-team-summary--flat': !teamOpen }">
                <div class="cp-meta"><strong>Meta +{{ q.team.growthPercent }}%</strong><strong>{{ formatNum(q.team.goal) }} pts</strong></div>
              </div>

              <div class="cp-bar cp-bar--lg">
                <div class="cp-bar-fill" :style="{ width: q.team.percent + '%' }">
                  <span v-if="q.team.percent >= 15">{{ q.team.percent }}%</span>
                </div>
              </div>
              <div class="cp-bar-label cp-team-foot">
                <span><b class="cp-dark">{{ formatNum(q.team.current) }}</b> / {{ formatNum(q.team.goal) }} pts</span>
                <span v-if="q.team.missing > 0" class="cp-pink">Te faltan <b>{{ formatNum(q.team.missing) }} pts</b></span>
              </div>
              <div class="cp-divider"></div>
              <div class="cp-promo-row">
                <span>Promociones del mes</span>
                <span><b :class="{ 'cp-ok': promotions.completed }">{{ promotions.current }}</b> / {{ promotions.target }}</span>
              </div>
              <p v-if="q.team.completed" class="cp-qualified">
                <i class="fas fa-check-circle"></i> Ya calificaste al viaje a Paracas
              </p>

              <router-link to="/tree" class="cp-btn cp-btn--outline">Ver mi organización</router-link>
            </template>

            <div v-else class="cp-locked">
              <i class="fas fa-lock" aria-hidden="true"></i>
              <h3>Volumen de equipo</h3>
              <p v-if="q.team.noHistory">Sin historial de volumen reciente</p>
              <p v-else>Disponible si ya cerraste<br />Plata o superior</p>
            </div>
          </article>
        </div>

      </template>
    </div>

    <p v-else class="cp-empty">No se pudo cargar la campaña.</p>
  </App>
</template>

<script>
import App from "@/views/layouts/App";
import Spinner from "@/components/Spinner.vue";
import api from "@/api";

const MONTHS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

export default {
  components: { App, Spinner },
  data() {
    return { loading: true, campaign: null, q: null, teamOpen: false };
  },
  computed: {
    session() {
      return this.$store.state.session;
    },
    office_id() {
      return this.$store.state.office_id;
    },
    heroStyle() {
      if (!this.campaign) return {};
      const custom = this.campaign.banner;
      const desk = custom || "/img/paracas-banner.svg";
      const mob = this.campaign.bannerMobile || desk;
      return { "--hero-bg": `url("${desk}")`, "--hero-bg-m": `url("${mob}")` };
    },
    periodText() {
      const c = this.campaign;
      if (!c) return "";
      const [sy, sm, sd] = c.startDate.split("-").map(Number);
      const [ey, em, ed] = c.endDate.split("-").map(Number);
      if (sy === ey && sm === em) return `Del ${sd} al ${ed} de ${MONTHS[em - 1]} de ${ey}`;
      if (sy === ey) return `Del ${sd} de ${MONTHS[sm - 1]} al ${ed} de ${MONTHS[em - 1]} de ${ey}`;
      return `Del ${sd} de ${MONTHS[sm - 1]} de ${sy} al ${ed} de ${MONTHS[em - 1]} de ${ey}`;
    },
    personalRows() {
      const p = this.q.personal;
      const f = p.first;
      return [
        { key: "first", label: "Activación", current: f.current, target: f.target, unit: " pts", activeText: f.active ? "Activo" : "" },
        { key: "products", label: "Puntos adicionales", current: p.products.current, target: p.products.target, unit: " pts" },
        { key: "promotions", label: "Promociones", current: Math.min(p.promotions.current, p.promotions.target), target: p.promotions.target, unit: "" },
      ];
    },
    // Requisito único de promociones del mes (mismo en las tres tarjetas)
    promotions() {
      const fromServer = (this.q.firstSilver && this.q.firstSilver.promotions) || (this.q.team && this.q.team.promotions);
      if (fromServer) return fromServer;
      const p = this.q.personal.promotions;
      return { current: Math.min(p.current, p.target), target: p.target, completed: p.current >= p.target };
    },
  },
  async created() {
    try {
      const { data } = await api.CampaignParacas.GET(this.session);
      if (data.error && data.msg === "invalid session") {
        this.$router.push("/login");
        return;
      }
      if (!data.error) {
        this.campaign = data.campaign;
        this.q = data.qualification;
      }
    } catch (e) {
      console.error(e);
    } finally {
      this.loading = false;
    }
  },
  methods: {
    // Referencia para el socio: un producto equivale a unos 40 puntos.
    approxProducts(points) {
      const n = Math.round((Number(points) || 0) / 4) / 10;
      return `${String(n).replace(".", ",")} ${n === 1 ? "producto" : "productos"}`;
    },
    formatNum(n) {
      return Number(n || 0).toLocaleString("en-US");
    },
    pct(cur, target) {
      cur = Math.max(0, Number(cur) || 0);
      if (!target) return cur > 0 ? 100 : 0;
      return Math.min(100, Math.round((cur / target) * 100));
    },
  },
};
</script>

<style scoped>
.cp-view {
  --pink: #e6006e; --pink-2: #ff3d94; --ink: #14161a; --muted: #6b6f76;
  font-family: 'Open Sans', sans-serif; max-width: 1640px; margin: 0 auto; padding: 8px 8px 48px;
}

/* ---------- Hero ---------- */
.cp-hero {
  position: relative; border-radius: 22px; overflow: hidden; min-height: clamp(340px, 38vh, 460px);
  display: flex; align-items: center; padding: 48px 60px;
  background: #0f1621 var(--hero-bg) right center/cover no-repeat;
  box-shadow: 0 18px 40px -18px rgba(15, 22, 33, .55);
}
.cp-hero::before {
  content: ""; position: absolute; inset: 0;
  background: linear-gradient(90deg, rgba(8,12,20,.95) 0%, rgba(8,12,20,.78) 28%, rgba(8,12,20,.25) 55%, rgba(8,12,20,0) 72%);
}
.cp-hero-content { position: relative; color: #fff; max-width: 620px; animation: cp-rise .6s ease both; }
.cp-hero-icon {
  color: var(--pink); font-size: 42px; margin-bottom: 14px;
  filter: drop-shadow(0 4px 10px rgba(230,0,110,.45));
}
.cp-hero-title {
  color: #fff; font-size: 62px; font-weight: 800; line-height: 1.02; margin: 0; letter-spacing: -1.5px;
  text-shadow: 0 4px 18px rgba(0,0,0,.35);
}
.cp-hero-desc { font-size: 32px; font-weight: 400; margin: 6px 0 0; color: #fff; }
.cp-hero-line { display: block; width: 86px; height: 4px; background: var(--pink); border-radius: 2px; margin: 24px 0 18px; }
.cp-hero-period { font-size: 22px; margin: 0; color: rgba(255,255,255,.92); }
.cp-hero-badge {
  display: inline-block; margin-top: 16px; background: var(--pink); color: #fff;
  padding: 5px 14px; border-radius: 999px; font-size: 13px; font-weight: 700; letter-spacing: .3px;
}

/* ---------- Section ---------- */
.cp-section-title {
  display: flex; align-items: center; gap: 14px; font-size: 36px; font-weight: 800;
  margin: 44px 0 26px; color: var(--ink); letter-spacing: -.5px;
}
.cp-section-title i { color: var(--pink); font-size: 34px; }

.cp-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 24px; }
.cp-card {
  background: #fff; border: 1px solid #eee; border-radius: 16px; padding: 28px 26px 24px;
  box-shadow: 0 10px 30px -12px rgba(20,22,26,.18), 0 2px 6px rgba(20,22,26,.04);
  display: flex; flex-direction: column; min-height: clamp(420px, 46vh, 540px);
  transition: transform .2s ease, box-shadow .2s ease; animation: cp-rise .5s ease both;
}
.cp-card:nth-child(2) { animation-delay: .08s; }
.cp-card:nth-child(3) { animation-delay: .16s; }
.cp-card:not(.cp-card--locked):hover { transform: translateY(-4px); box-shadow: 0 18px 40px -14px rgba(230,0,110,.28); }
.cp-card--locked { background: linear-gradient(180deg, #f3f3f3, #ececec); border-color: #e6e6e6; box-shadow: 0 6px 18px -10px rgba(0,0,0,.15); }

.cp-card-head { display: flex; align-items: center; gap: 12px; margin-bottom: 18px; }
.cp-card-head h3 { font-size: 26px; font-weight: 800; margin: 0; color: var(--ink); letter-spacing: -.3px; }
.cp-icon-pink { color: var(--pink); font-size: 26px; }
.cp-icon-silver { color: #a3a8ae; font-size: 28px; }

.cp-pill {
  align-self: flex-start; background: #fde6f0; color: var(--pink); font-weight: 700; font-size: 17px;
  padding: 7px 22px; border-radius: 999px; box-shadow: inset 0 0 0 1px rgba(230,0,110,.08);
}
.cp-pill--ok { background: #e3f5e9; color: #1b8a4b; }

/* ---------- Ranks ---------- */
.cp-ranks { display: flex; align-items: center; justify-content: space-around; margin: 30px 0 22px; }
.cp-rank { display: flex; flex-direction: column; align-items: center; gap: 10px; color: #9aa0a6; }
.cp-rank-medal {
  width: 74px; height: 74px; border-radius: 50%; display: flex; align-items: center; justify-content: center;
  font-size: 32px; color: #9aa0a6;
  background: radial-gradient(circle at 35% 30%, #fbfbfb, #dcdfe2);
  border: 2px solid #cfd3d7; box-shadow: inset 0 -3px 6px rgba(0,0,0,.08);
}
.cp-rank--on { color: var(--pink); }
.cp-rank--on .cp-rank-medal {
  background: radial-gradient(circle at 35% 30%, var(--pink-2), var(--pink)); border-color: var(--pink); color: #fff;
  box-shadow: 0 0 0 6px rgba(230,0,110,.12), 0 10px 20px -6px rgba(230,0,110,.55);
}
.cp-rank-medal { position: relative; }
.cp-rank-check { position: absolute; right: -4px; bottom: -4px; width: 26px; height: 26px; border-radius: 50%; background: #1b8a4b; color: #fff; font-size: 12px; display: flex; align-items: center; justify-content: center; border: 2px solid #fff; }
.cp-pill--top { margin: -4px 0 16px; }
.cp-rank--win .cp-rank-medal { background: radial-gradient(circle at 35% 30%, #3ccf7a, #1b8a4b); border-color: #1b8a4b; box-shadow: 0 0 0 6px rgba(27,138,75,.14), 0 10px 20px -6px rgba(27,138,75,.5); }
.cp-rank--win { color: #1b8a4b; }
.cp-qualified { display: flex; align-items: center; justify-content: center; gap: 8px; margin: 0 0 16px; padding: 10px 12px; border-radius: 10px; background: #e3f5e9; color: #1b8a4b; font-weight: 800; font-size: 16px; text-align: center; }
.cp-rank strong { font-size: 20px; font-weight: 800; }
.cp-rank-arrow { color: #a3a8ae; font-size: 28px; }

.cp-divider { height: 1px; background: #e8e8e8; margin: 4px 0 16px; }
.cp-promo { text-align: center; margin: 0 0 20px; color: var(--ink); font-size: 18px; }
.cp-promo-row { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; margin: 0 0 18px; font-size: 17px; color: var(--ink); }
.cp-promo-row b { color: var(--pink); font-weight: 800; }
.cp-promo-row b.cp-ok { color: #1b8a4b; }
.cp-pending { color: var(--pink); font-weight: 800; }
.cp-ok { color: #1b8a4b; font-weight: 800; }

/* ---------- Buttons ---------- */
.cp-btn {
  margin-top: auto; display: block; text-align: center; border-radius: 10px; padding: 12px 16px;
  font-weight: 800; font-size: 19px; text-decoration: none; transition: transform .15s, box-shadow .15s, background .15s;
}
.cp-btn--solid { background: linear-gradient(180deg, var(--pink-2), var(--pink)); color: #fff; box-shadow: 0 10px 20px -8px rgba(230,0,110,.6); }
.cp-btn--solid:hover { transform: translateY(-1px); box-shadow: 0 14px 24px -8px rgba(230,0,110,.7); color: #fff; }
.cp-btn--outline { border: 2px solid var(--pink); color: var(--pink); background: #fff; }
.cp-btn--outline:hover { background: #fff0f6; color: var(--pink); }

/* ---------- Bars ---------- */
.cp-bars { display: flex; flex-direction: column; gap: 26px; margin: 4px 0 30px; }
.cp-bar-label { display: flex; justify-content: space-between; align-items: baseline; font-size: 18px; color: var(--ink); margin-bottom: 10px; font-weight: 600; }
.cp-bar-label span:last-child { font-weight: 400; }
.cp-bar-label b { color: var(--pink); font-weight: 800; }
.cp-points-title { font-size: 21px; font-weight: 800; color: var(--ink); margin: 0 0 2px; }
.cp-points-goal { font-size: 17px; color: var(--ink); margin: 0 0 10px; }
.cp-points-info { margin-top: 10px; font-size: 16px; line-height: 1.5; color: #75757f; }
.cp-points-info p { margin: 0; }
.cp-bar { position: relative; height: 18px; background: #e9e9ec; border-radius: 999px; overflow: hidden; }
.cp-bar--lg { height: 28px; margin-top: 16px; }
.cp-bar-fill {
  position: relative; height: 100%; min-width: 0; border-radius: 999px;
  background: linear-gradient(90deg, var(--pink), var(--pink-2));
  display: flex; align-items: center; justify-content: flex-end;
  color: #fff; font-weight: 800; font-size: 15px; transition: width .9s cubic-bezier(.2,.8,.2,1);
  box-shadow: 0 2px 8px rgba(230,0,110,.35);
}
.cp-bar-fill[style*="width: 0%"] { box-shadow: none; }
.cp-bar-fill span { padding-right: 12px; position: relative; z-index: 1; }
.cp-bar-fill::after {
  content: ""; position: absolute; inset: 0 0 50% 0; border-radius: 999px 999px 0 0;
  background: linear-gradient(180deg, rgba(255,255,255,.35), rgba(255,255,255,0));
}

/* ---------- Team ---------- */
.cp-cycles { list-style: none; padding: 0; margin: 0 0 12px; display: flex; flex-direction: column; gap: 8px; }
.cp-cycles li { display: flex; justify-content: space-between; background: #f5f5f7; border-radius: 999px; padding: 6px 16px; font-size: 17px; }
.cp-cycles-empty { justify-content: center !important; color: var(--muted); }
.cp-team-summary { border-top: 1px solid #e3e3e3; padding-top: 12px; display: flex; flex-direction: column; gap: 6px; }
.cp-team-summary--flat { border-top: 0; padding-top: 0; }
.cp-team-detail .cp-team-summary { margin-bottom: 6px; }
.cp-toggle { margin-left: auto; width: 36px; height: 36px; border-radius: 50%; border: 1px solid #f3c1d6; background: #fff; color: var(--pink); display: flex; align-items: center; justify-content: center; cursor: pointer; flex-shrink: 0; transition: background .2s; }
.cp-toggle:hover { background: #fdeef4; }
.cp-toggle i { transition: transform .25s ease; }
.cp-toggle.is-open i { transform: rotate(180deg); }
.cp-team-summary div { display: flex; justify-content: space-between; font-size: 20px; font-weight: 800; }
.cp-meta strong { color: var(--pink); }
.cp-team-foot { margin: 10px 0 20px; }
.cp-dark { color: var(--ink) !important; }
.cp-pink { color: var(--pink); }

/* ---------- Locked ---------- */
.cp-locked { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; color: var(--muted); }
.cp-locked i { font-size: 64px; color: #7a7d82; margin-bottom: 22px; }
.cp-locked h3 { font-size: 27px; font-weight: 800; color: var(--ink); margin: 0 0 10px; }
.cp-locked p { font-size: 21px; line-height: 1.35; margin: 0; }


.cp-empty { text-align: center; color: var(--muted); margin: 32px 0; }

@keyframes cp-rise { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: none; } }

@media (min-width: 1500px) {
  .cp-hero-title { font-size: 72px; }
  .cp-hero-desc { font-size: 36px; }
  .cp-hero-period { font-size: 24px; }
  .cp-card { padding: 32px 30px 28px; }
}
@media (max-width: 1100px) {
  .cp-grid { grid-template-columns: 1fr 1fr; }
}
@media (max-width: 720px) {
  .cp-view { overflow-x: hidden; }
  .cp-grid { grid-template-columns: minmax(0, 1fr); gap: 18px; }
  .cp-card, .cp-hero { min-width: 0; }
  .cp-hero { padding: 22px 20px; min-height: 170px; border-radius: 18px; background-image: var(--hero-bg-m); background-position: 70% center; }
  .cp-hero::before { background: linear-gradient(180deg, rgba(8,12,20,.85), rgba(8,12,20,.35)); }
  .cp-hero-title { font-size: clamp(22px, 7vw, 27px); white-space: nowrap; }
  .cp-hero-head { display: flex; align-items: center; gap: 10px; }
  .cp-hero-head .cp-hero-icon { margin-bottom: 0; font-size: 25px; }
  .cp-hero-desc { font-size: 17px; margin-top: 4px; }
  .cp-hero-line { width: 66px; height: 3px; margin: 14px 0 10px; }
  .cp-hero-period { font-size: 14px; line-height: 1.35; }
  .cp-section-title { font-size: 27px; }
  .cp-card { min-height: 0; padding: 22px clamp(16px, 5vw, 24px) 20px; }
  .cp-card-head h3 { font-size: clamp(17px, 5.3vw, 21px); }
  .cp-card-head > i { font-size: clamp(17px, 5.2vw, 21px); }
  .cp-bar-label { flex-wrap: wrap; gap: 2px 10px; }
  .cp-team-foot { flex-wrap: nowrap; gap: 8px; font-size: clamp(12.5px, 3.9vw, 16px); white-space: nowrap; }
  .cp-team-summary div { font-size: clamp(16px, 4.8vw, 19px); }
  .cp-card--team .cp-card-head { gap: 8px; }
  .cp-card--team .cp-card-head h3 { min-width: 0; white-space: nowrap; }
  .cp-toggle { width: 26px; height: 26px; font-size: 11px; }
  .cp-grid--swap .cp-card--team { order: -1; }
  .cp-grid--swap .cp-card--silver { order: 1; }
}
</style>
