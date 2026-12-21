import axios from "axios";

// Configuración para diferentes entornos
const getBaseURL = () => {
  const isDevelopment = process.env.NODE_ENV === "development";
  if (isDevelopment) {
    return "/api";
  }
  if (process.env.VUE_APP_SERVER) {
    return process.env.VUE_APP_SERVER + "/api";
  }
  return "https://api.serve-sifrah.xyz/api";
};

axios.defaults.baseURL = getBaseURL();

class API {
  constructor({
    Profile,
    Password,
    Security,
    Afiliation,
    Activation,
    Promo,
    Activations,
    Collect,
    Transfer,
    Collects,
    Closeds,
    Transfers,
    Offices,
    ActivationBanners,
    AffiliationBanners,
    PaymentMethods,
    Flyers,
    SharedStore,
    Materials,
    Audios,
    Live,
    Books,
    Agenda,
    Birthdays,
    RankProgress,
    University,
    Legal,
    Popups,
  }) {
    this.Profile = new Profile();
    this.Password = new Password();
    this.Security = new Security();
    this.Sessions = new Sessions();
    this.Afiliation = new Afiliation();
    this.Activation = new Activation();
    this.Promo = new Promo();
    this.Activations = new Activations();
    this.Collect = new Collect();
    this.Transfer = new Transfer();
    this.Collects = new Collects();
    this.Closeds = new Closeds();
    this.Transfers = new Transfers();
    this.Offices = new Offices();
    this.ActivationBanners = new ActivationBanners();
    this.AffiliationBanners = new AffiliationBanners();
    this.PaymentMethods = new PaymentMethods();
    this.Flyers = new Flyers();
    this.SharedStore = new SharedStore();
    this.Materials = new Materials();
    this.Audios = new Audios();
    this.Live = new Live();
    this.Books = new Books();
    this.Agenda = new Agenda();
    this.Birthdays = new Birthdays();
    this.RankProgress = new RankProgress();
    this.CampaignParacas = new CampaignParacas();
    this.SavingsBonus = new SavingsBonus();
    this.University = new University();
    this.Legal = new Legal();
    this.Popups = new Popups();
  }

  register(data) {
    return axios.post("/auth/register", data);
  }
  registerNotificationToken(data) {
    // Con sesión, el servidor identifica al usuario por ella (el dni del body se ignora).
    const session = localStorage.getItem("session");
    const config = session ? { headers: { Authorization: `Bearer ${session}` } } : undefined;
    return axios.post("/notifications/register", data, config);
  }
  login(data) {
    return axios.post("/auth/login", data);
  }
  socialLinks() {
    return axios.get("/app/social-links");
  }
  loginWithGoogle(id_token) {
    return axios.post("/auth/login-google", { id_token });
  }
  logout(session) {
    return axios.post("/auxi/logout", { session });
  }
  verify(session) {
    return axios.get(`/auxi/verify?session=${session}`);
  }
  check(check) {
    return axios.post("/auxi/check", { check });
  }
  dashboard(session) {
    return axios.get(`/app/dashboard?session=${session}`);
  }
  status(session) {
    return axios.get(`/app/status?session=${session}`);
  }
  directs(session) {
    return axios.get(`/app/directs?session=${session}`);
  }
  tree(session, id) {
    return axios.get(`/app/tree?session=${session}&&id=${id}`);
  }
  transactions(session) {
    return axios.get(`/app/transactions?session=${session}`);
  }
  bonuses(session) {
    return axios.get(`/app/bonuses?session=${session}`);
  }
  tools(session) {
    return axios.get(`/app/tools?session=${session}`);
  }
  branch(session, data) {
    return axios.post(`/app/branch?session=${session}`, data);
  }
  photo(session, data) {
    return axios.post(`/app/photo?session=${session}`, data);
  }
  coverage(session, data) {
    return axios.post(`/app/coverage?session=${session}`, data);
  }
  tree(session, id, depth) {
    let url = `/app/tree?session=${session}`
    if (id !== undefined && id !== null) url += `&&id=${id}`
    if (depth !== undefined && depth !== null) url += `&&depth=${depth}`
    return axios.get(url)
  }
  treeComplete(session, id) {
    let url = `/app/tree-complete?session=${session}`
    if (id !== undefined && id !== null) url += `&&id=${id}`
    return axios.get(url)
  }


  // Mercado Pago
  //   mercadopagoPreference(data) {
  //     return axios.post("http://localhost:4000/api/app/mercadopago", data);
  //   }

  // Email System
  sendPasswordReset(data) {
    return axios.post("/email/password-reset", data);
  }

  validateEmail(data) {
    return axios.post("/auth/validate-email", data);
  }

  forgotPassword(data) {
    return axios.post("/auth/forgot-password", data);
  }

  resetPassword(data) {
    return axios.post("/auth/reset-password", data);
  }

  reactivateRequest(data) {
    return axios.post("/auth/reactivate-request", data);
  }

  sendContactEmail(data) {
    return axios.post("/email/contact", data);
  }

  sendWelcomeEmail(data) {
    return axios.post("/email/welcome", data);
  }

  sendActivationEmail(data) {
    return axios.post("/email/activation", data);
  }

  sendCommissionEmail(data) {
    return axios.post("/email/commission", data);
  }

  testEmailService() {
    return axios.get("/email/test");
  }

  getDeliveryInfo(params = {}) {
    const queryString = Object.keys(params).length > 0
      ? '?' + new URLSearchParams(params).toString()
      : '';
    return axios.get(`/app/delivery${queryString}`);
  }

  getBoleta({ session, admin_session, id, type }) {
    const params = new URLSearchParams({ id, type: type || 'activation' })
    if (admin_session) params.append('admin_session', admin_session)
    else if (session) params.append('session', session)
    return axios.get(`/app/boleta?${params.toString()}`)
  }

  // Obtener departamentos desde la base de datos
  getDepartments() {
    return axios.get('/app/delivery?type=departments');
  }

  // Obtener provincias por departamento
  getProvinces(department) {
    return axios.get(`/app/delivery?type=provinces&department=${department}`);
  }

  // Obtener distritos por departamento y provincia
  getDistricts(department, province) {
    return axios.get(`/app/delivery?type=districts&department=${department}&province=${province}`);
  }
}

class Profile {
  GET(session) {
    return axios.get(`/app/profile?session=${session}&_=${Date.now()}`, {
      headers: { "Cache-Control": "no-cache", Pragma: "no-cache" },
    });
  }
  UPDATE(session, data) {
    return axios.post(
      `/app/profile?session=${session}&_=${Date.now()}`,
      JSON.parse(JSON.stringify(data || {})),
      { headers: { "Content-Type": "application/json", "Cache-Control": "no-cache" } }
    );
  }
}
class Password {
  GET(session) {
    return axios.get(`/app/password?session=${session}`);
  }
  UPDATE(session, data) {
    return axios.post(`/app/password?session=${session}`, data);
  }
}
class Security {
  GET(session) {
    return axios.get(`/app/security?session=${session}`);
  }
  POST(session, data) {
    return axios.post(`/app/security?session=${session}`, data);
  }
}
class Sessions {
  GET(session) {
    return axios.get(`/app/sessions?session=${session}`);
  }
  DELETE(session, session_id_to_delete) {
    return axios.post(`/app/sessions?session=${session}`, { action: 'delete', session_id_to_delete });
  }
}

class Afiliation {
  GET(session) {
    return axios.get(`/app/affiliation?session=${session}`);
  }
  POST(session, data) {
    return axios.post(`/app/affiliation?session=${session}`, data);
  }
}

class Activation {
  GET(session) {
    return axios.get(`/app/activation?session=${session}`);
  }
  POST(session, data) {
    return axios.post(`/app/activation?session=${session}`, data);
  }
}
class Promo {
  POST(session, data) {
    return axios.post(`/app/promo?session=${session}`, data);
  }
}
class Activations {
  GET(session) {
    return axios.get(`/app/activations?session=${session}`);
  }
  // Mis compras: único cambio de sede de recojo de un pedido
  changeOffice(session, { id, type, officeId }) {
    return axios.post(`/app/activations?session=${session}`, {
      action: "change_office",
      id,
      type,
      office_id: officeId,
    });
  }
}

class Collect {
  GET(session) {
    return axios.get(`/app/collect?session=${session}`);
  }
  POST(session, data) {
    return axios.post(`/app/collect?session=${session}`, data);
  }
}
class Collects {
  GET(session) {
    return axios.get(`/app/collects?session=${session}`);
  }
}

class Closeds {
  GET(session, periodKey) {
    let url = `/app/closeds?session=${session}`;
    if (periodKey) url += `&period_key=${encodeURIComponent(periodKey)}`;
    return axios.get(url);
  }
}

class Transfer {
  GET(session) {
    return axios.get(`/app/transfer?session=${session}`);
  }
  POST(session, data) {
    return axios.post(`/app/transfer?session=${session}`, data);
  }
}
class Transfers {
  GET(session) {
    return axios.get(`/app/transfers?session=${session}`);
  }
}

class Offices {
  GET() {
    return axios.get(`/app/offices`); // Cambiar a endpoint de usuarios
  }
}

class ActivationBanners {
  GET(session) {
    return axios.get(`/app/activation-banners?session=${session}`);
  }
}

class AffiliationBanners {
  GET(session) {
    return axios.get(`/app/affiliation-banners?session=${session}`);
  }
}

class PaymentMethods {
  GET(session) {
    return axios.get(`/app/payment-methods?session=${session}`);
  }
}

class Flyers {
  GET(session) {
    return axios.get(`/app/flyers?session=${session}`);
  }
}

class SharedStore {
  GET(userId) {
    return axios.get(`/public/shared-store/${userId}`);
  }
  paymentMethods() {
    return axios.get("/public/store-checkout");
  }
  checkout(payload) {
    return axios.post("/public/store-checkout", payload);
  }
}

class Materials {
  GET() {
    return axios.get('/app/materials');
  }
}

class Audios {
  GET() {
    return axios.get('/app/audios');
  }
}

class Live {
  // Estado de audio en vivo: { live, upcoming, azuracast, server_time }
  GET() {
    return axios.get('/app/live');
  }
}

class Books {
  GET() {
    return axios.get('/app/books');
  }
  GET_CONFIG() {
    return axios.get('/app/config');
  }
}

class Agenda {
  GET() {
    return axios.get('/app/agenda');
  }
}

class Birthdays {
  GET(session, memberId) {
    let url = `/app/birthdays?session=${session}`;
    if (memberId) url += `&memberId=${memberId}`;
    return axios.get(url);
  }
}

class SavingsBonus {
  GET(session) {
    return axios.get(`/app/savings-bonus?session=${session}`);
  }
  POST(session, data) {
    return axios.post(`/app/savings-bonus?session=${session}`, data);
  }
  redemptions(session) {
    return axios.get(`/app/savings-redemptions?session=${session}`);
  }
}

class RankProgress {
  GET(session) {
    return axios.get(`/app/rank-progress?session=${session}`);
  }
}

class CampaignParacas {
  GET(session) {
    return axios.get(`/app/campaign-paracas?session=${session}`);
  }
}

class University {
  GET() {
    return axios.get('/app/university');
  }
}

class Legal {
  GET(doc) {
    return axios.get(`/app/legal?doc=${encodeURIComponent(doc)}`);
  }
}

class Popups {
  GET(session) {
    return axios.get(`/app/popups?session=${session}`);
  }
  POST(session, payload) {
    return axios.post(`/app/popups?session=${session}`, payload);
  }
}

export default new API({
  Profile,
  Password,
  Security,
  Afiliation,
  Activation,
  Promo,
  Activations,
  Collect,
  Closeds,
  Transfer,
  Collects,
  Transfers,
  Offices,
  ActivationBanners,
  AffiliationBanners,
  PaymentMethods,
  Flyers,
  SharedStore,
  Materials,
  Audios,
  Live,
  Books,
  Agenda,
  Birthdays,
  RankProgress,
  CampaignParacas,
  SavingsBonus,
  University,
  Legal,
  Popups,
});
