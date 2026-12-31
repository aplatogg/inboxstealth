const $ = (id) => document.getElementById(id);
const on = (id, ev, fn) => { const el = $(id); if (el) el.addEventListener(ev, fn); };
const store = {
  get address(){ return localStorage.getItem("menyurat.address") || "" },
  set address(v){ v ? localStorage.setItem("menyurat.address", v) : localStorage.removeItem("menyurat.address") },
  get expires(){ return Number(localStorage.getItem("menyurat.expires") || 0) },
  set expires(v){ v ? localStorage.setItem("menyurat.expires", String(v)) : localStorage.removeItem("menyurat.expires") },
  get pinned(){ return localStorage.getItem("menyurat.pinned") === "1" },
  set pinned(v){ v ? localStorage.setItem("menyurat.pinned", "1") : localStorage.removeItem("menyurat.pinned") },
  get read(){ try { return new Set(JSON.parse(localStorage.getItem("menyurat.read") || "[]")) } catch { return new Set() } },
  set read(s){ localStorage.setItem("menyurat.read", JSON.stringify([...s].slice(-2000))) },
  get domain(){ return localStorage.getItem("menyurat.domain") || "" },
  set domain(v){ v ? localStorage.setItem("menyurat.domain", v) : localStorage.removeItem("menyurat.domain") },
  get lang(){ return localStorage.getItem("menyurat.lang") === "en" ? "en" : "id" },
  set lang(v){ localStorage.setItem("menyurat.lang", v === "en" ? "en" : "id") },
  get favDomains(){ try { const a = JSON.parse(localStorage.getItem("menyurat.favDomains") || "[]"); return Array.isArray(a) ? a.map((x) => String(x || "").toLowerCase()).filter(Boolean) : []; } catch { return []; } },
  set favDomains(list){ localStorage.setItem("menyurat.favDomains", JSON.stringify(Array.isArray(list) ? list : [])); }
};

const I18N = {
  id: {
    "brand.sub": "inbox sementara",
    "auth.jump": "Masuk ↓",
    "auth.hero_title": "Inbox sementara, di domain sendiri",
    "auth.hero_sub": "Buat alamat, terima email verifikasi, lalu biarkan hilang. Tidak ada kotak masuk yang menumpuk dan tidak perlu layanan pihak ketiga.",
    "auth.perk1_t": "Domain milik sendiri",
    "auth.perk1_d": "Pilih domain kustom, tentukan nama atau acak otomatis dalam hitungan detik.",
    "auth.perk2_t": "Realtime & OTP otomatis",
    "auth.perk2_d": "Email masuk tampil seketika dengan deteksi kode OTP dan tautan verifikasi.",
    "auth.perk3_t": "Account Matrix & 2FA TOTP",
    "auth.perk3_d": "Simpan kredensial terenkripsi AES-256-GCM lengkap dengan identitas & generator 2FA.",
    "auth.perk4_t": "Hilang otomatis",
    "auth.perk4_d": "Alamat dan isinya dibersihkan otomatis sesuai masa aktif (7–365 hari) di Cloudflare kamu.",
    "auth.apps_label": "Unduh aplikasi:",
    "footer.privacy": "Kebijakan Privasi",
    "footer.terms": "Ketentuan Layanan",
    "footer.contact": "Kontak",
    "auth.login": "Masuk",
    "auth.register": "Daftar",
    "auth.login_sub": "Pakai akun yang sudah disetujui owner.",
    "auth.password": "Kata sandi",
    "auth.passkey": "Masuk dengan Passkey",
    "auth.forgot_link": "Lupa kata sandi?",
    "auth.reg_sub": "Pendaftaran masuk antrean. Kamu bisa login setelah owner menyetujui.",
    "auth.name": "Nama",
    "auth.optional": "opsional",
    "auth.min8": "Minimal 8 karakter.",
    "auth.reg_submit": "Kirim pendaftaran",
    "auth.otp_title": "Kode verifikasi",
    "auth.otp_sub": "Masukkan kode 6 digit dari aplikasi authenticator, atau salah satu kode cadangan.",
    "auth.code": "Kode",
    "auth.verify": "Verifikasi",
    "auth.cancel": "Batal",
    "auth.forgot_title": "Lupa kata sandi",
    "auth.forgot_sub": "Masukkan email akunmu. Owner akan mengirim tautan reset.",
    "auth.forgot_submit": "Minta tautan reset",
    "auth.back_login": "Kembali ke masuk",
    "auth.reset_title": "Atur kata sandi baru",
    "auth.reset_sub": "Tautan ini berlaku 30 menit dan hanya bisa dipakai sekali.",
    "auth.new_password": "Kata sandi baru",
    "auth.save_password": "Simpan kata sandi",
    "nav.mail": "Surat",
    "nav.addresses": "Alamat",
    "nav.domains": "Domain",
    "nav.overview": "Ringkasan",
    "nav.log": "Log",
    "nav.users": "Pengguna",
    "nav.privacy": "Privasi",
    "nav.terms": "Ketentuan",
    "top.search": "Cari pengirim atau subjek",
    "top.compose_short": "Tulis",
    "top.compose_extra": " Email",
    "top.refresh": "Muat ulang",
    "top.export": "Ekspor",
    "top.copy_addr": "Salin alamat",
    "top.new_addr": "Alamat baru",
    "menu.dark": "Mode gelap",
    "menu.lang": "Bahasa",
    "menu.settings": "Pengaturan akun",
    "menu.logout": "Keluar",
    "addr.switch": "Ganti",
    "addr.persona": "Identitas",
    "addr.copy": "Salin",
    "addr.extend": "Perpanjang masa aktif",
    "addr.note": "Edit label / catatan",
    "addr.open_matrix": "Buka di Account Matrix",
    "addr.qr": "Tampilkan kode QR",
    "addr.export": "Ekspor pesan",
    "setup.title": "Buat alamat baru",
    "setup.name": "Nama alamat",
    "setup.name_ph": "tulis nama atau kosongkan untuk acak",
    "setup.create": "Buat alamat",
    "setup.prem_hint": "Domain bertanda premium khusus untuk pengguna VIP ke atas.",
    "setup.name_hint": "Biarkan kosong kalau mau dibuatkan nama acak otomatis.",
    "setup.region": "Region identitas & alamat",
    "tab.all": "Semua",
    "tab.primary": "Utama",
    "tab.promo": "Promosi",
    "tab.unread": "Belum dibaca",
    "acct.lang_title": "Bahasa tampilan",
    "acct.lang_hint": "Perubahan bahasa langsung berlaku tanpa memuat ulang halaman.",
    "acct.keys_title": "Kunci API",
    "copied_check": "Tersalin ✓",
    "copied_addr": "Alamat disalin",
    "copied_otp": "Kode OTP disalin: ",
    "msg_count": "{n} pesan",
    "unread_count": "{n} belum dibaca",
    "permanent_saved": "disimpan permanen",
    "expires_in": "kedaluwarsa dalam {t}",
    "addr_expired": "alamat kedaluwarsa",
    "title_addresses": "Alamat",
    "title_account": "Pengaturan akun",
    "title_log": "Log aktivitas",
    "title_overview": "Ringkasan",
    "title_domains": "Domain",
    "title_users": "Pengguna",
    "mx.spawn_title": "Spawn Identitas",
    "mx.spawn_meta": "Auto-detect dari email masuk · sandi acak 18-karakter",
    "mx.service_ph": "Nama layanan (opsional)",
    "mx.spawn_btn": "Spawn Akun",
    "mx.adv_summary": "Opsi kustom (tag, email, sandi, 2FA, catatan)",
    "mx.search_ph": "Cari layanan, tag, email, atau catatan…",
    "mx.col_service": "Layanan",
    "mx.col_identity": "Identitas & Kredensial",
    "mx.filter_all": "Semua",
    "mx.filter_otp": "Ada OTP",
    "mx.no_otp": "Belum ada OTP",
    "mx.pw_btn": "Sandi",
    "mx.add_pw_btn": "+ Sandi",
    "mx.pw_copied": "Password 18-char dibuat & disalin ke clipboard",
    "mx.empty_filter": "Tidak ada akun yang cocok dengan filter.",
    "mx.empty_list": "Belum ada akun di Account Matrix. Pilih preset atau klik Spawn Akun di atas.",
    "mx.bulk_del": "Hapus"
  },
  en: {
    "brand.sub": "disposable inbox",
    "auth.jump": "Sign in ↓",
    "auth.hero_title": "Disposable inbox, on your own domain",
    "auth.hero_sub": "Create an address, receive verification emails, then let it vanish. No clutter and no third-party mail service required.",
    "auth.perk1_t": "Your own domains",
    "auth.perk1_d": "Pick any custom domain and create a named or random address in seconds.",
    "auth.perk2_t": "Realtime & auto-OTP",
    "auth.perk2_d": "Incoming mail streams live with automatic OTP code and verification link extraction.",
    "auth.perk3_t": "Account Matrix & 2FA TOTP",
    "auth.perk3_d": "Store AES-256-GCM encrypted credentials alongside generated identities and live 2FA codes.",
    "auth.perk4_t": "Auto-expires cleanly",
    "auth.perk4_d": "Expired addresses and messages wipe automatically (7–365 days) inside your Cloudflare account.",
    "auth.apps_label": "Download app:",
    "footer.privacy": "Privacy Policy",
    "footer.terms": "Terms of Service",
    "footer.contact": "Contact",
    "auth.login": "Sign in",
    "auth.register": "Register",
    "auth.login_sub": "Use an owner-approved account.",
    "auth.password": "Password",
    "auth.passkey": "Sign in with Passkey",
    "auth.forgot_link": "Forgot password?",
    "auth.reg_sub": "Registrations enter an approval queue before you can sign in.",
    "auth.name": "Name",
    "auth.optional": "optional",
    "auth.min8": "Minimum 8 characters.",
    "auth.reg_submit": "Submit registration",
    "auth.otp_title": "Verification code",
    "auth.otp_sub": "Enter the 6-digit code from your authenticator app or a recovery code.",
    "auth.code": "Code",
    "auth.verify": "Verify",
    "auth.cancel": "Cancel",
    "auth.forgot_title": "Forgot password",
    "auth.forgot_sub": "Enter your account email. The owner can send you a reset link.",
    "auth.forgot_submit": "Request reset link",
    "auth.back_login": "Back to sign in",
    "auth.reset_title": "Set a new password",
    "auth.reset_sub": "This link expires in 30 minutes and can only be used once.",
    "auth.new_password": "New password",
    "auth.save_password": "Save password",
    "nav.mail": "Mail",
    "nav.addresses": "Addresses",
    "nav.domains": "Domains",
    "nav.overview": "Overview",
    "nav.log": "Logs",
    "nav.users": "Users",
    "nav.privacy": "Privacy",
    "nav.terms": "Terms",
    "top.search": "Search sender or subject",
    "top.compose_short": "Compose",
    "top.compose_extra": " Email",
    "top.refresh": "Refresh",
    "top.export": "Export",
    "top.copy_addr": "Copy address",
    "top.new_addr": "New address",
    "menu.dark": "Dark mode",
    "menu.lang": "Language",
    "menu.settings": "Account settings",
    "menu.logout": "Sign out",
    "addr.switch": "Switch",
    "addr.persona": "Identity",
    "addr.copy": "Copy",
    "addr.extend": "Extend expiration",
    "addr.note": "Edit label / note",
    "addr.open_matrix": "Open in Account Matrix",
    "addr.qr": "Show QR code",
    "addr.export": "Export messages",
    "setup.title": "Create new address",
    "setup.name": "Address name",
    "setup.name_ph": "enter a name or leave blank for random",
    "setup.create": "Create address",
    "setup.prem_hint": "Premium domains are reserved for VIP accounts and above.",
    "setup.name_hint": "Leave blank to generate a random local name.",
    "setup.region": "Identity & address region",
    "tab.all": "All",
    "tab.primary": "Primary",
    "tab.promo": "Promotions",
    "tab.unread": "Unread",
    "acct.lang_title": "Display language",
    "acct.lang_hint": "Language changes apply immediately without reloading.",
    "acct.keys_title": "API Keys",
    "copied_check": "Copied ✓",
    "copied_addr": "Address copied",
    "copied_otp": "OTP copied: ",
    "msg_count": "{n} messages",
    "unread_count": "{n} unread",
    "permanent_saved": "saved permanently",
    "expires_in": "expires in {t}",
    "addr_expired": "address expired",
    "title_addresses": "Addresses",
    "title_account": "Account settings",
    "title_log": "Activity log",
    "title_overview": "Overview",
    "title_domains": "Domains",
    "title_users": "Users",
    "mx.spawn_title": "Spawn Identity",
    "mx.spawn_meta": "Auto-detects from incoming mail · 18-char random password",
    "mx.service_ph": "Service name (optional)",
    "mx.spawn_btn": "Spawn Account",
    "mx.adv_summary": "Custom options (tag, email, password, 2FA, notes)",
    "mx.search_ph": "Search service, tag, email, or notes…",
    "mx.col_service": "Service",
    "mx.col_identity": "Identity & Credentials",
    "mx.filter_all": "All",
    "mx.filter_otp": "Has OTP",
    "mx.no_otp": "No OTP yet",
    "mx.pw_btn": "Password",
    "mx.add_pw_btn": "+ Password",
    "mx.pw_copied": "18-char password generated & copied to clipboard",
    "mx.empty_filter": "No accounts match the current filter.",
    "mx.empty_list": "No accounts in Account Matrix yet. Pick a preset or click Spawn Account above.",
    "mx.bulk_del": "Delete"
  }
};

function getLang(){
  return store.lang;
}

function t(key, vars){
  const lang = getLang();
  let str = (I18N[lang] && I18N[lang][key]) || (I18N.id && I18N.id[key]) || key;
  if (vars) {
    for (const [k, v] of Object.entries(vars)) str = str.replaceAll("{" + k + "}", String(v));
  }
  return str;
}

function applyI18n(root = document){
  const lang = getLang();
  document.documentElement.lang = lang;
  root.querySelectorAll("[data-i18n]").forEach((el) => {
    el.textContent = t(el.getAttribute("data-i18n"));
  });
  root.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
    el.setAttribute("placeholder", t(el.getAttribute("data-i18n-placeholder")));
  });
  if ($("authLangBtn")) $("authLangBtn").textContent = lang === "en" ? "EN · ID" : "ID · EN";
  if ($("acctLangBadge")) $("acctLangBadge").textContent = lang.toUpperCase();
  if ($("langSelect")) $("langSelect").value = lang;
}

function setLang(next){
  const lang = next === "en" ? "en" : "id";
  store.lang = lang;
  applyI18n(document);
  if (state.me) {
    renderTitle();
    renderList();
    renderAllList();
    renderDomainControls();
    renderMatrix();
  }
}

function flashCopied(el){
  if (!el) return;
  if (el._copyTimer) clearTimeout(el._copyTimer);
  else {
    el._origHtml = el.innerHTML;
    const sp = el.querySelector("span:not(.live-dot)");
    el._origSpanText = sp ? sp.textContent : undefined;
  }
  const labelSpan = el.querySelector("span:not(.live-dot)");
  el.classList.add("is-copied");
  if (labelSpan) labelSpan.textContent = t("copied_check");
  else el.textContent = t("copied_check");
  el._copyTimer = setTimeout(() => {
    el.classList.remove("is-copied");
    if (labelSpan && el._origSpanText !== undefined) {
      labelSpan.textContent = el._origSpanText;
    } else if (el._origHtml !== undefined) {
      el.innerHTML = el._origHtml;
    }
    el._copyTimer = null;
  }, 1500);
}

const state = {
  me: null, domains: [], messages: [], selected: null,
  filter: "all", query: "", address: store.address, expires: store.expires, pinned: store.pinned, persona: null, fixedPassword: null, personaPwVisible: false,
  read: store.read, view: "inbox", pending: 0, userFilter: "all", users: [], resetRequests: [], lastReset: null, keys: [], audit: [], addressList: [], adminDomains: [], pendingTicket: null,
  stats: null, announcements: [], addrQuery: "", addrPinOnly: false, addrPage: 1, sel: new Set(),
  matrixList: [], mxQuery: "", mxStatus: "all", mxPage: 1, mxPages: 1, mxTotal: 0, mxTotalAll: 0, mxCounts: null, mxSel: new Set(),
  allMessages: [], allTotal: 0, allSelected: null, allSelectedAddr: "", allFilter: "all", allAddrFilter: "", allQuery: "", allSeen: null, allSeenReady: false
};

const msgReadKey = (addr, id) => (addr ? String(addr).toLowerCase() + "\0" + id : id);
const isMsgRead = (addr, id) => state.read.has(msgReadKey(addr, id)) || state.read.has(id);
const markMsgRead = (addr, id) => { state.read.add(msgReadKey(addr, id)); };
const unmarkMsgRead = (addr, id) => { state.read.delete(msgReadKey(addr, id)); state.read.delete(id); };

function api(path, opts){
  return fetch(path, Object.assign({ credentials: "same-origin" }, opts)).then(async (r) => {
    const j = await r.json().catch(() => ({}));
    if (!r.ok) {
      const e = new Error(j.error || ("HTTP " + r.status));
      e.code = j.error;
      e.note = j.note || "";
      e.min = j.min || 0;
      e.retry_after = j.retry_after || 0;
      e.status = r.status;
      if (r.status === 401 && state.me && !/^\/api\/auth\/(login|password|2fa|passkeys)/.test(path)) {
        resetClientSession({ expired: true });
      }
      throw e;
    }
    return j;
  });
}

function uiPrompt(message, opts = {}){
  return new Promise((resolve) => {
    let dlg = $("uiPromptDlg");
    if (!dlg) {
      dlg = document.createElement("dialog");
      dlg.className = "dlg";
      dlg.id = "uiPromptDlg";
      dlg.innerHTML = `<form id="uiPromptForm"><h2 id="uiPromptTitle"></h2><p class="sub" id="uiPromptText"></p><div class="field"><input id="uiPromptInput" type="text" autocomplete="off"></div><div class="row-actions"><button type="button" class="btn" id="uiPromptCancel">Batal</button><button type="submit" class="btn btn-primary" id="uiPromptOk">OK</button></div></form>`;
      document.body.appendChild(dlg);
    }
    const titleEl = $("uiPromptTitle"), textEl = $("uiPromptText"), inp = $("uiPromptInput"), okBtn = $("uiPromptOk"), cancelBtn = $("uiPromptCancel"), form = $("uiPromptForm");
    if (titleEl) titleEl.textContent = opts.title || "Konfirmasi";
    if (textEl) textEl.textContent = message || "";
    if (okBtn) okBtn.textContent = opts.okText || "OK";
    if (inp) {
      inp.type = opts.type || "text";
      inp.placeholder = opts.placeholder || "";
      inp.value = opts.defaultValue || "";
    }
    let settled = false;
    const finish = (val) => {
      if (settled) return;
      settled = true;
      form.removeEventListener("submit", onSubmit);
      cancelBtn.removeEventListener("click", onCancel);
      dlg.removeEventListener("close", onClose);
      dlg.removeEventListener("cancel", onCancel);
      if (inp) inp.value = "";
      if (dlg.open) { try { dlg.close(); } catch {} }
      resolve(val);
    };
    const onSubmit = (ev) => { ev.preventDefault(); finish(inp ? inp.value : ""); };
    const onCancel = (ev) => { if (ev) ev.preventDefault(); finish(null); };
    const onClose = () => finish(null);
    form.addEventListener("submit", onSubmit);
    cancelBtn.addEventListener("click", onCancel);
    dlg.addEventListener("close", onClose);
    dlg.addEventListener("cancel", onCancel);
    if (!dlg.open) dlg.showModal();
    setTimeout(() => { if (inp) inp.focus(); }, 20);
  });
}
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const escAttr = esc;
/* ---------- role badge ---------- */
const ROLE_ICONS = {
  owner: '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M1.4 12h13.2l1-8.2-4.3 3.1L8 2.4 4.7 6.9 1.4 3.8z"/></svg>',
  admin: '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 1.3 14 3.6v4.6c0 3.9-2.7 5.9-6 6.9-3.3-1-6-3-6-6.9V3.6z"/></svg>',
  vip: '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 1.6l2 4 4.4.6-3.2 3.1.8 4.4L8 11.6l-4 2.1.8-4.4L1.6 6.2 6 5.6z"/></svg>',
  member: '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 8.2a3.1 3.1 0 1 0 0-6.2 3.1 3.1 0 0 0 0 6.2zm-6.2 7c0-3.1 2.8-5.2 6.2-5.2s6.2 2.1 6.2 5.2z"/></svg>'
};
const ROLE_LABEL = { owner: "Owner", admin: "Admin", vip: "VIP", member: "Member" };

function roleBadge(role) {
  const r = ROLE_LABEL[role] ? role : "member";
  return '<span class="rbadge r-' + r + '">' + ROLE_ICONS[r] + ROLE_LABEL[r] + "</span>";
}
const isStaff = () => state.me && (state.me.role === "owner" || state.me.role === "admin");
const TTL_MAX_DAYS = { member: 7, vip: 90, admin: 90, owner: 365 };
const ALL_TTL_OPTS = [
  ["3600", "1 jam"],
  ["86400", "1 hari"],
  ["259200", "3 hari"],
  ["604800", "7 hari"],
  ["1209600", "14 hari"],
  ["2592000", "30 hari"],
  ["7776000", "90 hari"],
  ["31536000", "365 hari"],
];
const canPickTtl = () => !!state.me && state.me.role !== "member";
function syncTtlOptions(sel){
  if (!sel) return;
  const role = state.me ? state.me.role : "member";
  const max = TTL_MAX_DAYS[role] || 90;
  const prev = sel.value || "1209600";
  const allowed = ALL_TTL_OPTS.filter(([sec]) => Number(sec) / 86400 <= max);
  sel.innerHTML = allowed.map(([val, lbl]) => `<option value="${val}">${lbl}</option>`).join("");
  if (allowed.some(([val]) => val === prev)) {
    sel.value = prev;
  } else if (allowed.some(([val]) => val === "1209600")) {
    sel.value = "1209600";
  } else if (allowed.length) {
    sel.value = allowed[allowed.length - 1][0];
  }
}
const RANK_OF = { owner: 4, admin: 3, vip: 2, member: 1 };

function fmtTime(ts){
  const d = new Date(ts), n = new Date();
  const sameDay = d.toDateString() === n.toDateString();
  const hm = d.getHours().toString().padStart(2,"0") + ":" + d.getMinutes().toString().padStart(2,"0");
  return sameDay ? hm : d.getDate() + "/" + (d.getMonth()+1) + " " + hm;
}
function fmtLeft(ms){
  const s = Math.max(0, Math.floor(ms/1000));
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (d > 0) return d + " hari " + h + " jam";
  if (h > 0) return h + " jam " + m + " menit";
  return m + " menit " + String(s % 60).padStart(2,"0") + " detik";
}
function fmtSize(bytes){
  if (bytes == null) return "—";
  if (bytes < 1024) return bytes + " B";
  return (bytes/1024).toFixed(1) + " KB";
}
function fmtDate(ts){ return new Date(ts).toLocaleDateString("id-ID",{day:"2-digit",month:"short",year:"numeric"}); }

/* ---------- auth screen ---------- */
function showMsg(el, text, kind){
  // BUG lama: elemen punya atribut `hidden` di markup, jadi pesan ditulis tapi tidak pernah tampil.
  el.textContent = text;
  el.className = "auth-msg " + (kind || "");
  el.hidden = !text;
}
/* ---------- Turnstile ---------- */
const TS_SITEKEY = (document.querySelector('meta[name="turnstile-sitekey"]') || {}).content || "";
const tsIds = {};
const TS_EL = { login: "tsLogin", register: "tsRegister", forgot: "tsForgot" };

function renderTs(which){
  const key = TS_EL[which];
  if (!key || !TS_SITEKEY || !window.turnstile || tsIds[which] !== undefined) return;
  const el = $(key);
  if (!el) return;
  try {
    tsIds[which] = window.turnstile.render(el, {
      sitekey: TS_SITEKEY,
      theme: document.documentElement.dataset.theme === "dark" ? "dark" : "light",
      size: "flexible",
      language: getLang(),
      appearance: "always",
      "before-interactive-callback": () => { el.style.display = "block"; },
      "after-interactive-callback": () => { el.style.display = "block"; }
    });
  } catch {}
}

function tsToken(which){
  if (tsIds[which] === undefined || !window.turnstile) return "";
  try { return window.turnstile.getResponse(tsIds[which]) || ""; } catch { return ""; }
}

function tsReset(which){
  if (tsIds[which] === undefined || !window.turnstile) return;
  try { window.turnstile.reset(tsIds[which]); } catch {}
}

function initTurnstile(attempt = 0){
  if (!TS_SITEKEY) return;
  if (!window.turnstile) {
    if (attempt < 20) setTimeout(() => initTurnstile(attempt + 1), 300);
    return;
  }
  renderTs("login");
}

const AUTH_FORMS = { login: "loginForm", register: "registerForm", forgot: "forgotForm", reset: "resetForm", otp: "otpForm" };
function authTab(which){
  for (const id of Object.values(AUTH_FORMS)) $(id).hidden = AUTH_FORMS[which] !== id;
  const sub = which === "forgot" || which === "reset";
  $("authTabs").hidden = sub;
  if (TS_EL[which]) setTimeout(() => renderTs(which), 30);
  $("tabLogin").setAttribute("aria-selected", String(which === "login"));
  $("tabRegister").setAttribute("aria-selected", String(which === "register"));
}
$("forgotLink").addEventListener("click", () => authTab("forgot"));
document.querySelectorAll("[data-back]").forEach((b) =>
  b.addEventListener("click", () => {
    if ($("resetToken")) $("resetToken").value = "";
    if ($("resetPassword")) $("resetPassword").value = "";
    authTab("login");
    history.replaceState(null, "", location.pathname);
  }));

$("otpForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const msg = $("otpMsg"); msg.hidden = true;
  const btn = e.target.querySelector("button[type=submit]"); btn.disabled = true;
  try {
    const j = await api("/api/auth/2fa/verify", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ ticket: state.pendingTicket, code: $("otpCode").value })
    });
    state.pendingTicket = null;
    state.me = j.user;
    $("otpForm").reset();
    await enterApp();
    if (j.new_device) toast("Login dari perangkat/IP baru terdeteksi. Cek Sesi aktif di Pengaturan akun.");
  } catch (err){
    const map = {
      invalid_code: "Kode salah.",
      ticket_used: "Sesi kode sudah dipakai. Login ulang.",
      ticket_expired: "Kode kedaluwarsa. Login ulang.",
      too_many_requests: "Terlalu banyak percobaan. Coba lagi nanti."
    };
    showMsg(msg, map[err.code] || ("Gagal verifikasi: " + err.message), "err");
  } finally { btn.disabled = false; }
});

$("forgotForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const msg = $("forgotMsg"); msg.hidden = true;
  const btn = e.target.querySelector("button[type=submit]"); btn.disabled = true;
  try {
    const j = await api("/api/auth/forgot", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: $("forgotEmail").value, captcha: tsToken("forgot") })
    });
    showMsg(msg, j.message || "Permintaan dikirim ke owner.", "ok");
    $("forgotForm").reset();
  } catch (err){
    const mapF = { captcha_required: "Verifikasi keamanan belum selesai. Tunggu widget Turnstile selesai, lalu coba lagi.", captcha_failed: "Verifikasi keamanan gagal. Muat ulang halaman.", too_many_requests: "Terlalu banyak percobaan. Coba lagi nanti." };
    showMsg(msg, mapF[err.code] || ("Gagal mengirim permintaan: " + err.message), "err");
    if (err.code === "captcha_required" || err.code === "captcha_failed") tsReset("forgot");
  } finally { btn.disabled = false; }
});

$("resetForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const msg = $("resetMsg"); msg.hidden = true;
  const btn = e.target.querySelector("button[type=submit]"); btn.disabled = true;
  try {
    await api("/api/auth/reset", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ token: $("resetToken").value, next: $("resetPassword").value })
    });
    showMsg(msg, "Kata sandi tersimpan. Masuk dengan sandi baru.", "ok");
    $("resetForm").reset();
    setTimeout(() => { authTab("login"); history.replaceState(null, "", location.pathname); }, 1600);
  } catch (err){
    const map = {
      invalid_token: "Tautan tidak berlaku.",
      token_expired: "Tautan kedaluwarsa. Minta tautan baru ke owner.",
      token_used: "Tautan sudah dipakai.",
      password_too_short: "Kata sandi minimal " + (err.min || 8) + " karakter."
    };
    showMsg(msg, map[err.code] || ("Gagal menyimpan: " + err.message), "err");
  } finally { btn.disabled = false; }
});
$("tabLogin").addEventListener("click", () => authTab("login"));
$("tabRegister").addEventListener("click", () => authTab("register"));

function clearAuthForms(){
  for (const id of ["loginForm", "registerForm", "otpForm", "forgotForm", "resetForm"]) {
    const f = $(id);
    if (f) f.reset();
  }
  for (const id of ["loginPassword", "regPassword", "resetPassword"]) {
    const inp = $(id);
    if (inp) inp.type = "password";
  }
  document.querySelectorAll("[data-peek]").forEach((btn) => btn.setAttribute("aria-pressed", "false"));
  if ($("resetToken")) $("resetToken").value = "";
}

$("loginForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const msg = $("loginMsg");
  msg.hidden = true;
  const btn = e.submitter || e.target.querySelector("button[type=submit]");
  if (btn) btn.disabled = true;
  try {
    const j = await api("/api/auth/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: $("loginEmail").value, password: $("loginPassword").value, captcha: tsToken("login") })
    });
    if ($("loginPassword")) { $("loginPassword").value = ""; $("loginPassword").type = "password"; }
    if (j.otp_required){
      state.pendingTicket = j.ticket;
      authTab("otp");
      setTimeout(() => { if ($("otpCode")) $("otpCode").focus(); }, 30);
      return;
    }
    state.me = j.user;
    $("loginForm").reset();
    await enterApp();
    if (j.new_device) toast("Login dari perangkat/IP baru terdeteksi. Cek Sesi aktif di Pengaturan akun.");
  } catch (err){
    const map = {
      invalid_credentials: "Email atau kata sandi salah.",
      pending_approval: "Akun masih menunggu persetujuan owner.",
      registration_rejected: "Pendaftaran ditolak owner.",
      account_suspended: "Akun ditangguhkan.",
      captcha_required: "Verifikasi keamanan belum selesai. Tunggu widget Turnstile selesai, lalu tekan Masuk lagi.",
      captcha_failed: "Verifikasi keamanan gagal. Muat ulang halaman lalu coba lagi.",
      too_many_requests: "Terlalu banyak percobaan. Coba lagi beberapa menit.",
      too_many_attempts: "Terlalu banyak percobaan gagal. Akun dikunci sementara, coba lagi beberapa menit."
    };
    showMsg(msg, map[err.code] || ("Gagal masuk: " + err.message), "err");
    if (err.code === "captcha_required" || err.code === "captcha_failed") tsReset("login");
  } finally { if (btn) btn.disabled = false; }
});

$("registerForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const msg = $("regMsg");
  msg.hidden = true;
  const btn = e.target.querySelector("button[type=submit]");
  btn.disabled = true;
  try {
    const j = await api("/api/auth/register", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        name: $("regName").value,
        email: $("regEmail").value,
        password: $("regPassword").value,
        captcha: tsToken("register")
      })
    });
    if (j.status === "approved" && j.user){
      $("registerForm").reset();
      if ($("regPassword")) $("regPassword").type = "password";
      state.me = j.user;
      await enterApp();
    } else {
      showMsg(msg, j.message || "Pendaftaran diterima. Tunggu persetujuan owner.", "ok");
      $("registerForm").reset();
    }
  } catch (err){
    const map = {
      email_taken: "Email sudah terdaftar.",
      invalid_email: "Format email tidak valid.",
      password_too_short: "Kata sandi minimal " + (err.min || 8) + " karakter.",
      captcha_required: "Verifikasi keamanan belum selesai. Tunggu widget Turnstile selesai, lalu coba lagi.",
      captcha_failed: "Verifikasi keamanan gagal. Muat ulang halaman lalu coba lagi.",
      too_many_requests: "Terlalu banyak percobaan. Coba lagi nanti."
    };
    showMsg(msg, map[err.code] || ("Gagal mendaftar: " + err.message), "err");
    if (err.code === "captcha_required" || err.code === "captcha_failed") tsReset("register");
  } finally { btn.disabled = false; }
});

/* ---------- app boot ---------- */
async function enterApp(){
  if (!$("appShell")) {
    const r = await fetch("/api/app-shell", { credentials: "same-origin" });
    if (!r.ok) { authTab("login"); return; }
    const mount = $("appMount");
    if (mount) mount.innerHTML = await r.text();
    bindAppShellEvents();
    initRegionPickers();
    applyTheme(document.documentElement.dataset.theme === "dark" ? "dark" : "light");
    applyI18n(document);
  }
  $("authScreen").hidden = true;
  $("appShell").hidden = false;
  renderAccount();

  $("navUsers").hidden = !isStaff();
  $("navAudit").hidden = !isStaff();
  if ($("navDash")) $("navDash").hidden = !isStaff();
  if ($("navAdminSec")) $("navAdminSec").hidden = !isStaff();
  await loadDomains();
  loadAddresses();
  const curHash = location.hash.replace(/^#\/?/, "");
  if (curHash !== "matrix") loadMatrix({ silent: true });
  if (curHash !== "all") loadAllInbox({ silent: true });
  loadBanner();
  if (isStaff()) await loadUsers();
  route();
  render();
  nsInit();
  nsEnsureCustomLoaded().catch(() => {});
  if (state.address && state.view !== "all") { loadInbox(); if (!evtSource) connectSSE(); }
}

function closeAcct(){
  const m = $("acctMenu"), b = $("acctBtn");
  if (m) m.hidden = true;
  if (b) b.setAttribute("aria-expanded", "false");
}

document.addEventListener("click", (e) => {
  const peek = e.target.closest && e.target.closest("[data-peek]");
  if (peek) {
    const inp = $(peek.dataset.peek);
    if (inp) {
      const show = inp.type === "password";
      inp.type = show ? "text" : "password";
      peek.setAttribute("aria-label", show ? "Sembunyikan kata sandi" : "Tampilkan kata sandi");
    }
    return;
  }
}, true);

document.addEventListener("click", (e) => {
  const menu = $("acctMenu");
  if (!menu) return;
  const btn = e.target.closest && e.target.closest("#acctBtn");
  if (btn) {
    const open = menu.hidden;
    menu.hidden = !open;
    btn.setAttribute("aria-expanded", String(open));
    return;
  }
  if (e.target.closest && e.target.closest("#acctSettings")) {
    closeAcct();
    location.hash = "#/account";
    return;
  }
  if (!menu.hidden && !(e.target.closest && e.target.closest("#acctMenu"))) closeAcct();
});

document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeAcct(); });

function renderAccount(){
  if (!state.me) return;
  const mail = state.me.email || "";
  const initial = (mail[0] || "?").toUpperCase();
  const name = state.me.name || mail.split("@")[0] || "akun";
  for (const id of ["acctInitial", "acctInitial2"]) { const el = $(id); if (el) el.textContent = initial; }
  if ($("acctEmail")) $("acctEmail").textContent = mail;
  if ($("acctName")) $("acctName").textContent = name;
  if ($("acctMail")) $("acctMail").textContent = mail;
  if ($("acctRole")) $("acctRole").innerHTML = roleBadge(state.me.role);
}

/* ---------- domains ---------- */
async function loadDomains(){
  try {
    const j = await api("/api/domains");
    state.domains = j.domains || [];
  } catch { state.domains = []; }
  renderDomainControls();
  if (state.view === "domains") renderTitle();
}

function toggleFavDomain(domain){
  const d = String(domain || "").trim().toLowerCase();
  if (!d) return;
  const cur = new Set(store.favDomains);
  const added = !cur.has(d);
  if (added) cur.add(d); else cur.delete(d);
  store.favDomains = [...cur];
  renderDomainControls();
  toast(added ? ("★ " + d + " difavoritkan") : (d + " dihapus dari favorit"));
}

function renderDomainControls(){
  const sel = $("domainSelect");
  sel.innerHTML = "";
  if (!state.domains.length){
    sel.innerHTML = '<option value="">tidak ada domain</option>';
    if ($("previewAddr")) $("previewAddr").textContent = "nama@domain";
    renderDomainRows(); renderDomainTable(); renderDomainCards();
    return;
  }
  const preferred = store.domain || (state.address && state.address.split("@")[1]) || "";
  let picked = "";
  const memberOnly = !state.me || state.me.role === "member";
  const favSet = new Set(store.favDomains);
  const favList = state.domains.filter((d) => favSet.has(String(d.domain || "").toLowerCase()));
  const premiumList = state.domains.filter((d) => !favSet.has(String(d.domain || "").toLowerCase()) && !!d.is_premium);
  const standardList = state.domains.filter((d) => !favSet.has(String(d.domain || "").toLowerCase()) && !d.is_premium);
  const appendOpt = (parent, d) => {
    const locked = !!d.is_premium && memberOnly;
    const o = document.createElement("option");
    o.value = d.domain;
    o.textContent = d.domain + (locked ? " - premium (VIP)" : (d.is_premium ? " ★" : ""));
    o.disabled = locked;
    parent.appendChild(o);
    if (!locked && d.domain === preferred) picked = d.domain;
    if (!picked && !locked && d.is_default) picked = d.domain;
  };
  if (favList.length > 0 || (premiumList.length > 0 && standardList.length > 0)) {
    if (favList.length > 0) {
      const fg = document.createElement("optgroup");
      fg.label = "★ Favorit";
      for (const d of favList) appendOpt(fg, d);
      sel.appendChild(fg);
    }
    if (premiumList.length > 0) {
      const pg = document.createElement("optgroup");
      pg.label = "★ Premium";
      for (const d of premiumList) appendOpt(pg, d);
      sel.appendChild(pg);
    }
    if (standardList.length > 0) {
      const sg = document.createElement("optgroup");
      sg.label = "Standard";
      for (const d of standardList) appendOpt(sg, d);
      sel.appendChild(sg);
    }
  } else {
    for (const d of state.domains) appendOpt(sel, d);
  }
  sel.value = picked || state.domains[0].domain;
  const mxSel = $("mxDomain");
  if (mxSel) {
    mxSel.innerHTML = sel.innerHTML;
    mxSel.value = sel.value;
  }
  const curDom = String(sel.value || "").toLowerCase();
  const isFav = !!curDom && favSet.has(curDom);
  for (const btnId of ["domainFavBtn", "mxDomainFavBtn"]) {
    const fb = $(btnId);
    if (fb) {
      fb.textContent = isFav ? "★" : "☆";
      fb.classList.toggle("is-fav", isFav);
    }
  }
  $("navDomains").textContent = String(state.domains.length);
  if ($("premHint")) $("premHint").hidden = !(memberOnly && state.domains.some((d) => d.is_premium));
  if ($("previewAddr")) $("previewAddr").textContent = "nama@" + sel.value;

  const nav = $("domainNav");
  if (nav) {
  nav.innerHTML = "";
  for (const d of state.domains){
    const b = document.createElement("button");
    b.type = "button"; b.className = "domain-item";
    b.setAttribute("aria-pressed", String(sel.value === d.domain));
    b.innerHTML = '<span class="dot"></span><span>' + esc(d.domain) + "</span>";
    b.addEventListener("click", () => {
      sel.value = d.domain; store.domain = d.domain; renderDomainControls();
    });
    nav.appendChild(b);
  }
  }
  renderDomainRows(); renderDomainTable(); renderDomainCards();
}

function renderDomainRows(){
  const wrap = $("domainRows");
  if (!wrap) return;
  if (!state.domains.length){ wrap.innerHTML = '<div class="hint">Belum ada domain terdaftar.</div>'; return; }
  const memberOnly = !state.me || state.me.role === "member";
  wrap.innerHTML = state.domains.map((d) => {
    const locked = !!d.is_premium && memberOnly;
    return `
    <button type="button" data-pick="${escAttr(d.domain)}"${locked ? ' disabled title="Domain premium — khusus VIP ke atas"' : ""}>
      <span class="dot" style="width:6px;height:6px;border-radius:50%;background:var(--accent);display:inline-block"></span>
      <span class="mono">@${esc(d.domain)}</span>
      ${d.is_default ? '<span class="chip">default</span>' : ""}
      ${d.is_premium ? '<span class="chip wait">premium</span>' : ""}
    </button>`;
  }).join("");
  wrap.querySelectorAll("[data-pick]").forEach((b) =>
    b.addEventListener("click", () => {
      if (b.disabled) return;
      $("domainSelect").value = b.dataset.pick;
      store.domain = b.dataset.pick;
      if ($("exampleAddr")) $("exampleAddr").textContent = "nama@" + b.dataset.pick;
      $("previewAddr").textContent = "nama@" + b.dataset.pick;
      renderDomainControls();
    })
  );
}

function renderDomainTable(){
  const wrap = $("domainTable");
  if (!wrap) return;
  if (!state.domains.length){
    wrap.innerHTML = '<div class="empty-box" style="margin-top:4px">Belum ada domain terdaftar.</div>';
    return;
  }
  const memberOnly = !state.me || state.me.role === "member";
  wrap.innerHTML = state.domains.map((d) => {
    const locked = !!d.is_premium && memberOnly;
    return `<div class="drow">
      <span class="name">@${esc(d.domain)}</span>
      <span class="status">${esc(d.label || "tanpa label")}</span>
      <span class="def">${d.is_default ? '<span class="chip">default</span>' : ""}${d.is_premium ? '<span class="chip wait">premium</span>' : ""}${!d.is_default && !d.is_premium ? "-" : ""}</span>
      <button class="btn act" data-use="${escAttr(d.domain)}"${locked ? ' disabled title="Khusus VIP ke atas"' : ""}>Buat alamat</button>
    </div>`;
  }).join("");
  wrap.querySelectorAll("[data-use]").forEach((b) =>
    b.addEventListener("click", () => {
      $("domainSelect").value = b.dataset.use;
      store.domain = b.dataset.use;
      renderDomainControls();
      createInbox("");
    })
  );
}

function renderDomainCards(){
  const wrap = $("domainCards");
  if (!wrap) return;
  if (!state.domains.length){
    wrap.innerHTML = '<div class="empty-box" style="grid-column:1/-1">Belum ada domain terdaftar.</div>';
    return;
  }
  const memberOnly = !state.me || state.me.role === "member";
  wrap.innerHTML = state.domains.map((d) => {
    const locked = !!d.is_premium && memberOnly;
    const title = d.label || d.domain;
    const subDom = d.label && d.label !== d.domain ? `<div class="dom">${esc(d.domain)}</div>` : "";
    return `<div class="card">
      <div style="display:flex;align-items:center;gap:8px;justify-content:space-between">
        <h3>${esc(title)}</h3>
        ${d.is_premium ? '<span class="chip wait">premium</span>' : ""}
      </div>
      ${subDom}
      <div class="acts"><button class="btn" data-new-domain="${escAttr(d.domain)}"${locked ? ' disabled title="Khusus VIP ke atas"' : ""}>Buat alamat</button></div>
    </div>`;
  }).join("");
  wrap.querySelectorAll("[data-new-domain]").forEach((b) =>
    b.addEventListener("click", () => {
      store.domain = b.dataset.newDomain;
      location.hash = "#/inbox";
      createInbox("");
    })
  );
}

/* ---------- dialog alamat baru ---------- */
function dlgDomainValue(){
  const sel = $("dlgDomain");
  return sel && sel.value ? sel.value : (store.domain || "");
}
function dlgPreviewText(){
  const local = ($("dlgLocal").value || "").trim().toLowerCase().replace(/[^a-z0-9._-]/g, "").replace(/^\.+|\.+$/g, "").replace(/\.{2,}/g, ".");
  const dom = dlgDomainValue() || "domain";
  $("dlgPreview").textContent = (local || "nama.acak") + "@" + dom;
}
function openNewDialog(){
  const dlg = $("newAddrDlg");
  if (!dlg) { createInbox(""); return; }
  const sel = $("dlgDomain");
  sel.innerHTML = "";
  const memberOnly = !state.me || state.me.role === "member";
  for (const d of state.domains) {
    const locked = !!d.is_premium && memberOnly;
    const o = document.createElement("option");
    o.value = d.domain;
    o.textContent = d.domain + (locked ? " - premium (VIP)" : "");
    o.disabled = locked;
    sel.appendChild(o);
  }
  const opts = [...sel.options].filter((o) => !o.disabled);
  const preferred = (state.address && state.address.split("@")[1]) || store.domain || "";
  if (preferred && opts.some((o) => o.value === preferred)) sel.value = preferred;
  else if (opts.length) sel.value = opts[0].value;
  $("dlgLocal").value = "";
  if ($("dlgNote")) $("dlgNote").value = "";
  if ($("dlgTtlWrap")) $("dlgTtlWrap").hidden = !canPickTtl();
  syncTtlOptions($("dlgTtl"));
  $("dlgMsg").hidden = true;
  dlgPreviewText();
  dlg.showModal();
  setTimeout(() => $("dlgLocal").focus(), 30);
}

/* ---------- smart OTP & verification link extractor ---------- */
function stripHtmlToText(s){
  if (!s) return "";
  const str = String(s).slice(0, 500000);
  const lower = str.toLowerCase();
  const lastCommentEnd = str.lastIndexOf("-->");
  const lastGt = str.lastIndexOf(">");
  const lastBlockEnd = {
    "</style>": lower.lastIndexOf("</style>"),
    "</script>": lower.lastIndexOf("</script>"),
    "</head>": lower.lastIndexOf("</head>"),
  };
  const out = [];
  let i = 0;
  const n = str.length;
  while (i < n) {
    if (str.startsWith("<!--", i)) {
      const end = i + 4 <= lastCommentEnd ? str.indexOf("-->", i + 4) : -1;
      out.push(" ");
      i = end === -1 ? i + 4 : end + 3;
      continue;
    }
    if (str[i] === "<") {
      let blockEnd = null;
      for (const tag of ["<style", "<script", "<head"]) {
        if (lower.startsWith(tag, i)) {
          const ch = lower[i + tag.length] || "";
          if (ch === ">" || ch === "/" || ch === " " || ch === "\t" || ch === "\r" || ch === "\n") {
            blockEnd = "</" + tag.slice(1) + ">";
            break;
          }
        }
      }
      if (blockEnd) {
        const end = i + 2 <= lastBlockEnd[blockEnd] ? lower.indexOf(blockEnd, i + 2) : -1;
        if (end !== -1) {
          out.push(" ");
          i = end + blockEnd.length;
          continue;
        }
        const gt = i < lastGt ? str.indexOf(">", i + 1) : -1;
        out.push(" ");
        i = gt === -1 ? i + 1 : gt + 1;
        continue;
      }
      const gt = i < lastGt ? str.indexOf(">", i + 1) : -1;
      if (gt === -1) {
        i += 1;
        continue;
      }
      out.push(" ");
      i = gt + 1;
      continue;
    }
    const nextLt = str.indexOf("<", i);
    if (nextLt === -1) {
      out.push(str.slice(i));
      break;
    }
    out.push(str.slice(i, nextLt));
    i = nextLt;
  }
  return out
    .join("")
    .replace(/&nbsp;/gi, " ")
    .replace(/&#(\d+);/g, (_, code) => {
      const num = Number(code);
      return Number.isFinite(num) && num >= 0 && num <= 0x10ffff ? String.fromCodePoint(num) : " ";
    })
    .replace(/\s+/g, " ")
    .trim();
}

function extractOtp(subject, textBody, htmlBody){
  const subj = String(subject || "").trim();
  const rawBody = stripHtmlToText(textBody || htmlBody || "").slice(0, 2400);
  const body = rawBody.replace(/https?:\/\/\S+/gi, " ").replace(/#[0-9a-fA-F]{3,8}\b/g, " ");
  const combined = (subj.replace(/https?:\/\/\S+/gi, " ") + " \n " + body).replace(/#[0-9a-fA-F]{3,8}\b/g, " ");
  const hasCtx = /\b(otp|kode|code|pin|verifikasi|verification|verify|passcode|token|authenticat|masuk|login|sign[\s-]?in|confirm|konfirmasi|sandi|password|security|aktivasi|activate)\b/i.test(combined);
  if (!hasCtx) return null;
  const isBadNum = (s) => /^(19\d\d|20[2-3]\d|000000)$/.test(s);

  // 1. Explicit pattern right after keyword (e.g. "Kode OTP Anda: 482910", "verification code is G-582910")
  const explicitRe = /\b(?:kode\s*(?:otp|verifikasi|keamanan|akses)?|verification\s*code|security\s*code|confirmation\s*code|login\s*code|passcode|one[-\s]?time\s*(?:password|code)|otp|pin|code|kode)\b[^0-9A-Za-z\n]{0,28}(?:G-)?\b(\d{4,8}|[A-Z0-9]{6,8})\b/gi;
  let m;
  while ((m = explicitRe.exec(combined)) !== null) {
    const cand = m[1];
    if (/^\d{4,8}$/.test(cand)) {
      if (isBadNum(cand)) continue;
      return cand;
    }
    if (/^(?=.*\d)[A-Z0-9]{6,8}$/.test(cand)) return cand;
  }

  // 2. Pattern before keyword (e.g. "482910 adalah kode verifikasi", "482910 is your verification code")
  const beforeRe = /\b(\d{4,8})\b[^0-9A-Za-z\n]{0,20}\b(?:adalah\s+kode|is\s+your\s+(?:verification|security|login|confirmation|one-time)?\s*(?:code|otp|pin))\b/i.exec(combined);
  if (beforeRe && !isBadNum(beforeRe[1])) return beforeRe[1];

  // 3. Fallback: 6-digit number in subject or body when verification context is present
  const sixSubj = /\b(\d{6})\b/.exec(subj.replace(/https?:\/\/\S+/gi, " "));
  if (sixSubj && !isBadNum(sixSubj[1])) return sixSubj[1];
  const sixBody = /\b(\d{6})\b/.exec(body);
  if (sixBody && !isBadNum(sixBody[1])) return sixBody[1];
  return null;
}

function extractVerifyLink(textBody, htmlBody){
  const candidates = [];
  const skipRe = /\b(unsubscribe|berhenti[\s_-]?berlangganan|privacy|privasi|terms|ketentuan|help|support|bantuan|facebook\.com|twitter\.com|x\.com|instagram\.com|linkedin\.com|youtube\.com|tiktok\.com|fonts\.googleapis\.com|fonts\.gstatic\.com|w3\.org|schema\.org)\b/i;
  const assetRe = /\.(png|jpe?g|gif|webp|svg|ico|css|js|woff2?|ttf|eot)(\?|$)/i;
  const actionRe = /\b(verify|verifikasi|confirm|konfirmasi|activate|aktivasi|magic|login|signin|sign-in|auth|reset|token=|code=|key=|accept|approve|invitation|invite|validate|callback)\b/i;

  if (htmlBody) {
    const htmlStr = String(htmlBody).slice(0, 200000);
    const htmlLower = htmlStr.toLowerCase();
    let pos = 0;
    let anchorCount = 0;
    while (pos < htmlStr.length && anchorCount < 200) {
      const start = htmlLower.indexOf("<a", pos);
      if (start === -1) break;
      const nextCh = htmlLower[start + 2] || "";
      if (nextCh !== ">" && nextCh !== " " && nextCh !== "\t" && nextCh !== "\r" && nextCh !== "\n") {
        pos = start + 2;
        continue;
      }
      const tagEnd = htmlStr.indexOf(">", start + 2);
      if (tagEnd === -1) break;
      const closeIdx = htmlLower.indexOf("</a>", tagEnd + 1);
      if (closeIdx === -1) break;
      anchorCount++;
      const openTag = htmlStr.slice(start, tagEnd + 1);
      const inner = htmlStr.slice(tagEnd + 1, closeIdx);
      pos = closeIdx + 4;

      const hrefM = /\bhref\s*=\s*(?:"([^"]{1,2048})"|'([^']{1,2048})')/i.exec(openTag);
      if (!hrefM) continue;
      const rawUrl = (hrefM[1] || hrefM[2] || "").replace(/&amp;/g, "&").trim();
      const label = stripHtmlToText(inner);
      if (!/^https?:\/\//i.test(rawUrl)) continue;
      if (skipRe.test(rawUrl) || skipRe.test(label) || assetRe.test(rawUrl)) continue;
      let score = 1;
      if (actionRe.test(rawUrl)) score += 4;
      if (actionRe.test(label)) score += 5;
      if (rawUrl.length > 48) score += 1;
      candidates.push({ url: rawUrl, label: label.slice(0, 42) || "Buka link verifikasi", score });
    }
  }
  if (textBody) {
    const uRe = /https?:\/\/[^\s<>"')]+/gi;
    let m;
    while ((m = uRe.exec(textBody)) !== null) {
      const rawUrl = m[0].replace(/[.,;!?]+$/, "");
      if (skipRe.test(rawUrl) || assetRe.test(rawUrl)) continue;
      const score = actionRe.test(rawUrl) ? 5 : 1;
      candidates.push({ url: rawUrl, label: "Buka link verifikasi", score });
    }
  }
  if (!candidates.length) return null;
  candidates.sort((a, b) => b.score - a.score);
  return candidates[0].score >= 4 ? candidates[0] : null;
}

function hasExternalImages(html){
  if (!html) return false;
  return /<img\b[^>]*?\bsrc\s*=\s*(?:["']?(?:https?:)?\/\/)|\bsrcset\s*=\s*["'][^"']*(?:https?:)?\/\/|url\(\s*['"]?(?:https?:)?\/\/|\bbackground\s*=\s*['"]?(?:https?:)?\/\//i.test(html);
}

function prepareEmailHtml(rawHtml, allowExternalImages){
  let html = String(rawHtml || "").replace(/<(?:base|meta|link)\b[^>]*>/gi, "");
  if (!allowExternalImages) {
    const blank = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";
    html = html
      .replace(/(<img\b[^>]*?)\bsrc\s*=\s*(["'])((?:https?:)?\/\/[^"']*)\2/gi, (_, p1, _q, u) => `${p1}src="${blank}" data-blocked-src="${escAttr(u)}"`)
      .replace(/(<img\b[^>]*?)\bsrc\s*=\s*((?:https?:)?\/\/[^\s>]+)/gi, (_, p1, u) => `${p1}src="${blank}" data-blocked-src="${escAttr(u)}"`)
      .replace(/(<img\b[^>]*?)\bsrcset\s*=\s*(["'])([^"']*(?:https?:)?\/\/[^"']*)\2/gi, (_, p1, _q, u) => `${p1}data-blocked-srcset="${escAttr(u)}"`);
  }
  const frameCsp = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'none'; object-src 'none'; form-action 'none'; style-src 'unsafe-inline'; img-src ${allowExternalImages ? "data: https:" : "data:"}; font-src data:;">`;
  const headInject = frameCsp + '<meta http-equiv="x-dns-prefetch-control" content="off"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><base target="_blank">' +
    '<style>html,body{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;line-height:1.5;margin:12px;color:#142126;max-width:100%;overflow-x:auto;-webkit-overflow-scrolling:touch;box-sizing:border-box}a{word-break:break-word}img{max-width:100%!important;height:auto!important}table{max-width:100%!important}img[data-blocked-src]{opacity:0;pointer-events:none}</style>';
  return "<!doctype html><html><head>" + headInject + "</head><body>" + html + "</body></html>";
}

/* ---------- inbox ---------- */

async function createInbox(local, domain, ttlSec, note, region){
  const btn = $("createBtn");
  if (btn && btn.disabled) return;
  if (btn) btn.disabled = true;
  domain = domain || ($("domainSelect") ? $("domainSelect").value : "") || store.domain;
  const qs = new URLSearchParams();
  if (domain) qs.set("domain", domain);
  if (ttlSec) qs.set("ttl", String(ttlSec));
  if (note && note.trim()) qs.set("note", note.trim());
  if (region) qs.set("region", region);
  try {
    let j;
    if (local && local.trim()){
      qs.set("local", local.trim());
      j = await api("/api/custom?" + qs.toString(), { method: "POST" });
    } else {
      j = await api("/api/new?" + qs.toString(), { method: "POST" });
    }
    state.address = j.address; state.expires = j.expires_at; state.pinned = !!j.pinned; state.note = j.note || null;
    state.persona = j.persona || null;
    state.fixedPassword = j.fixed_password || null;
    state.messages = []; state.selected = null; state.seen = null; state.seenReady = false;
    store.address = j.address; store.expires = j.expires_at; store.pinned = state.pinned;
    store.domain = j.domain || domain;
    render(); loadInbox(); connectSSE(); loadAddresses(); loadMatrix({ silent: true });
    toast("Alamat dibuat: " + j.address);
  } catch (e){
    const map = {
      address_taken: "Alamat ini sedang digunakan pengguna lain. Pilih nama lain.",
      local_reserved: "Nama alamat ini dicadangkan sistem.",
      local_invalid: "Format nama alamat tidak valid (3-64 karakter, huruf/angka/titik).",
      domain_premium: "Domain ini khusus untuk pengguna VIP ke atas.",
      inbox_quota_reached: "Kuota 10 alamat aktif per domain sudah penuh."
    };
    toast(map[e.code] || ("Gagal membuat alamat: " + e.message), true);
  } finally {
    if (btn) btn.disabled = false;
  }
  $("localInput").value = "";
}

async function loadInbox(){
  const reqAddr = state.address;
  if (!reqAddr) return;
  try {
    const j = await api("/api/inbox/" + encodeURIComponent(reqAddr));
    if (state.address !== reqAddr) return;
    const next = j.messages || [];
    let readChanged = false;
    for (const m of next) {
      if (m.read_at && !isMsgRead(reqAddr, m.id)) { markMsgRead(reqAddr, m.id); readChanged = true; }
    }
    if (readChanged) store.read = state.read;
    // beep & desktop notification hanya untuk pesan yang benar-benar baru
    if (!state.seen) { state.seen = new Set(); state.seenReady = false; }
    const fresh = next.filter((m) => !state.seen.has(m.id));
    state.seen = new Set(next.map((m) => m.id));
    const hadInitial = state.seenReady;
    state.seenReady = true;
    if (hadInitial && fresh.length) {
      nsPlay();
      fireDesktopNotify(fresh[0]);
      if (nsPrefs().autoOtp) {
        const autoCode = extractOtp(fresh[0].subject, fresh[0].snippet || "", "");
        if (autoCode && navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(autoCode).then(() => {
            toast("OTP otomatis disalin: " + autoCode);
          }).catch(() => {});
        }
      }
    }
    state.messages = next;
    state.note = j.note || null;
    state.persona = j.persona || null;
    state.fixedPassword = j.fixed_password || null;
    state.pinned = !!j.pinned; store.pinned = state.pinned;
    if (j.expires_at){ state.expires = j.expires_at; store.expires = j.expires_at; }
    renderList(); renderTitle(); renderEmptyRead(); tick();
    if ($("addrNoteChip")) {
      $("addrNoteChip").textContent = state.note || "";
      $("addrNoteChip").hidden = !state.note;
    }
  } catch (e){
    if (state.address !== reqAddr) return;
    if (e.status === 404 || e.status === 403 || e.code === "inbox_not_found" || e.code === "forbidden"){
      state.address = ""; store.address = ""; state.note = null; state.pinned = false; store.pinned = false; state.persona = null; state.fixedPassword = null;
      state.expires = 0; store.expires = 0;
      state.messages = []; state.selected = null; state.seen = null; state.seenReady = false;
      clearTimeout(sseReconnectTimer);
      if (evtSource) { try { evtSource.close(); } catch {} evtSource = null; }
      setSseLive(false);
      render();
    }
  }
}

function visibleMessages(){
  let rows = state.messages;
  if (state.filter === "unread") rows = rows.filter((m) => !isMsgRead(state.address, m.id));
  else if (state.filter === "primary" || state.filter === "promo" || state.filter === "spam") {
    rows = rows.filter((m) => (m.category || "primary") === state.filter);
  }
  const q = state.query.trim().toLowerCase();
  if (q) rows = rows.filter((m) =>
    (m.from_addr || "").toLowerCase().includes(q) ||
    (m.from_name || "").toLowerCase().includes(q) ||
    (m.subject || "").toLowerCase().includes(q));
  return rows;
}

function renderPersonaGrid(p){
  const grid = $("personaGrid");
  if (!grid || !p) return;
  if ($("personaAddrLabel")) $("personaAddrLabel").textContent = state.address || "—";
  const rp = $("personaRegPick");
  if (rp && p.region && rp.value !== "random" && rp.value !== "eu") {
    rp.value = p.region;
    if (typeof rp._syncRegionUi === "function") rp._syncRegionUi();
  }
  const safeMapsUrl = (p.maps_url && /^https?:\/\//i.test(p.maps_url)) ? p.maps_url : "#";
  if ($("personaMapsLink")) $("personaMapsLink").href = safeMapsUrl;
  const credBlocks = [];
  if (state.address) {
    credBlocks.push(
      `<button type="button" class="persona-item persona-cred${state.fixedPassword ? "" : " wide"}" data-copy="${escAttr(state.address)}">` +
        `<span class="persona-k">Email</span>` +
        `<span class="persona-v mono">${esc(state.address)}</span>` +
      `</button>`
    );
  }
  if (state.fixedPassword) {
    const eyeSvg = state.personaPwVisible
      ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.94 17.94A10.94 10.94 0 0 1 12 20c-7 0-11-8-11-8a21.8 21.8 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a21.8 21.8 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>'
      : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>';
    const displayPw = state.personaPwVisible ? state.fixedPassword : "•".repeat(state.fixedPassword.length);
    const eyeLabel = state.personaPwVisible ? "Sembunyikan sandi" : "Tampilkan sandi";
    credBlocks.push(
      `<div class="persona-item persona-cred persona-pw" role="button" tabindex="0" data-copy-fixed-pw="1" data-secret="1">` +
        `<div class="persona-top">` +
          `<span class="persona-k">Password Tetap<span class="persona-badge">Tetap</span></span>` +
          `<button type="button" class="persona-eye" data-action="toggle-pw" aria-label="${eyeLabel}" title="${eyeLabel}">${eyeSvg}</button>` +
        `</div>` +
        `<span class="persona-v mono">${esc(displayPw)}</span>` +
      `</div>`
    );
  }
  const fields = [
    ["Nama Lengkap", p.full_name, false],
    ["Username", p.username || (state.address || "").split("@")[0].replace(/[^a-z0-9]/gi, "") || "user", false],
    ["Gender", p.gender, false],
    ["Tanggal Lahir", p.dob, false],
    ["Telepon", p.phone, false],
    ["Zona Waktu / Mata Uang", `${p.timezone || "UTC"} · ${p.currency || "USD"}`, false],
    ["Jalan", p.street, true],
    ["Kota", p.city, false],
    ["Provinsi / State", p.state, false],
    ["Kode Pos", p.zip, false],
    ["Negara", `${p.country} (${p.country_code})`, false],
    ["Koordinat", `${p.lat}, ${p.lng}`, true],
  ];
  grid.innerHTML = credBlocks.join("") + fields.map(([k, v, wide]) =>
    `<button type="button" class="persona-item${wide ? " wide" : ""}" data-copy="${esc(v)}">` +
      `<span class="persona-k">${esc(k)}</span>` +
      `<span class="persona-v">${esc(v)}</span>` +
    `</button>`
  ).join("");
}

async function openPersonaDialog(){
  if (!state.address) return toast("Buat atau pilih inbox dulu", true);
  if (!state.persona) await loadInbox();
  if (!state.persona) return toast("Data identitas belum tersedia", true);
  renderPersonaGrid(state.persona);
  const d = $("personaDlg");
  if (d) d.showModal();
}

async function regeneratePersona(){
  if (!state.address) return;
  const btn = $("personaRegenBtn");
  if (btn) btn.disabled = true;
  try {
    const region = $("personaRegPick") ? $("personaRegPick").value : "random";
    const j = await api("/api/inbox/" + encodeURIComponent(state.address) + "/persona", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ region })
    });
    state.persona = j.persona;
    if (j.fixed_password !== undefined) state.fixedPassword = j.fixed_password || null;
    renderPersonaGrid(state.persona);
    toast("Identitas baru dibuat (" + (j.persona.region_label || j.persona.region) + ")");
  } catch (e){
    toast("Gagal mengacak ulang identitas: " + e.message, true);
  } finally {
    if (btn) btn.disabled = false;
  }
}

function renderList(){
  const rows = visibleMessages();
  const list = $("msgList");
  if (!list) return;
  $("listCount").textContent = t("msg_count", { n: rows.length });
  const unread = state.messages.filter((m) => !isMsgRead(state.address, m.id)).length;
  const promoCnt = state.messages.filter((m) => m.category === "promo").length;
  const spamCnt = state.messages.filter((m) => m.category === "spam").length;
  $("navCount").textContent = String(state.messages.length);
  if ($("tabPromo")) $("tabPromo").textContent = promoCnt ? t("tab.promo") + " " + promoCnt : t("tab.promo");
  if ($("tabSpam")) $("tabSpam").textContent = spamCnt ? "Spam " + spamCnt : "Spam";
  $("tabUnread").textContent = unread ? t("tab.unread") + " " + unread : t("tab.unread");
  if ($("markAllReadBtn")) $("markAllReadBtn").hidden = unread === 0;
  if ($("clearMsgsBtn")) $("clearMsgsBtn").hidden = state.messages.length === 0;

  if (!rows.length){
    list.innerHTML = '<li><div class="empty-box" style="margin:12px 0">' +
      (state.messages.length ? "Tidak ada pesan yang cocok." : "Belum ada email masuk. Kirim ke alamat di atas.") +
      "</div></li>";
    return;
  }
  list.innerHTML = rows.map((m) => {
    const isUnread = !isMsgRead(state.address, m.id);
    const who = m.from_name || m.from_addr || "Pengirim tidak dikenal";
    const otp = extractOtp(m.subject, m.snippet || "", "");
    const catChip = m.category === "spam"
      ? '<span class="cat-chip is-spam">Spam</span>'
      : (m.category === "promo" ? '<span class="cat-chip is-promo">Promosi</span>' : "");
    const otpBadge = otp
      ? `<span class="otp-chip" role="button" tabindex="0" data-copy-otp="${escAttr(otp)}" title="Klik untuk salin kode OTP ${escAttr(otp)}">OTP ${esc(otp)}</span>`
      : "";
    return `<li>
      <button class="msg-row${isUnread ? " unread" : ""}" data-id="${escAttr(m.id)}" aria-selected="${state.selected === m.id}">
        <span class="from-line">
          ${isUnread ? '<span class="unread-dot" aria-hidden="true"></span>' : ""}
          <span class="who">${esc(who)}</span>
        </span>
        <span class="when">${fmtTime(m.received_at)}</span>
        <span class="subj">${esc(m.subject || "(tanpa subjek)")}${catChip}${otpBadge}</span>
      </button></li>`;
  }).join("");
  list.querySelectorAll("[data-copy-otp]").forEach((chip) => {
    const copyCode = async (ev) => {
      ev.stopPropagation();
      ev.preventDefault();
      const code = chip.dataset.copyOtp;
      try {
        await navigator.clipboard.writeText(code);
        flashCopied(chip);
        toast(t("copied_otp") + code);
      } catch {
        toast("OTP: " + code);
      }
    };
    chip.addEventListener("click", copyCode);
    chip.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter" || ev.key === " ") copyCode(ev);
    });
  });
  list.querySelectorAll(".msg-row").forEach((b) =>
    b.addEventListener("click", () => openMessage(b.dataset.id)));
}

function estimateIframeHeight(htmlBody, textBody){
  const rawHtml = String(htmlBody || "");
  const plain = stripHtmlToText(textBody || rawHtml);
  const blockCount = (rawHtml.match(/<(p|div|tr|li|br|h[1-6]|table|blockquote)\b/gi) || []).length;
  const imgCount = (rawHtml.match(/<img\b/gi) || []).length;
  const est = 160 + Math.min(plain.length * 0.22, 360) + blockCount * 16 + imgCount * 75;
  return Math.round(Math.max(280, Math.min(est, 680)));
}

async function renderMessageIntoColumn(col, listColId, targetAddress, id, opts = {}){
  if (!col) return;
  col.classList.remove("expanded");
  if (col.parentElement && col.parentElement.classList.contains("inbox")) col.parentElement.classList.add("has-open");
  col.innerHTML = '<div class="read-empty">Memuat pesan.</div>';
  if (window.matchMedia && window.matchMedia("(max-width: 820px)").matches) {
    setTimeout(() => { try { col.scrollIntoView({ behavior: "smooth", block: "start" }); } catch {} }, 40);
  }
  try {
    const m = await api("/api/message/" + encodeURIComponent(targetAddress) + "/" + encodeURIComponent(id));
    if (opts.isAll ? (state.allSelected !== id || (state.allSelectedAddr || "").toLowerCase() !== String(targetAddress || "").toLowerCase()) : state.selected !== id) return;
    const hasHtml = !!m.html_body;
    const extImgs = hasHtml && hasExternalImages(m.html_body);
    const otp = extractOtp(m.subject, m.text_body, m.html_body);
    const isSpam = (m.category || "primary") === "spam";
    const vLink = isSpam ? null : extractVerifyLink(m.text_body, m.html_body);
    let vLinkHost = "";
    if (vLink && vLink.url) {
      try { vLinkHost = new URL(vLink.url).hostname; } catch {}
    }
    const smartBar = (otp || vLink)
      ? `<div class="smart-extract-bar">
          ${otp ? `<button type="button" class="smart-otp-btn" data-role="smartOtpBtn" data-otp="${escAttr(otp)}" title="Klik untuk salin kode OTP">Salin OTP: <b>${esc(otp)}</b></button>` : ""}
          ${vLink ? `<a class="smart-link-btn" href="${escAttr(vLink.url)}" target="_blank" rel="noopener noreferrer" title="${escAttr(vLink.url)}">${esc(vLink.label)}${vLinkHost ? " (" + esc(vLinkHost) + ")" : ""} &nearr;</a>
          <button type="button" class="smart-otp-btn" data-role="smartCopyLinkBtn" data-url="${escAttr(vLink.url)}" title="Salin tautan verifikasi ke clipboard">Salin Link</button>` : ""}
        </div>`
      : "";
    const jumpInboxBtn = opts.showOpenInbox
      ? `<button type="button" class="btn btn-sm" data-role="openInSingleInbox" title="Buka alamat ${escAttr(targetAddress)} di tab Inbox">Buka di Inbox</button>`
      : "";
    const senderLabel = (m.from_name || m.from_addr || "?").trim();
    const senderInitial = (senderLabel[0] || "?").toUpperCase();
    col.innerHTML = `
      <div class="read-head">
        <button type="button" class="btn btn-sm mobile-back-btn" data-role="mobileBackToList">&larr; Daftar pesan</button>
        <div class="read-head-row">
          <span class="read-avatar" aria-hidden="true">${esc(senderInitial)}</span>
          <div class="read-head-main">
            <h2 class="read-subject">${esc(m.subject || "(tanpa subjek)")}</h2>
            <div class="read-meta">dari <b>${esc(m.from_name || m.from_addr || "—")}</b>
              ${m.from_addr ? "&lt;" + esc(m.from_addr) + "&gt;" : ""}
              · ${new Date(m.received_at).toLocaleString("id-ID")}
              ${opts.showOpenInbox ? ` · ke <span class="mono">${esc(targetAddress)}</span>` : ""}</div>
          </div>
        </div>
        ${smartBar}
      </div>
      ${hasHtml ? `<div class="read-tabs">
        <button class="tab" data-role="rHtml" aria-selected="true">HTML</button>
        <button class="tab" data-role="rText" aria-selected="false">Teks</button>
        <span style="margin-left:auto;display:inline-flex;gap:6px;align-items:center">
          ${jumpInboxBtn}
          ${extImgs ? '<button class="btn btn-sm" data-role="rImgToggle" type="button">Tampilkan gambar</button>' : ""}
          <button class="btn btn-sm" data-role="rExpandToggle" type="button" title="Perbesar area baca email">Perbesar</button>
        </span>
      </div>` : (jumpInboxBtn ? `<div class="read-tabs">${jumpInboxBtn}</div>` : "")}
      <div class="read-body" data-role="readBody"></div>
      <div class="read-foot">
        <button class="btn btn-primary" data-role="replyBtn" type="button">Balas</button>
        <button class="btn" data-role="delBtn">Hapus pesan</button>
        ${m.has_eml
          ? `<a class="btn" href="/api/message/${encodeURIComponent(targetAddress)}/${encodeURIComponent(id)}/eml" title="File email mentah (.eml): header, isi, dan lampiran ter-encode. Untuk arsip/forensik.">Email mentah (.eml)</a>`
          : `<span class="btn" aria-disabled="true" title="Pesan lebih dari 6 MB: arsip .eml tidak disimpan, tapi lampiran tetap bisa diunduh.">Email mentah tidak diarsipkan</span>`}
        <dl class="kv" style="margin-left:auto">
          <dt>ke</dt><dd class="mono">${esc(m.to_addr || targetAddress)}</dd>
          <dt>ukuran</dt><dd>${fmtSize(m.raw_size)}</dd>
        </dl>
      </div>`;

    const q = (role) => col.querySelector(`[data-role="${role}"]`);

    if (q("replyBtn")) {
      q("replyBtn").addEventListener("click", () => {
        const subj = m.subject ? (/^re:/i.test(m.subject) ? m.subject : `Re: ${m.subject}`) : "";
        openComposeModal({ from: m.to_addr || targetAddress, to: m.from_addr || "", subject: subj, in_reply_to: m.rfc_message_id || "" });
      });
    }

    if (q("mobileBackToList")) {
      q("mobileBackToList").addEventListener("click", () => {
        if (col.parentElement) col.parentElement.classList.remove("has-open");
        const lc = $(listColId) || col.parentElement?.querySelector(".list-col");
        if (lc) { try { lc.scrollIntoView({ behavior: "smooth", block: "start" }); } catch {} }
      });
    }

    if (q("openInSingleInbox")) {
      q("openInSingleInbox").addEventListener("click", () => {
        const box = (state.addressList || []).find((a) => a.address === targetAddress);
        state.address = targetAddress;
        state.expires = box ? box.expires_at : (Date.now() + 86400_000);
        state.pinned = box ? !!box.pinned : false;
        state.note = box ? (box.note || null) : null;
        state.messages = [];
        state.persona = null; state.fixedPassword = null;
        state.seen = null;
        state.seenReady = false;
        state.selected = id;
        store.address = targetAddress; store.expires = state.expires; store.pinned = state.pinned;
        location.hash = "#/inbox";
        render();
        const targetLower = targetAddress.toLowerCase();
        loadInbox().then(() => { if (state.me && (state.address || "").toLowerCase() === targetLower) openMessage(id); });
        connectSSE();
      });
    }

    if (q("smartOtpBtn")) {
      q("smartOtpBtn").addEventListener("click", async () => {
        const code = q("smartOtpBtn").dataset.otp;
        try {
          await navigator.clipboard.writeText(code);
          toast("Kode OTP disalin: " + code);
        } catch {
          toast("Kode OTP: " + code);
        }
      });
    }
    if (q("smartCopyLinkBtn")) {
      q("smartCopyLinkBtn").addEventListener("click", async () => {
        const u = q("smartCopyLinkBtn").dataset.url;
        try {
          await navigator.clipboard.writeText(u);
          toast("Tautan verifikasi disalin");
        } catch {
          toast("Gagal menyalin tautan", true);
        }
      });
    }

    const atts = Array.isArray(m.attachments) ? m.attachments : [];
    if (atts.length){
      const box = document.createElement("div");
      box.className = "atts";
      const base = "/api/attachment/" + encodeURIComponent(targetAddress) + "/" + encodeURIComponent(id) + "/";
      box.innerHTML = atts.map((a) => {
        const url = base + encodeURIComponent(a.id);
        const name = esc(a.filename || "lampiran");
        const size = fmtSize(a.size);
        if (/^image\/(png|jpe?g|gif|webp|avif|bmp)$/i.test(a.mime || "") && a.size <= 4 * 1024 * 1024) {
          return '<figure class="att" style="margin:0">' +
            '<a href="' + url + '" target="_blank" rel="noopener">' +
              '<img src="' + url + '" alt="' + escAttr(a.filename || "lampiran") + '" loading="lazy">' +
            '</a>' +
            '<a href="' + url + '" download title="Unduh ' + escAttr(a.filename || "") + '">' +
              name + ' <span class="ttl">' + size + '</span></a></figure>';
        }
        return '<a class="att-file" href="' + url + '" download title="Unduh ' + escAttr(a.filename || "") + '">' +
          name + ' <span class="ttl">' + size + '</span></a>';
      }).join("");
      const bodyEl = q("readBody");
      if (bodyEl) col.insertBefore(box, bodyEl); else col.appendChild(box);
    }

    let allowImages = false;
    const fitH = estimateIframeHeight(m.html_body, m.text_body);
    const showText = () => {
      const pre = document.createElement("pre");
      pre.textContent = m.text_body || "(isi kosong)";
      const body = q("readBody"); if (body) { body.innerHTML = ""; body.appendChild(pre); }
    };
    const showHtml = () => {
      const f = document.createElement("iframe");
      f.title = "Isi email HTML";
      f.setAttribute("sandbox", "allow-popups allow-popups-to-escape-sandbox");
      f.setAttribute("referrerpolicy", "no-referrer");
      f.style.height = fitH + "px";
      f.srcdoc = prepareEmailHtml(m.html_body || "", allowImages);
      const body = q("readBody"); if (body) { body.innerHTML = ""; body.appendChild(f); }
    };
    if (hasHtml){
      showHtml();
      const setTab = (onRole, offRole) => {
        if (q(onRole)) q(onRole).setAttribute("aria-selected", "true");
        if (q(offRole)) q(offRole).setAttribute("aria-selected", "false");
      };
      q("rHtml").addEventListener("click", () => { showHtml(); setTab("rHtml", "rText"); });
      q("rText").addEventListener("click", () => { showText(); setTab("rText", "rHtml"); });
      if (q("rImgToggle")) {
        q("rImgToggle").addEventListener("click", () => {
          allowImages = !allowImages;
          q("rImgToggle").textContent = allowImages ? "Sembunyikan gambar" : "Tampilkan gambar";
          showHtml();
          setTab("rHtml", "rText");
        });
      }
      if (q("rExpandToggle")) {
        q("rExpandToggle").addEventListener("click", () => {
          const exp = col.classList.toggle("expanded");
          q("rExpandToggle").textContent = exp ? "Normal" : "Perbesar";
        });
      }
    } else showText();

    q("delBtn").addEventListener("click", async (ev) => {
      const btn = ev.currentTarget;
      if (btn.disabled) return;
      btn.disabled = true;
      try {
        await api("/api/message/" + encodeURIComponent(targetAddress) + "/" + encodeURIComponent(id), { method: "DELETE" });
        const targetLower = String(targetAddress || "").toLowerCase();
        if ((state.address || "").toLowerCase() === targetLower) {
          state.messages = state.messages.filter((x) => x.id !== id);
        }
        const beforeAll = (state.allMessages || []).length;
        state.allMessages = (state.allMessages || []).filter((x) => !((x.inbox || "").toLowerCase() === targetLower && x.id === id));
        if (state.allMessages.length < beforeAll && state.allTotal > 0) state.allTotal--;
        unmarkMsgRead(targetLower, id);
        store.read = state.read;
        if (typeof opts.onDeleted === "function") opts.onDeleted();
        loadAddresses(); loadMatrix({ silent: true });
      } catch (e) {
        btn.disabled = false;
        toast("Gagal menghapus pesan: " + e.message, true);
      }
    });
  } catch (e){
    if (!state.me || (opts.isAll ? (state.allSelected !== id || (state.allSelectedAddr || "").toLowerCase() !== String(targetAddress || "").toLowerCase()) : state.selected !== id)) return;
    col.innerHTML = '<div class="read-empty"><button type="button" class="btn btn-sm mobile-back-btn" data-role="mobileBackToList">&larr; Daftar pesan</button><div>Pesan gagal dimuat: ' + esc(e.message) + "</div></div>";
    const backBtn = col.querySelector('[data-role="mobileBackToList"]');
    if (backBtn) {
      backBtn.addEventListener("click", () => {
        if (col.parentElement) col.parentElement.classList.remove("has-open");
        const lc = $(listColId) || col.parentElement?.querySelector(".list-col");
        if (lc) { try { lc.scrollIntoView({ behavior: "smooth", block: "start" }); } catch {} }
      });
    }
  }
}

async function openMessage(id){
  state.selected = id;
  markMsgRead(state.address, id); store.read = state.read;
  renderList();
  renderAllList();
  renderTitle();
  await renderMessageIntoColumn($("readCol"), "listCol", state.address, id, {
    isAll: false,
    showOpenInbox: false,
    onDeleted: () => {
      state.selected = null;
      if (state.allSelected === id) { state.allSelected = null; state.allSelectedAddr = ""; renderAllEmptyRead(); }
      renderEmptyRead(); renderList(); renderAllList(); renderTitle();
    },
  });
}

/* ---------- All Inbox (unified mix inbox across all user addresses) ---------- */
let _allInboxReqSeq = 0;
async function loadAllInbox(opts = {}){
  const silent = !!(opts && opts.silent);
  const reqSeq = ++_allInboxReqSeq;
  try {
    const j = await api("/api/my/messages?limit=300");
    if (!state.me || reqSeq !== _allInboxReqSeq) return;
    const next = j.messages || [];
    let readChanged = false;
    for (const m of next) {
      if (m.read_at && !isMsgRead(m.inbox, m.id)) { markMsgRead(m.inbox, m.id); readChanged = true; }
    }
    if (readChanged) store.read = state.read;
    if (!state.allSeen) { state.allSeen = new Set(); state.allSeenReady = false; }
    const allKey = (m) => `${String(m.inbox || "").toLowerCase()}\0${m.id}`;
    const fresh = next.filter((m) => !state.allSeen.has(allKey(m)));
    state.allSeen = new Set(next.map(allKey));
    const hadInitial = state.allSeenReady;
    state.allSeenReady = true;
    if (hadInitial && fresh.length && state.view === "all") {
      nsPlay();
      fireDesktopNotify(fresh[0]);
      if (nsPrefs().autoOtp) {
        const autoCode = extractOtp(fresh[0].subject, fresh[0].snippet || "", "");
        if (autoCode && navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(autoCode).then(() => {
            toast("OTP otomatis disalin: " + autoCode);
          }).catch(() => {});
        }
      }
    }
    state.allMessages = next;
    state.allTotal = Number.isFinite(j.total) ? j.total : next.length;
    renderAllAddrFilter();
    renderAllList();
    if (state.view === "all") {
      renderTitle();
      renderAllEmptyRead();
    }
  } catch (e) {
    if (!state.me || reqSeq !== _allInboxReqSeq) return;
    if (!silent) toast("Gagal memuat All Inbox: " + e.message, true);
  }
}

function renderAllAddrFilter(){
  const sel = $("allAddrFilter");
  const chip = $("allInboxCountChip");
  const addrs = state.addressList || [];
  if (chip) chip.textContent = addrs.length + " alamat aktif";
  if (!sel) return;
  const counts = new Map();
  for (const m of state.allMessages || []) {
    const a = (m.inbox || "").toLowerCase();
    counts.set(a, (counts.get(a) || 0) + 1);
  }
  const favSet = new Set(addrs.filter((a) => !!a.favorite).map((a) => a.address.toLowerCase()));
  const allKnown = new Map();
  for (const a of addrs) allKnown.set(a.address.toLowerCase(), a.note || "");
  for (const m of state.allMessages || []) {
    const a = (m.inbox || "").toLowerCase();
    if (a && !allKnown.has(a)) allKnown.set(a, m.inbox_note || "");
  }
  const prev = state.allAddrFilter || "";
  const optsHtml = ['<option value="">Semua alamat terdaftar (' + (state.allMessages || []).length + ')</option>']
    .concat([...allKnown.entries()].sort((a, b) => {
      const favDiff = (favSet.has(b[0]) ? 1 : 0) - (favSet.has(a[0]) ? 1 : 0);
      if (favDiff !== 0) return favDiff;
      return (counts.get(b[0]) || 0) - (counts.get(a[0]) || 0);
    }).map(([addr, note]) => {
      const cnt = counts.get(addr) || 0;
      const prefix = favSet.has(addr) ? "★ " : "";
      const lbl = prefix + addr + (note ? " · " + note : "") + " (" + cnt + ")";
      return `<option value="${escAttr(addr)}">${esc(lbl)}</option>`;
    }));
  sel.innerHTML = optsHtml.join("");
  if (prev && allKnown.has(prev)) sel.value = prev;
  else { sel.value = ""; state.allAddrFilter = ""; }
}

function visibleAllMessages(){
  let rows = state.allMessages || [];
  if (state.allAddrFilter) {
    rows = rows.filter((m) => (m.inbox || "").toLowerCase() === state.allAddrFilter);
  }
  if (state.allFilter === "unread") {
    rows = rows.filter((m) => !isMsgRead(m.inbox, m.id));
  } else if (state.allFilter === "primary" || state.allFilter === "promo" || state.allFilter === "spam") {
    rows = rows.filter((m) => (m.category || "primary") === state.allFilter);
  }
  const q = (state.allQuery || "").trim().toLowerCase();
  if (q) {
    rows = rows.filter((m) =>
      (m.from_addr || "").toLowerCase().includes(q) ||
      (m.from_name || "").toLowerCase().includes(q) ||
      (m.subject || "").toLowerCase().includes(q) ||
      (m.inbox || "").toLowerCase().includes(q) ||
      (m.inbox_note || "").toLowerCase().includes(q));
  }
  return rows;
}

function renderAllList(){
  const all = state.allMessages || [];
  const totalCount = Math.max(all.length, state.allTotal || 0);
  if ($("navAllCount")) $("navAllCount").textContent = String(totalCount);
  const list = $("allMsgList");
  if (!list) return;
  const rows = visibleAllMessages();
  if ($("allListCount")) $("allListCount").textContent = t("msg_count", { n: rows.length });
  const unread = all.filter((m) => !isMsgRead(m.inbox, m.id)).length;
  const promoCnt = all.filter((m) => m.category === "promo").length;
  const spamCnt = all.filter((m) => m.category === "spam").length;
  if ($("allTabPromo")) $("allTabPromo").textContent = promoCnt ? t("tab.promo") + " " + promoCnt : t("tab.promo");
  if ($("allTabSpam")) $("allTabSpam").textContent = spamCnt ? "Spam " + spamCnt : "Spam";
  if ($("allTabUnread")) $("allTabUnread").textContent = unread ? t("tab.unread") + " " + unread : t("tab.unread");
  if ($("allMarkAllReadBtn")) $("allMarkAllReadBtn").hidden = unread === 0;

  if (!rows.length){
    list.innerHTML = '<li><div class="empty-box" style="margin:12px 0">' +
      (all.length ? "Tidak ada pesan yang cocok dengan filter." : "Belum ada email masuk di alamat mana pun.") +
      "</div></li>";
    return;
  }
  list.innerHTML = rows.map((m) => {
    const isUnread = !isMsgRead(m.inbox, m.id);
    const who = m.from_name || m.from_addr || "Pengirim tidak dikenal";
    const otp = extractOtp(m.subject, m.snippet || "", "");
    const catChip = m.category === "spam"
      ? '<span class="cat-chip is-spam">Spam</span>'
      : (m.category === "promo" ? '<span class="cat-chip is-promo">Promosi</span>' : "");
    const otpBadge = otp
      ? `<span class="otp-chip" role="button" tabindex="0" data-copy-otp="${escAttr(otp)}" title="Klik untuk salin kode OTP ${escAttr(otp)}">OTP ${esc(otp)}</span>`
      : "";
    const noteChip = m.inbox_note ? `<span class="all-note-chip">${esc(m.inbox_note)}</span>` : "";
    const isSel = state.allSelected === m.id && (state.allSelectedAddr || "").toLowerCase() === (m.inbox || "").toLowerCase();
    return `<li>
      <button class="msg-row${isUnread ? " unread" : ""}" data-all-id="${escAttr(m.id)}" data-all-addr="${escAttr(m.inbox)}" aria-selected="${isSel}">
        <span class="from-line">
          ${isUnread ? '<span class="unread-dot" aria-hidden="true"></span>' : ""}
          <span class="who">${esc(who)}</span>
        </span>
        <span class="when">${fmtTime(m.received_at)}</span>
        <span class="all-to-line">
          <span class="all-to-chip" title="Masuk ke ${escAttr(m.inbox)}">ke: ${esc(m.inbox)}</span>
          ${noteChip}
        </span>
        <span class="subj">${esc(m.subject || "(tanpa subjek)")}${catChip}${otpBadge}</span>
      </button></li>`;
  }).join("");

  list.querySelectorAll("[data-copy-otp]").forEach((chip) => {
    const copyCode = async (ev) => {
      ev.stopPropagation();
      ev.preventDefault();
      const code = chip.dataset.copyOtp;
      try {
        await navigator.clipboard.writeText(code);
        flashCopied(chip);
        toast(t("copied_otp") + code);
      } catch {
        toast("OTP: " + code);
      }
    };
    chip.addEventListener("click", copyCode);
    chip.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter" || ev.key === " ") copyCode(ev);
    });
  });
  list.querySelectorAll("[data-all-id]").forEach((b) =>
    b.addEventListener("click", () => openAllMessage(b.dataset.allAddr, b.dataset.allId)));
}

async function openAllMessage(address, id){
  state.allSelected = id;
  state.allSelectedAddr = address;
  markMsgRead(address, id); store.read = state.read;
  renderAllList();
  renderList();
  renderTitle();
  await renderMessageIntoColumn($("allReadCol"), "allListCol", address, id, {
    isAll: true,
    showOpenInbox: true,
    onDeleted: () => {
      state.allSelected = null;
      state.allSelectedAddr = "";
      if (state.selected === id) { state.selected = null; renderEmptyRead(); }
      renderAllEmptyRead(); renderAllList(); renderList(); renderTitle();
    },
  });
}

function renderAllEmptyRead(){
  if (state.allSelected) return;
  const col = $("allReadCol");
  if (!col) return;
  if (col.parentElement) col.parentElement.classList.remove("has-open");
  const total = Math.max((state.allMessages || []).length, state.allTotal || 0);
  const unread = (state.allMessages || []).filter((m) => !isMsgRead(m.inbox, m.id)).length;
  col.innerHTML = `
    <div class="read-empty">
      <h2>Belum ada pesan dibuka</h2>
      <p>Semua email yang masuk ke seluruh alamat terdaftar Anda berkumpul di sini secara real-time.</p>
      <dl class="kv">
        <dt>alamat aktif</dt><dd>${(state.addressList || []).length}</dd>
        <dt>total pesan</dt><dd>${total}</dd>
        <dt>belum dibaca</dt><dd>${unread}</dd>
      </dl>
    </div>`;
}
function pickTab(on, off){
  $(on).setAttribute("aria-selected","true");
  $(off).setAttribute("aria-selected","false");
}

function renderEmptyRead(){
  if (state.selected) return;
  const col = $("readCol");
  if (!col) return;
  if (col.parentElement) col.parentElement.classList.remove("has-open");
  const live = state.expires > Date.now() || state.pinned;
  const leftText = state.pinned ? "disimpan permanen" : (live ? fmtLeft(state.expires - Date.now()) : "kedaluwarsa");
  col.innerHTML = `
    <div class="read-empty">
      <h2>Belum ada pesan dibuka</h2>
      <p>Pilih satu pesan di kolom kiri. Email yang masuk ke alamat aktif muncul di daftar itu dalam beberapa detik.</p>
      <dl class="kv">
        <dt>alamat</dt><dd class="mono">${esc(state.address || "belum ada")}</dd>
        <dt>domain</dt><dd class="mono">${esc((state.address || "").split("@")[1] || "belum ada")}</dd>
        <dt>pesan</dt><dd>${state.messages.length}</dd>
        <dt>sisa waktu</dt><dd>${state.address ? leftText : "belum ada"}</dd>
      </dl>
    </div>`;
}

/* ---------- users (staff) ---------- */
async function loadUsers(){
  if (!isStaff()) return;
  try {
    const j = await api("/api/admin/users");
    state.users = j.users || [];
    state.pending = (j.counts && j.counts.pending) || 0;
    $("navPending").textContent = String(state.pending);
    if (state.me && state.me.role === "owner") {
      try { const rr = await api("/api/admin/resets"); state.resetRequests = rr.requests || []; } catch { state.resetRequests = []; }
    } else {
      state.resetRequests = [];
    }
    fillRoleOptions();
    renderUsers(); renderResetQueue();
    if (state.view === "users") renderTitle();
  } catch { /* diamkan */ }
}

function fillRoleOptions(){
  const sel = $("cuRole");
  if (!sel) return;
  const isOwner = state.me && state.me.role === "owner";
      sel.innerHTML = '<option value="member">member</option>'
        + (isOwner ? '<option value="vip">vip</option><option value="admin">admin</option>' : "");
}

async function createUser(){
  const msg = $("cuMsg"); msg.hidden = true;
  const btn = $("cuBtn"); btn.disabled = true;
  try {
    const j = await api("/api/admin/users", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({
        email: $("cuEmail").value,
        name: $("cuName").value,
        password: $("cuPass").value,
        role: $("cuRole").value
      })
    });
    showMsg(msg, "Akun dibuat: " + j.user.email + " (" + j.user.role + ").", "ok");
    $("cuEmail").value = ""; $("cuName").value = ""; $("cuPass").value = "";
    await loadUsers();
  } catch (e){
    const map = {
      email_taken: "Email sudah terdaftar.",
      invalid_email: "Format email tidak valid.",
      password_too_short: "Kata sandi minimal " + (e.min || 8) + " karakter.",
      owner_required_for_role: "Hanya owner yang bisa membuat akun VIP atau admin.",
      owner_required_for_admin: "Hanya owner yang bisa membuat akun VIP atau admin."
    };
    showMsg(msg, map[e.code] || ("Gagal membuat akun: " + e.message), "err");
  } finally { btn.disabled = false; }
}

function renderUsers(){
  const wrap = $("userTable");
  if (!wrap) return;
  let rows = state.users;
  if (state.userFilter === "pending") rows = rows.filter((u) => u.status === "pending");
  if (state.userFilter === "approved") rows = rows.filter((u) => u.status === "approved");
  $("uCount").textContent = rows.length + " akun";

  if (!rows.length){
    wrap.innerHTML = '<div class="empty-box" style="margin-top:12px">Tidak ada akun pada filter ini.</div>';
    return;
  }
  const RANK = RANK_OF;
  const myRank = RANK[state.me.role] || 0;
  const isOwner = state.me.role === "owner";

  wrap.innerHTML = rows.map((u) => {
    const statusLabel = u.status === "pending" ? "Menunggu" : u.status === "rejected" ? "Ditolak" : u.status === "suspended" ? "Ditangguhkan" : "";
    const statusCls = u.status === "pending" ? "wait" : "no";
    const statusBadge = statusLabel ? `<span class="chip ${statusCls}">${statusLabel}</span>` : "";
    const mine = (RANK[u.role] || 0) < myRank;
    const self = u.id === state.me.id;
    const head = `<span class="em"><span class="em-top"><span class="em-mail">${esc(u.email)}</span>${statusBadge}</span><small>${esc(u.name || "tanpa nama")} · daftar ${fmtDate(u.created_at)}</small></span>
      <span class="urow-role">${roleBadge(u.role)}</span>`;

    if (self || !mine) {
      return `<div class="urow">${head}<span class="acts">${self ? '<span class="status">akun Anda</span>' : '<span class="status">—</span>'}</span></div>`;
    }

    const items = [];
    if (u.status !== "approved") items.push(`<button class="menu-item" data-act="approve" data-id="${escAttr(u.id)}">Setujui</button>`);
    if (u.status === "approved") items.push(`<button class="menu-item" data-act="suspend" data-id="${escAttr(u.id)}">Tangguhkan</button>`);
    if (u.status !== "rejected") items.push(`<button class="menu-item" data-act="reject" data-id="${escAttr(u.id)}">Tolak</button>`);
    if (isOwner) {
      items.push(`<button class="menu-item" data-reset="${escAttr(u.id)}">Tautan reset</button>`);
      if (u.role !== "vip") items.push(`<button class="menu-item" data-act="vip" data-id="${escAttr(u.id)}">Jadikan VIP</button>`);
      if (u.role !== "admin") items.push(`<button class="menu-item" data-act="promote" data-id="${escAttr(u.id)}">Jadikan admin</button>`);
      if (u.role !== "member") items.push(`<button class="menu-item" data-act="demote" data-id="${escAttr(u.id)}">Jadikan member</button>`);
    }
    items.push(`<button class="menu-item danger" data-deluser="${escAttr(u.id)}" data-email="${escAttr(u.email)}">Hapus akun</button>`);

    return `<div class="urow">${head}
      <span class="acts">
        <button class="btn btn-sm" data-uibox="${escAttr(u.id)}">Inbox</button>
        <details class="rowmenu"><summary class="btn btn-sm">Aksi</summary>
          <div class="menu-pop">${items.join("")}</div>
        </details>
      </span>
    </div>`;
  }).join("");

  const closeMenus = () => wrap.querySelectorAll("details.rowmenu[open]").forEach((d) => d.removeAttribute("open"));

  wrap.querySelectorAll("[data-act]").forEach((b) => {
    b.addEventListener("click", () => { closeMenus(); userAction(b.dataset.id, b.dataset.act); });
  });
  wrap.querySelectorAll("[data-reset]").forEach((b) => {
    b.addEventListener("click", () => { closeMenus(); adminReset(b.dataset.reset); });
  });
  wrap.querySelectorAll("[data-deluser]").forEach((b) => {
    b.addEventListener("click", async () => {
      closeMenus();
      if (!confirm("Hapus akun " + b.dataset.email + "? Semua inbox dan datanya ikut terhapus.")) return;
      try {
        await api("/api/admin/users/" + encodeURIComponent(b.dataset.deluser), { method: "DELETE" });
        toast("Akun dihapus: " + b.dataset.email);
        await loadUsers();
      } catch (e){
        const map = {
          cannot_delete_self: "Tidak bisa menghapus akun sendiri.",
          cannot_delete_owner: "Akun owner tidak bisa dihapus.",
          not_permitted: "Tidak punya izin menghapus akun ini."
        };
        toast(map[e.code] || ("Gagal: " + e.message), true);
      }
    });
  });

  wrap.querySelectorAll("[data-uibox]").forEach((b) => {
    b.addEventListener("click", () => {
      const u = (state.users || []).find((x) => x.id === b.dataset.uibox);
      if (u) openUserInbox(u);
    });
  });
}

async function adminReset(id){
  try {
    const j = await api("/api/admin/users/" + encodeURIComponent(id) + "/reset", { method: "POST" });
    state.lastReset = j;
    renderResetQueue();
    try { await navigator.clipboard.writeText(j.link); toast("Tautan reset disalin untuk " + j.email); }
    catch { toast("Tautan reset dibuat untuk " + j.email); }
  } catch (e){ toast("Gagal membuat tautan: " + e.message, true); }
}

function renderResetQueue(){
  const wrap = $("resetQueue");
  if (!wrap) return;
  const reqs = state.resetRequests || [];
  const last = state.lastReset;
  if (!reqs.length && !last){ wrap.innerHTML = ""; return; }
  let html = '<div class="panel" style="margin-top:24px">';
  if (last){
    html += `<h2 class="panel-title">Tautan reset terakhir</h2>
      <div class="drow" style="grid-template-columns:1fr auto">
        <span class="em">${esc(last.email)}<small class="mono" style="display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(last.link)}</small></span>
        <button class="btn btn-sm act" data-copy-link="${escAttr(last.link)}">Salin tautan</button>
      </div>`;
  }
  if (reqs.length){
    html += `<h2 class="panel-title" style="margin-top:18px">Permintaan lupa sandi (${reqs.length})</h2>` +
      reqs.map((r) => `<div class="drow">
        <span class="name">${esc(r.email)}</span>
        <span class="status">${esc(r.name || "tanpa nama")}</span>
        <span class="def">${fmtDate(r.created_at)}</span>
        <button class="btn btn-sm act" data-req-reset="${escAttr(r.user_id)}">Buat tautan</button>
      </div>`).join("");
  }
  html += "</div>";
  wrap.innerHTML = html;
  wrap.querySelectorAll("[data-req-reset]").forEach((b) =>
    b.addEventListener("click", () => adminReset(b.dataset.reqReset)));
  wrap.querySelectorAll("[data-copy-link]").forEach((b) =>
    b.addEventListener("click", async () => {
      try { await navigator.clipboard.writeText(b.dataset.copyLink); toast("Tautan disalin"); }
      catch { toast("Gagal menyalin, salin manual.", true); }
    }));
}
async function userAction(id, act){
  const map = {
    approve: { status: "approved" },
    reject: { status: "rejected" },
    suspend: { status: "suspended" },
    promote: { role: "admin" },
    vip: { role: "vip" },
    demote: { role: "member" }
  };
  try {
    await api("/api/admin/users/" + encodeURIComponent(id), {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(map[act])
    });
    toast("Akun diperbarui.");
    await loadUsers();
  } catch (e){
    toast("Gagal: " + e.message, true);
  }
}

/* ---------- title / render ---------- */
function renderTitle(){
  const v = state.view;
  if (v === "all"){
    $("pageTitle").textContent = "All Inbox";
    const shown = (state.allMessages || []).length;
    const total = Math.max(shown, state.allTotal || 0);
    const unread = (state.allMessages || []).filter((m) => !isMsgRead(m.inbox, m.id)).length;
    const parts = [t("msg_count", { n: total }) + " · " + (state.addressList || []).length];
    if (total > shown) parts.push("top " + shown);
    if (unread) parts.push(t("unread_count", { n: unread }));
    $("pageSub").textContent = parts.join(" · ");
    return;
  }
  if (v === "addresses"){ $("pageTitle").textContent = t("title_addresses"); $("pageSub").textContent = (state.addressList || []).length + " " + t("title_addresses").toLowerCase(); return; }
  if (v === "matrix"){
    $("pageTitle").textContent = "Account Matrix";
    const cnt = state.mxTotalAll || (state.matrixList || []).length;
    $("pageSub").textContent = cnt + " · Identity, Live 2FA TOTP & Email OTP";
    return;
  }
  if (v === "account"){ $("pageTitle").textContent = t("title_account"); $("pageSub").innerHTML = esc(state.me ? state.me.email : "") + ' ' + (state.me ? roleBadge(state.me.role) : ""); return; }
  if (v === "audit"){ $("pageTitle").textContent = t("title_log"); $("pageSub").textContent = (state.audit || []).length + ""; return; }
  if (v === "dashboard"){ $("pageTitle").textContent = t("title_overview"); $("pageSub").textContent = "14d stats"; return; }
  if (v === "domains"){
    $("pageTitle").textContent = t("title_domains");
    $("pageSub").textContent = state.domains.length + " " + t("title_domains").toLowerCase();
    return;
  }
  if (v === "users"){
    $("pageTitle").textContent = t("title_users");
    $("pageSub").textContent = state.pending
      ? state.pending + " pending"
      : "";
    return;
  }
  $("pageTitle").textContent = "Inbox";
  if (!state.address){
    $("pageSub").textContent = t("setup.title");
    return;
  }
  const n = state.messages.length;
  const unread = state.messages.filter((m) => !isMsgRead(state.address, m.id)).length;
  const left = state.expires - Date.now();
  const parts = [t("msg_count", { n })];
  if (unread) parts.push(t("unread_count", { n: unread }));
  parts.push(state.pinned ? t("permanent_saved") : (left > 0 ? t("expires_in", { t: fmtLeft(left) }) : t("addr_expired")));
  $("pageSub").textContent = parts.join(" · ");
}

function render(){
  // satu sumber kebenaran: alamat dianggap ada kalau belum kedaluwarsa atau di-pin permanen
  const live = !!state.address && (state.expires > Date.now() || state.pinned);
  if (state.address && !live){
    state.address = ""; store.address = ""; state.pinned = false; store.pinned = false;
    state.expires = 0; store.expires = 0;
    state.messages = []; state.selected = null;
  }
  const hasAddr = !!state.address;
  $("setupBox").hidden = hasAddr;
  if ($("setupTtlWrap")) $("setupTtlWrap").hidden = !canPickTtl();
  syncTtlOptions($("setupTtl"));
  if ($("ttlInfo")) {
    const r = state.me ? state.me.role : "member";
    $("ttlInfo").textContent = r === "member" ? "7 hari" : r === "vip" ? "bebas (maks 90 hari)" : r === "admin" ? "bebas (maks 90 hari)" : "bebas (maks 365 hari)";
  }
  $("addressStrip").hidden = !hasAddr;
  $("inboxBody").hidden = !hasAddr;
  $("addrText").textContent = state.address || "—";
  if ($("addrNoteChip")) {
    $("addrNoteChip").textContent = state.note || "";
    $("addrNoteChip").hidden = !hasAddr || !state.note;
  }
  $("copyTop").hidden = true;
  renderAddrSwitcher();
  tick(); renderTitle(); renderList(); renderEmptyRead();
}

function tick(){
  if (!state.me || !$("appShell")) return;
  if ($("ttlInfo") && state.me){
    const r = state.me.role;
    $("ttlInfo").textContent = r === "member" ? "7 hari" : r === "vip" ? "bebas (maks 90 hari)" : r === "admin" ? "bebas (maks 90 hari)" : "bebas (maks 365 hari)";
  }
  const left = state.expires - Date.now();
  const live = state.address && (left > 0 || state.pinned);
  const text = state.pinned ? "disimpan permanen" : (left > 0 ? fmtLeft(left) : "kedaluwarsa");
  if ($("ttlInline")) $("ttlInline").textContent = state.pinned ? "disimpan permanen" : (left > 0 ? "sisa " + text : "kedaluwarsa");
  if ($("ttlK")) {
    $("ttlK").textContent = state.address || "Belum ada alamat aktif";
    $("ttlK").title = state.address || "";
  }
  if ($("ttlV")) $("ttlV").textContent = !state.address ? "—" : (state.pinned ? "Disimpan permanen" : (left > 0 ? "sisa " + fmtLeft(left) : "Kedaluwarsa"));
  if ($("addrDomain") && state.address) $("addrDomain").textContent = state.address.split("@")[1] || "—";
  if (state.view === "matrix") tickMatrixTotp();
}

let toastTimer = null;
function toast(msg, bad){
  let el = $("toast");
  if (!el){
    el = document.createElement("div");
    el.id = "toast";
    el.className = "toast-el";
    el.setAttribute("role", "status");
    el.setAttribute("aria-live", "polite");
    document.body.appendChild(el);
  }
  el.classList.toggle("is-bad", !!bad);
  el.textContent = msg; el.style.display = "block";
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.style.display = "none"; }, 3200);
}

const VIEWS = ["inbox", "all", "addresses", "matrix", "domains", "account", "users", "audit", "dashboard"];

function route(){
  if (!state.me || !$("appShell")) return;
  const h = location.hash.replace(/^#\/?/, "") || "inbox";
  state.view = VIEWS.includes(h) ? h : "inbox";
  if ((state.view === "users" || state.view === "audit" || state.view === "dashboard") && !isStaff()) state.view = "inbox";

  $("inboxView").hidden = state.view !== "inbox";
  if ($("allInboxView")) $("allInboxView").hidden = state.view !== "all";
  $("addressesView").hidden = state.view !== "addresses";
  if ($("matrixView")) $("matrixView").hidden = state.view !== "matrix";
  $("domainsView").hidden = state.view !== "domains";
  $("accountView").hidden = state.view !== "account";
  $("usersView").hidden = state.view !== "users";
  $("auditView").hidden = state.view !== "audit";
  if ($("dashboardView")) $("dashboardView").hidden = state.view !== "dashboard";

  document.querySelectorAll("[data-nav]").forEach((a) =>
    a.setAttribute("aria-current", a.dataset.nav === state.view ? "page" : "false"));

  const ta = document.querySelector(".title-actions");
  if (ta) ta.hidden = state.view !== "inbox";

  if (state.view === "all") {
    state.allAddrFilter = "";
    clearTimeout(sseReconnectTimer);
    if (evtSource) { try { evtSource.close(); } catch {} evtSource = null; }
    setSseLive(false);
    loadAllInbox();
    connectAllSSE();
  } else {
    disconnectAllSSE();
    if (state.view === "inbox" && state.address && !evtSource) connectSSE();
  }
  if (state.view === "addresses") loadAddresses();
  if (state.view === "matrix") loadMatrix();
  if (state.view === "domains") { loadDomains(); loadAdminDomains(); }
  if (state.view === "account") { loadKeys(); loadTOTP(); loadPasskeys(); loadTelegramSettings(); nsInit(); loadSessions(); }
  else { clearTotpSetupState(); }
  if (state.view === "users") loadUsers();
  if (state.view === "audit") loadAudit();
  if (state.view === "dashboard") loadDashboard();
  if (state.view !== "addresses") { if ($("bulkBar")) $("bulkBar").hidden = true; if (state.sel) state.sel.clear(); }

  if ($("searchInput")) {
    $("searchInput").value = state.view === "all" ? (state.allQuery || "") : (state.query || "");
    $("searchInput").placeholder = state.view === "all" ? "Cari pengirim, subjek, atau alamat tujuan" : "Cari pengirim atau subjek";
  }

  renderTitle();
  closeNav();
}

/* ---------- alamat saya ---------- */
let _addrReqSeq = 0;
async function loadAddresses(){
  const reqSeq = ++_addrReqSeq;
  try {
    const j = await api("/api/my/inboxes");
    if (!state.me || reqSeq !== _addrReqSeq) return;
    state.addressList = j.inboxes || [];
  } catch {
    if (!state.me || reqSeq !== _addrReqSeq) return;
  }
  $("navAddr").textContent = String((state.addressList || []).length);
  renderAddresses();
  renderAddrSwitcher();
  renderAllAddrFilter();
  if (state.view === "addresses" || state.view === "all") renderTitle();
}

const PIN_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 17v5"/><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/></svg>';
const PIN_SVG_FILLED = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M16 2H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1v3.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h5v5a1 1 0 0 0 2 0v-5h5a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4z"/></svg>';

function renderAddrSwitcher(){
  const wrap = $("addrSwitchWrap"), list = $("addrSwitchList");
  if (!wrap || !list) return;
  const rows = [...(state.addressList || [])].sort((a, b) => (b.favorite ? 1 : 0) - (a.favorite ? 1 : 0));
  if (!state.address || rows.length <= 1) {
    wrap.hidden = true;
    wrap.removeAttribute("open");
    return;
  }
  wrap.hidden = false;
  list.innerHTML = rows.map((a) => {
    const cur = a.address === state.address;
    return `<button type="button" class="menu-item addr-switch-item" data-switch-addr="${escAttr(a.address)}" data-current="${cur}">
      <span class="asi-main">
        <span class="asi-addr">${a.favorite ? `<span class="asi-pin" title="Dipin">${PIN_SVG_FILLED}</span>` : ""}${esc(a.address)}</span>
        ${a.note ? `<span class="asi-note">${esc(a.note)}</span>` : ""}
      </span>
      <span class="chip${cur ? " ok" : ""}">${a.messages || 0}</span>
    </button>`;
  }).join("");
  list.querySelectorAll("[data-switch-addr]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetAddr = btn.dataset.switchAddr;
      wrap.removeAttribute("open");
      if (!targetAddr || targetAddr === state.address) return;
      const item = (state.addressList || []).find((x) => x.address === targetAddr) || {};
      state.address = targetAddr;
      state.expires = item.expires_at || (Date.now() + 86400_000);
      state.pinned = !!item.pinned;
      state.note = item.note || null;
      state.persona = null; state.fixedPassword = null;
      state.messages = []; state.selected = null; state.seen = null; state.seenReady = false;
      store.address = state.address; store.expires = state.expires; store.pinned = state.pinned;
      render(); loadInbox(); connectSSE();
      toast("Beralih ke: " + targetAddr);
    });
  });
}

function renderAddresses(){
  const wrap = $("addressRows");
  if (!wrap) return;
  const all = state.addressList || [];
  const favCount = all.filter((a) => !!a.favorite).length;
  if ($("addrPinCount")) $("addrPinCount").textContent = String(favCount);
  const pf = $("addrPinFilter");
  if (pf) {
    pf.classList.toggle("active", !!state.addrPinOnly);
    pf.setAttribute("aria-pressed", state.addrPinOnly ? "true" : "false");
  }
  const q = (state.addrQuery || "").trim().toLowerCase();
  const baseRows = state.addrPinOnly ? all.filter((a) => !!a.favorite) : all;
  const filtered = q ? baseRows.filter((a) =>
    a.address.toLowerCase().includes(q) ||
    (a.note || "").toLowerCase().includes(q)
  ) : baseRows;
  const rows = [...filtered].sort((a, b) => (b.favorite ? 1 : 0) - (a.favorite ? 1 : 0));
  const bb = $("bulkBar");
  if (bb) bb.hidden = !(state.sel && state.sel.size);
  if (!rows.length){
    wrap.innerHTML = '<div class="empty-box" style="margin-top:12px">' +
      (state.addrPinOnly && !q ? "Belum ada alamat yang dipin. Klik ikon pin di sebelah kanan alamat favoritmu." : (q ? "Tidak ada alamat yang cocok." : "Belum ada alamat aktif.")) + "</div>";
    const se = $("selAll");
    if (se) { se.checked = false; se.indeterminate = false; }
    if ($("addrPager")) $("addrPager").hidden = true;
    return;
  }
  const PAGE_SIZE = 15;
  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  state.addrPage = Math.min(Math.max(1, state.addrPage || 1), totalPages);
  const start = (state.addrPage - 1) * PAGE_SIZE;
  const pageRows = rows.slice(start, start + PAGE_SIZE);
  wrap.innerHTML = pageRows.map((a) => {
    const left = a.expires_at - Date.now();
    const expTxt = left > 0 ? "sisa " + fmtLeft(left) : "kedaluwarsa";
    const live = state.address === a.address;
    const pinned = !!a.pinned;
    const fav = !!a.favorite;
    const checked = state.sel && state.sel.has(a.address);
    const noteBadge = a.note ? `<span class="chip note-chip" title="${escAttr(a.note)}">${esc(a.note)}</span>` : "";
    return `<div class="aitem${live ? " live" : ""}${fav ? " pinned" : ""}">
      <span class="sel"><input type="checkbox" data-sel="${escAttr(a.address)}"${checked ? " checked" : ""} aria-label="Pilih ${escAttr(a.address)}"></span>
      <span class="addr">
        <button type="button" class="addr-open" data-open="${escAttr(a.address)}" title="Klik untuk membuka inbox ${escAttr(a.address)}">
          ${fav ? `<span class="pin-ico" title="Alamat dipin" aria-hidden="true">${PIN_SVG_FILLED}</span>` : ""}
          <span class="addr-txt">${esc(a.address)}</span>
          ${noteBadge}
        </button>
      </span>
      <span class="meta">
        <span class="chip">${a.messages} pesan</span>
        <span class="chip ${pinned || left > 0 ? "ok" : "no"}">${pinned ? "disimpan permanen" : expTxt}</span>
      </span>
      <span class="acts">
        <button type="button" class="btn btn-sm pin-btn${fav ? " active" : ""}" data-fav="${escAttr(a.address)}" data-faved="${fav ? 1 : 0}" title="${fav ? "Lepas pin alamat" : "Pin alamat favorit (tampil paling atas)"}" aria-label="${fav ? "Lepas pin " : "Pin "}${escAttr(a.address)}" aria-pressed="${fav ? "true" : "false"}">${fav ? PIN_SVG_FILLED : PIN_SVG}</button>
        <details class="rowmenu">
          <summary class="btn btn-sm more-btn" title="Menu aksi" aria-label="Menu aksi">⋯</summary>
          <div class="menu-pop">
            <button type="button" class="menu-item" data-copy="${escAttr(a.address)}">Salin alamat</button>
            <button type="button" class="menu-item" data-open-mx="${escAttr(a.address)}">Buka di Account Matrix</button>
            <button type="button" class="menu-item" data-note="${escAttr(a.address)}" data-cur-note="${escAttr(a.note || "")}">Label / catatan</button>
            <button type="button" class="menu-item" data-fav="${escAttr(a.address)}" data-faved="${fav ? 1 : 0}">${fav ? "Lepas pin favorit" : "Pin favorit"}</button>
            <button type="button" class="menu-item" data-extend="${escAttr(a.address)}">Perpanjang masa aktif</button>
            <button type="button" class="menu-item" data-pin="${escAttr(a.address)}" data-pinned="${pinned ? 1 : 0}">${pinned ? "Lepas simpanan permanen" : "Simpan permanen"}</button>
            <button type="button" class="menu-item" data-qr="${escAttr(a.address)}">Kode QR</button>
            <button type="button" class="menu-item" data-export="${escAttr(a.address)}">Ekspor pesan</button>
            <button type="button" class="menu-item" data-wh="${escAttr(a.address)}">Webhook</button>
            ${isStaff() ? `<button type="button" class="menu-item" data-log="${escAttr(a.address)}">Log email masuk</button>` : ""}
            <button type="button" class="menu-item danger" data-del="${escAttr(a.address)}">Hapus alamat</button>
          </div>
        </details>
      </span>
    </div>`;
  }).join("");

  const selAll = $("selAll");
  const syncSelAll = () => {
    if (!selAll) return;
    const addrs = pageRows.map((a) => a.address);
    const n = addrs.filter((a) => state.sel && state.sel.has(a)).length;
    selAll.checked = n > 0 && n === addrs.length;
    selAll.indeterminate = n > 0 && n < addrs.length;
  };
  if (selAll) {
    selAll.onchange = () => {
      const addrs = pageRows.map((a) => a.address);
      if (selAll.checked) addrs.forEach((a) => state.sel.add(a));
      else addrs.forEach((a) => state.sel.delete(a));
      wrap.querySelectorAll("[data-sel]").forEach((cb) => { cb.checked = selAll.checked; });
      syncBulkBar();
      syncSelAll();
    };
    syncSelAll();
  }

  const pager = $("addrPager");
  if (pager) {
    if (rows.length <= PAGE_SIZE) {
      pager.hidden = true;
      pager.innerHTML = "";
    } else {
      pager.hidden = false;
      const pagesHtml = [];
      for (let p = 1; p <= totalPages; p++) {
        pagesHtml.push(`<button type="button" class="btn btn-sm pager-btn${p === state.addrPage ? " active" : ""}" data-addr-page="${p}"${p === state.addrPage ? ' aria-current="page"' : ""}>${p}</button>`);
      }
      pager.innerHTML = `<span class="pager-info">Menampilkan ${start + 1}–${start + pageRows.length} dari ${rows.length} alamat</span>` +
        `<div class="pager-btns">` +
          `<button type="button" class="btn btn-sm" data-addr-page="${state.addrPage - 1}"${state.addrPage <= 1 ? " disabled" : ""}>Sebelumnya</button>` +
          pagesHtml.join("") +
          `<button type="button" class="btn btn-sm" data-addr-page="${state.addrPage + 1}"${state.addrPage >= totalPages ? " disabled" : ""}>Berikutnya</button>` +
        `</div>`;
      pager.querySelectorAll("[data-addr-page]").forEach((btn) =>
        btn.addEventListener("click", () => {
          const next = Number(btn.dataset.addrPage);
          if (!Number.isFinite(next) || next < 1 || next > totalPages || next === state.addrPage) return;
          state.addrPage = next;
          renderAddresses();
          const v = $("addressesView");
          if (v) v.scrollIntoView({ behavior: "smooth", block: "start" });
        }));
    }
  }

  wrap.querySelectorAll(".rowmenu .menu-item").forEach((m) =>
    m.addEventListener("click", () => { const d = m.closest("details"); if (d) d.removeAttribute("open"); }));

  wrap.querySelectorAll("[data-open]").forEach((b) =>
    b.addEventListener("click", () => {
      const item = (state.addressList || []).find((x) => x.address === b.dataset.open) || {};
      state.address = b.dataset.open;
      state.expires = item.expires_at || (Date.now() + 86400_000);
      state.pinned = !!item.pinned;
      state.note = item.note || null;
      state.persona = null; state.fixedPassword = null;
      state.messages = []; state.selected = null; state.seen = null; state.seenReady = false;
      store.address = state.address; store.expires = state.expires; store.pinned = state.pinned;
      location.hash = "#/inbox";
      render(); loadInbox(); connectSSE();
    }));
  wrap.querySelectorAll("[data-copy]").forEach((b) =>
    b.addEventListener("click", async () => {
      try { await navigator.clipboard.writeText(b.dataset.copy); toast("Alamat disalin"); }
      catch { toast("Gagal menyalin", true); }
    }));
  wrap.querySelectorAll("[data-open-mx]").forEach((b) =>
    b.addEventListener("click", () => jumpToMatrixForAddress(b.dataset.openMx)));
  wrap.querySelectorAll("[data-note]").forEach((b) =>
    b.addEventListener("click", () => openNoteDialog(b.dataset.note, b.dataset.curNote || "")));
  wrap.querySelectorAll("[data-sel]").forEach((b) =>
    b.addEventListener("change", () => {
      if (b.checked) state.sel.add(b.dataset.sel); else state.sel.delete(b.dataset.sel);
      syncBulkBar();
      syncSelAll();
    }));
  wrap.querySelectorAll("[data-qr]").forEach((b) =>
    b.addEventListener("click", () => openQr(b.dataset.qr)));
  wrap.querySelectorAll("[data-export]").forEach((b) =>
    b.addEventListener("click", () => openExport(b.dataset.export)));
  wrap.querySelectorAll("[data-wh]").forEach((b) =>
    b.addEventListener("click", () => openWebhook(b.dataset.wh)));
  wrap.querySelectorAll("[data-fav]").forEach((b) =>
    b.addEventListener("click", async () => {
      if (b.disabled) return;
      const addr = b.dataset.fav;
      const next = b.dataset.faved !== "1";
      b.disabled = true;
      try {
        await api("/api/inbox/" + encodeURIComponent(addr), {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ favorite: next })
        });
        if (next) state.addrPage = 1;
        toast(next ? "Alamat dipin ke atas" : "Pin alamat dilepas");
        await loadAddresses();
      } catch (e){
        toast("Gagal: " + e.message, true);
      } finally {
        b.disabled = false;
      }
    }));
  wrap.querySelectorAll("[data-pin]").forEach((b) =>
    b.addEventListener("click", async () => {
      if (b.disabled) return;
      const addr = b.dataset.pin;
      const next = b.dataset.pinned !== "1";
      if (!next && !confirm("Lepas simpanan permanen untuk " + addr + "? Alamat akan diberi masa aktif baru dan dapat kedaluwarsa otomatis setelahnya.")) return;
      b.disabled = true;
      try {
        const j = await api("/api/inbox/" + encodeURIComponent(addr), {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ pinned: next })
        });
        if (state.address === addr) {
          state.pinned = next;
          store.pinned = next;
          if (j && j.expires_at) {
            state.expires = j.expires_at;
            store.expires = j.expires_at;
          }
          tick(); renderTitle();
        }
        toast(next ? "Alamat disimpan permanen" : "Penyimpanan permanen dilepas");
        await loadAddresses();
      } catch (e){
        const msg = e.code === "pin_requires_vip" ? "Fitur simpan permanen khusus VIP ke atas." : e.message;
        toast("Gagal: " + msg, true);
      } finally {
        b.disabled = false;
      }
    }));
  wrap.querySelectorAll("[data-log]").forEach((b) =>
    b.addEventListener("click", () => openInboxLog(b.dataset.log)));
  wrap.querySelectorAll("[data-extend]").forEach((b) =>
    b.addEventListener("click", () => openTtlDialog(b.dataset.extend)));
  wrap.querySelectorAll("[data-del]").forEach((b) =>
    b.addEventListener("click", async () => {
      const delAddr = b.dataset.del;
      if (!confirm("Hapus inbox " + delAddr + " beserta semua pesannya?")) return;
      try {
        await api("/api/inbox/" + encodeURIComponent(delAddr), { method: "DELETE" });
        toast("Inbox dihapus");
        if (state.sel) { state.sel.delete(delAddr); syncBulkBar(); }
        const delLower = delAddr.toLowerCase();
        const beforeAll = (state.allMessages || []).length;
        state.allMessages = (state.allMessages || []).filter((m) => (m.inbox || "").toLowerCase() !== delLower);
        const removedAll = beforeAll - state.allMessages.length;
        if (removedAll > 0 && state.allTotal > 0) state.allTotal = Math.max(0, state.allTotal - removedAll);
        if ((state.allSelectedAddr || "").toLowerCase() === delLower) { state.allSelected = null; state.allSelectedAddr = ""; }
        if (state.address === delAddr) {
          state.address = ""; store.address = ""; state.expires = 0; store.expires = 0;
          state.pinned = false; store.pinned = false; state.note = null; state.persona = null; state.fixedPassword = null;
          state.messages = []; state.selected = null; state.seen = null; state.seenReady = false;
          clearTimeout(sseReconnectTimer);
          if (evtSource) { try { evtSource.close(); } catch {} evtSource = null; }
          setSseLive(false);
          render();
        }
        renderAllList(); renderAllEmptyRead();
        loadAddresses();
        loadMatrix({ silent: true });
      } catch (e){ toast("Gagal: " + e.message, true); }
    }));
}

function jumpToMatrixForAddress(address){
  if (!address) return;
  state.mxPage = 1;
  state.mxQuery = address;
  state.mxStatus = "all";
  if ($("mxSearch")) $("mxSearch").value = address;
  location.hash = "#/matrix";
  route();
  renderMatrix();
  toast("Menampilkan " + address + " di Account Matrix");
}

/* ---------- AccountMatrix (#/matrix) ---------- */
function stampMatrixTotpExpiry(list, fetchedAt = Date.now()){
  for (const acc of list || []) {
    acc._totp_expires_at = (acc && acc.totp_rem && acc.totp_rem > 0)
      ? (fetchedAt + acc.totp_rem * 1000 + 400)
      : 0;
  }
  return list;
}
async function tickMatrixTotp(){
  const wrap = $("matrixRows");
  if (!wrap) return;
  const nowMs = Date.now();
  const pills = wrap.querySelectorAll("[data-mx-totp-id]");
  let needRefresh = false;
  for (const p of pills) {
    const exp = Number(p.dataset.mxTotpExp || 0);
    if (!exp) continue;
    const rem = Math.max(0, Math.ceil((exp - nowMs) / 1000));
    if (nowMs >= exp) needRefresh = true;
    const rEl = p.querySelector(".rem");
    if (rEl) rEl.textContent = rem + "s";
    p.classList.toggle("low", rem <= 6);
  }
  if (needRefresh && state.view === "matrix" && !_mxAbort && Date.now() - (tickMatrixTotp._last || 0) >= 3000) {
    tickMatrixTotp._last = Date.now();
    loadMatrix({ silent: true });
  }
}

let _mxReqSeq = 0;
let _mxAbort = null;
async function loadMatrix(opts = {}){
  const reqSeq = ++_mxReqSeq;
  if (_mxAbort) {
    try { _mxAbort.abort(); } catch {}
  }
  const ac = typeof AbortController !== "undefined" ? new AbortController() : null;
  _mxAbort = ac;
  try {
    const qs = new URLSearchParams({
      page: String(state.mxPage || 1),
      limit: "50",
      status: state.mxStatus || "all",
      q: (state.mxQuery || "").trim(),
    });
    const j = await api("/api/matrix?" + qs.toString(), ac ? { signal: ac.signal } : {});
    if (!state.me || reqSeq !== _mxReqSeq) return;
    const nextList = stampMatrixTotpExpiry(j.accounts || [], Date.now());
    state.mxTotal = Number.isFinite(j.total) ? j.total : nextList.length;
    state.mxTotalAll = Number.isFinite(j.total_all) ? j.total_all : state.mxTotal;
    state.mxPages = Number.isFinite(j.pages) ? j.pages : 1;
    state.mxPage = Number.isFinite(j.page) ? j.page : 1;
    state.mxCounts = j.counts || null;
    if (!state.mxSeenOtps) {
      state.mxSeenOtps = new Map();
      state.mxSeenReady = false;
    }
    const freshOtps = [];
    for (const acc of nextList) {
      const prevOtp = state.mxSeenOtps.get(acc.id) || null;
      if (state.mxSeenReady && acc.email_otp && acc.email_otp !== prevOtp) {
        freshOtps.push(acc);
      }
      state.mxSeenOtps.set(acc.id, acc.email_otp || null);
    }
    state.mxSeenReady = true;
    state.matrixList = nextList;
    if (!opts.silent && j.auto_synced && j.auto_synced > 0) {
      toast("Auto-Sync: " + j.auto_synced + " akun terdeteksi otomatis dari inbox");
    }
    if (freshOtps.length > 0) {
      const top = freshOtps[0];
      nsPlay();
      if (nsPrefs().autoOtp || state.view === "matrix") {
        try { await navigator.clipboard.writeText(top.email_otp); } catch {}
        toast("OTP Baru (" + top.service + ") disalin: " + top.email_otp);
      } else {
        toast("OTP Baru (" + top.service + "): " + top.email_otp);
      }
    }
  } catch (e) {
    if (e && e.name === "AbortError") return;
    if (reqSeq !== _mxReqSeq) return;
    if (!state.matrixList) state.matrixList = [];
  } finally {
    if (_mxAbort === ac) _mxAbort = null;
  }
  if (reqSeq !== _mxReqSeq) return;
  if ($("navMatrix")) $("navMatrix").textContent = String(state.mxTotalAll || (state.matrixList || []).length);
  renderMatrix();
  if (state.view === "matrix") renderTitle();
}

async function syncMatrixNow(){
  const btn = $("mxSyncBtn");
  if (btn) btn.disabled = true;
  try {
    const j = await api("/api/matrix/sync", { method: "POST" });
    state.mxPage = 1;
    await loadMatrix({ silent: true });
    if (j.added > 0) {
      toast(j.added + " akun baru ditemukan otomatis dari inbox");
    } else {
      toast("Semua akun dari inbox sudah tersinkron (" + (state.mxTotalAll || (state.matrixList || []).length) + " akun)");
    }
  } catch (e) {
    toast("Gagal sinkronisasi: " + e.message, true);
  } finally {
    if (btn) btn.disabled = false;
  }
}

function mxStatusBadge(a){
  const st = a.status || "active";
  let remTxt = "";
  let isExpiring = false;
  if (a.expires_at) {
    const left = a.expires_at - Date.now();
    remTxt = left > 0 ? " · sisa " + fmtLeft(left) : " · expired";
    if (st !== "burned" && left <= 48 * 3600_000) isExpiring = true;
  }
  const labels = { active: "Active", trial: "Trial", cooldown: "Cooldown", burned: "Burned" };
  const label = labels[st] || "Active";
  const txt = st === "burned" ? label : label + remTxt;
  return `<button type="button" class="mx-st-btn" data-mx-cycle-st="${escAttr(a.id)}" title="Klik untuk mengganti status akun (Active -> Trial -> Cooldown -> Burned)"><span class="mx-st-chip is-${escAttr(st)}${isExpiring ? " is-expiring" : ""}"><i class="st-dot"></i>${esc(txt)}</span></button>`;
}

function renderMatrixFilterPills(all){
  const bar = $("mxFilterPills");
  if (!bar) return;
  const cur = state.mxStatus || "all";
  const c = state.mxCounts || {};
  const otpCnt = c.otp !== undefined ? c.otp : all.filter((a) => !!(a.email_otp || a.totp_code)).length;
  const expCnt = c.expiring !== undefined ? c.expiring : all.filter((a) => a.status !== "burned" && a.expires_at && a.expires_at <= Date.now() + 48 * 3600_000).length;
  const actCnt = c.active !== undefined ? c.active : all.filter((a) => (a.status || "active") === "active").length;
  const triCnt = c.trial !== undefined ? c.trial : all.filter((a) => a.status === "trial").length;
  const cooCnt = c.cooldown !== undefined ? c.cooldown : all.filter((a) => a.status === "cooldown").length;
  const burCnt = c.burned !== undefined ? c.burned : all.filter((a) => a.status === "burned").length;
  const allCnt = c.all !== undefined ? c.all : all.length;
  const items = [
    ["all", t("mx.filter_all"), allCnt, ""],
    ["otp", t("mx.filter_otp"), otpCnt, "otp"],
    ["expiring", getLang() === "en" ? "Expiring" : "Segera habis", expCnt, "trial"],
    ["active", "Active", actCnt, "active"],
    ["trial", "Trial", triCnt, "trial"],
    ["cooldown", "Cooldown", cooCnt, "cooldown"],
    ["burned", "Burned", burCnt, "burned"],
  ];
  bar.innerHTML = items.map(([val, lbl, cnt, dot]) =>
    `<button type="button" class="mx-fpill" data-mx-filter="${escAttr(val)}" aria-pressed="${cur === val}">${dot ? `<i class="st-dot is-${dot}"></i>` : ""}${esc(lbl)} <span class="n">${cnt}</span></button>`
  ).join("");
  bar.querySelectorAll("[data-mx-filter]").forEach((btn) =>
    btn.addEventListener("click", () => {
      state.mxStatus = btn.dataset.mxFilter;
      state.mxPage = 1;
      state.mxSel.clear();
      syncMxBulkBar();
      loadMatrix({ silent: true });
    }));
}

function syncMxBulkBar(){
  const bar = $("mxBulkBar");
  const cnt = state.mxSel ? state.mxSel.size : 0;
  if (bar) bar.hidden = cnt === 0;
  if ($("mxBulkCount")) $("mxBulkCount").textContent = cnt + (getLang() === "en" ? " selected" : " dipilih");
  const all = $("mxSelAll");
  const rows = state.matrixList || [];
  if (all) all.checked = rows.length > 0 && rows.every((a) => state.mxSel.has(a.id));
}

async function runMatrixBulk(action, status){
  const ids = [...(state.mxSel || [])];
  if (!ids.length) return;
  if (action === "delete" && !confirm(`Arsipkan/hapus ${ids.length} akun terpilih dari Account Matrix?`)) return;
  try {
    const j = await api("/api/matrix/bulk", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ids, action, status }),
    });
    state.mxSel.clear();
    syncMxBulkBar();
    toast((j.affected || ids.length) + " akun diperbarui");
    await loadMatrix({ silent: true });
  } catch (e) {
    toast("Gagal bulk action: " + e.message, true);
  }
}

function renderMatrixPager(){
  const pager = $("mxPager");
  if (!pager) return;
  const total = state.mxTotal || 0;
  const pages = state.mxPages || 1;
  const page = Math.min(pages, Math.max(1, state.mxPage || 1));
  if (pages <= 1 && total <= 50) {
    pager.hidden = true;
    pager.innerHTML = "";
    return;
  }
  const limit = 50;
  const start = total ? (page - 1) * limit + 1 : 0;
  const end = Math.min(total, page * limit);
  const btns = [];
  btns.push(`<button type="button" class="btn btn-sm pager-btn" data-mx-page="${page - 1}"${page <= 1 ? " disabled" : ""}>&lsaquo;</button>`);
  const win = 2;
  const from = Math.max(1, page - win);
  const to = Math.min(pages, page + win);
  if (from > 1) btns.push(`<button type="button" class="btn btn-sm pager-btn" data-mx-page="1">1</button>${from > 2 ? '<span class="muted">…</span>' : ""}`);
  for (let i = from; i <= to; i++) {
    btns.push(`<button type="button" class="btn btn-sm pager-btn${i === page ? " active" : ""}" data-mx-page="${i}">${i}</button>`);
  }
  if (to < pages) btns.push(`${to < pages - 1 ? '<span class="muted">…</span>' : ""}<button type="button" class="btn btn-sm pager-btn" data-mx-page="${pages}">${pages}</button>`);
  btns.push(`<button type="button" class="btn btn-sm pager-btn" data-mx-page="${page + 1}"${page >= pages ? " disabled" : ""}>&rsaquo;</button>`);
  pager.innerHTML = `<span class="pager-info">${start}–${end} / ${total}</span><div class="pager-btns">${btns.join("")}</div>`;
  pager.hidden = false;
  pager.querySelectorAll("[data-mx-page]").forEach((b) =>
    b.addEventListener("click", () => {
      const p = Number(b.dataset.mxPage);
      if (!Number.isFinite(p) || p < 1 || p > pages || p === page) return;
      state.mxPage = p;
      state.mxSel.clear();
      syncMxBulkBar();
      loadMatrix({ silent: true });
    }));
}

function renderMatrix(){
  const wrap = $("matrixRows");
  if (!wrap) return;
  const rows = state.matrixList || [];
  renderMatrixFilterPills(rows);
  renderMatrixPager();
  syncMxBulkBar();
  const q = (state.mxQuery || "").trim().toLowerCase();
  const sf = state.mxStatus || "all";
  if (!rows.length) {
    wrap.innerHTML = '<div class="empty-box" style="margin:16px">' +
      (q || sf !== "all" ? esc(t("mx.empty_filter")) : esc(t("mx.empty_list"))) +
      "</div>";
    return;
  }
  const icRefresh = '<svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M2.5 8a5.5 5.5 0 0 1 9.4-3.9M13.5 8a5.5 5.5 0 0 1-9.4 3.9" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/><path d="M12.2 2.2v2.4H9.8M3.8 13.8v-2.4h2.4" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const icKey = '<svg width="11" height="11" viewBox="0 0 16 16" fill="none" aria-hidden="true"><circle cx="5.5" cy="8" r="2.8" stroke="currentColor" stroke-width="1.4"/><path d="M8.3 8H14M12 8v2.2" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>';
  const icUser = '<svg width="11" height="11" viewBox="0 0 16 16" fill="none" aria-hidden="true"><circle cx="8" cy="5.5" r="2.3" stroke="currentColor" stroke-width="1.35"/><path d="M3.5 13c.6-2.2 2.1-3.3 4.5-3.3s3.9 1.1 4.5 3.3" stroke="currentColor" stroke-width="1.35" stroke-linecap="round"/></svg>';
  const icLink = '<svg width="11" height="11" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M6.5 9.5 9.5 6.5M6 4.5H4.5a3 3 0 0 0 0 6H6M10 4.5h1.5a3 3 0 0 1 0 6H10" stroke="currentColor" stroke-width="1.35" stroke-linecap="round"/></svg>';
  wrap.innerHTML = rows.map((a) => {
    const totpExp = a._totp_expires_at || (a.totp_rem ? (Date.now() + a.totp_rem * 1000 + 400) : 0);
    const totpRem = totpExp ? Math.max(0, Math.ceil((totpExp - Date.now()) / 1000)) : (a.totp_rem || 30);
    const totpFmt = a.totp_code ? (a.totp_code.slice(0, 3) + " " + a.totp_code.slice(3)) : "—";
    const totpCell = (a.has_totp || a.totp_code)
      ? `<button type="button" class="mx-totp-pill${totpRem <= 6 ? " low" : ""}" data-mx-totp-id="${escAttr(a.id)}" data-mx-totp-exp="${totpExp}" data-mx-totp-code="${escAttr(a.totp_code || "")}" title="Klik untuk menyalin kode 2FA TOTP">
           <span class="code">${esc(totpFmt)}</span>
           <span class="rem">${totpRem}s</span>
         </button>`
      : `<button type="button" class="mx-mini-btn" data-mx-edit="${escAttr(a.id)}" title="Tambah 2FA TOTP Secret">+ 2FA</button>`;

    let otpCellHtml = "";
    if (a.email_otp) {
      otpCellHtml += `<button type="button" class="mx-otp-pill" data-mx-copy-val="${escAttr(a.email_otp)}" data-mx-copy-lbl="Kode OTP Email" title="Klik untuk salin OTP dari: ${escAttr(a.latest_subject || "")}">${icKey} ${esc(a.email_otp)}</button>`;
    }
    if (a.magic_link && /^https?:\/\//i.test(a.magic_link)) {
      otpCellHtml += `<a class="mx-link-pill" href="${escAttr(a.magic_link)}" target="_blank" rel="noopener noreferrer" title="Buka link verifikasi dari: ${escAttr(a.latest_subject || "")}">${icLink} Link</a>`;
    }
    if (!a.email_otp && !a.magic_link) {
      otpCellHtml += `<span class="mx-otp-empty">${a.message_count ? (a.message_count + " email") : esc(t("mx.no_otp"))}</span>`;
    }
    otpCellHtml += `<button type="button" class="mx-pull-btn" data-mx-pull="${escAttr(a.id)}" title="Tarik OTP &amp; cek email terbaru" aria-label="Tarik OTP">${icRefresh}</button>`;

    const pwBtnHtml = (a.has_password || a.password)
      ? `<button type="button" class="mx-mini-btn" data-mx-copy-secret="${escAttr(a.id)}" data-mx-secret-field="password" data-mx-copy-lbl="Password" title="Klik untuk salin password">${icKey} ${esc(t("mx.pw_btn"))}</button>`
      : `<button type="button" class="mx-mini-btn" data-mx-gen-pw="${escAttr(a.id)}" title="Generate &amp; salin password kuat 18-karakter">${esc(t("mx.add_pw_btn"))}</button>`;

    return `<div class="mx-row" data-mx-id="${escAttr(a.id)}">
      <div class="mx-svc">
        <div class="mx-svc-top">
          <input type="checkbox" class="mx-row-chk" data-mx-chk="${escAttr(a.id)}"${state.mxSel && state.mxSel.has(a.id) ? " checked" : ""} aria-label="Pilih ${escAttr(a.service)}">
          <span class="mx-svc-name">${esc(a.service)}</span>
          ${a.tag ? `<span class="chip note-chip">${esc(a.tag)}</span>` : ""}
        </div>
        <div>${mxStatusBadge(a)}</div>
        ${a.opsec_note ? `<div class="mx-opsec" title="${escAttr(a.opsec_note)}">${esc(a.opsec_note)}</div>` : ""}
      </div>

      <div class="mx-id">
        <div class="mx-addr-line">
          <button type="button" class="mx-copy-addr" data-mx-copy-val="${escAttr(a.address)}" data-mx-copy-lbl="Email" title="Klik untuk salin email">${esc(a.address)}</button>
        </div>
        <div class="mx-cred-line">
          <button type="button" class="mx-mini-btn" data-mx-open-inbox="${escAttr(a.address)}" title="Buka inbox email ini">Inbox (${a.message_count || 0})</button>
          ${a.username ? `<button type="button" class="mx-mini-btn" data-mx-copy-val="${escAttr(a.username)}" data-mx-copy-lbl="Username" title="Klik untuk salin username">${icUser} ${esc(a.username)}</button>` : ""}
          ${pwBtnHtml}
          ${(a.has_api_key || a.api_key) ? `<button type="button" class="mx-mini-btn" data-mx-copy-secret="${escAttr(a.id)}" data-mx-secret-field="api_key" data-mx-copy-lbl="API Key" title="Klik untuk salin API Key / Token">API Key</button>` : ""}
        </div>
      </div>

      <div class="mx-totp-cell">${totpCell}</div>
      <div class="mx-otp-cell">${otpCellHtml}</div>

      <div class="acts">
        <details class="rowmenu">
          <summary class="btn btn-sm more-btn" title="Menu Akun" aria-label="Menu Akun">⋯</summary>
          <div class="menu-pop">
            <button type="button" class="menu-item" data-mx-edit="${escAttr(a.id)}">Detail &amp; Vault (Edit)</button>
            <button type="button" class="menu-item" data-mx-gen-pw="${escAttr(a.id)}">${(a.has_password || a.password) ? "Regenerate Password Baru" : "Generate Password 18-Char"}</button>
            <button type="button" class="menu-item" data-mx-pull="${escAttr(a.id)}">Tarik OTP Email Terbaru</button>
            <button type="button" class="menu-item" data-mx-open-inbox="${escAttr(a.address)}">Buka Inbox Email</button>
            <button type="button" class="menu-item danger" data-mx-del="${escAttr(a.id)}" data-mx-addr="${escAttr(a.address)}">Sembunyikan / Hapus dari Matrix</button>
          </div>
        </details>
      </div>
    </div>`;
  }).join("");

  wrap.querySelectorAll("[data-mx-copy-val]").forEach((b) =>
    b.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(b.dataset.mxCopyVal);
        flashCopied(b);
        toast((b.dataset.mxCopyLbl || "Teks") + " disalin");
      } catch { toast("Gagal menyalin", true); }
    }));

  wrap.querySelectorAll("[data-mx-copy-secret]").forEach((b) =>
    b.addEventListener("click", async () => {
      const id = b.dataset.mxCopySecret;
      const field = b.dataset.mxSecretField;
      if (!id || !field) return;
      b.disabled = true;
      try {
        const j = await api("/api/matrix/" + encodeURIComponent(id) + "/secrets");
        const val = j && j[field];
        if (!val) { toast((b.dataset.mxCopyLbl || "Rahasia") + " kosong", true); return; }
        await navigator.clipboard.writeText(val);
        flashCopied(b);
        toast((b.dataset.mxCopyLbl || "Teks") + " disalin");
      } catch (e) { toast("Gagal mengambil rahasia: " + e.message, true); }
      finally { b.disabled = false; }
    }));

  wrap.querySelectorAll("[data-mx-totp-id]").forEach((b) =>
    b.addEventListener("click", async () => {
      let code = b.dataset.mxTotpCode || "";
      const exp = Number(b.dataset.mxTotpExp || 0);
      if (!code || (exp > 0 && Date.now() >= exp)) {
        try {
          const j = await api("/api/matrix/" + encodeURIComponent(b.dataset.mxTotpId) + "/otp");
          if (j && j.totp_code) code = j.totp_code;
        } catch {}
      }
      if (!code) return;
      try {
        await navigator.clipboard.writeText(code);
        flashCopied(b);
        toast("Kode 2FA TOTP disalin: " + code);
      } catch { toast("Gagal menyalin", true); }
    }));

  wrap.querySelectorAll("[data-mx-gen-pw]").forEach((b) =>
    b.addEventListener("click", () => genMatrixPasswordQuick(b.dataset.mxGenPw)));

  wrap.querySelectorAll("[data-mx-cycle-st]").forEach((b) =>
    b.addEventListener("click", () => cycleMatrixStatus(b.dataset.mxCycleSt)));

  wrap.querySelectorAll("[data-mx-open-inbox]").forEach((b) =>
    b.addEventListener("click", () => {
      const addr = b.dataset.mxOpenInbox;
      const item = (state.addressList || []).find((x) => x.address === addr) || {};
      state.address = addr;
      state.expires = item.expires_at || (Date.now() + 14 * 86400_000);
      state.pinned  = item.pinned !== undefined ? !!item.pinned : true;
      state.note    = item.note || null;
      state.persona = null; state.fixedPassword = null;
      state.messages = []; state.selected = null; state.seen = null; state.seenReady = false;
      store.address = state.address; store.expires = state.expires; store.pinned = state.pinned;
      location.hash = "#/inbox";
      render(); loadInbox(); connectSSE();
    }));

  wrap.querySelectorAll("[data-mx-pull]").forEach((b) =>
    b.addEventListener("click", () => pullMatrixOtp(b.dataset.mxPull)));

  wrap.querySelectorAll("[data-mx-edit]").forEach((b) =>
    b.addEventListener("click", () => openMatrixEditDlg(b.dataset.mxEdit)));

  wrap.querySelectorAll("[data-mx-del]").forEach((b) =>
    b.addEventListener("click", async () => {
      if (!confirm("Hapus/sembunyikan akun " + b.dataset.mxAddr + " dari Account Matrix? (Akun tidak akan muncul lagi saat Auto-Sync)")) return;
      try {
        await api("/api/matrix/" + encodeURIComponent(b.dataset.mxDel), { method: "DELETE" });
        toast("Akun dihapus dari Matrix");
        loadMatrix();
      } catch (e) { toast("Gagal: " + e.message, true); }
    }));

  wrap.querySelectorAll("[data-mx-chk]").forEach((cb) =>
    cb.addEventListener("change", () => {
      const id = cb.dataset.mxChk;
      if (cb.checked) state.mxSel.add(id); else state.mxSel.delete(id);
      syncMxBulkBar();
    }));

  tickMatrixTotp();
}

async function genMatrixPasswordQuick(id){
  try {
    const j = await api("/api/matrix/" + encodeURIComponent(id), {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ password: "__GENERATE__" })
    });
    const acc = j.account;
    const idx = (state.matrixList || []).findIndex((x) => x.id === id);
    if (idx >= 0 && acc) {
      stampMatrixTotpExpiry([acc], Date.now());
      state.matrixList[idx] = acc;
      renderMatrix();
    }
    const genPw = j.generated_password || (acc && acc.password);
    if (genPw) {
      try { await navigator.clipboard.writeText(genPw); } catch {}
      toast(t("mx.pw_copied"));
    }
  } catch (e) {
    toast("Gagal membuat password: " + e.message, true);
  }
}

async function cycleMatrixStatus(id){
  const order = ["active", "trial", "cooldown", "burned"];
  const a = (state.matrixList || []).find((x) => x.id === id);
  if (!a) return;
  const next = order[(order.indexOf(a.status || "active") + 1) % order.length];
  try {
    const j = await api("/api/matrix/" + encodeURIComponent(id), {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ status: next })
    });
    if (j.account) {
      Object.assign(a, j.account);
      stampMatrixTotpExpiry([a], Date.now());
      renderMatrix();
      toast("Status " + a.service + " → " + next.toUpperCase());
    }
  } catch (e) {
    toast("Gagal mengubah status: " + e.message, true);
  }
}

async function exportMatrixVault(fmt){
  let rows = [];
  try {
    const j = await api("/api/matrix/export");
    rows = j.accounts || [];
  } catch (e) {
    toast("Gagal ekspor vault: " + e.message, true);
    return;
  }
  if (!rows.length) { toast("Belum ada akun untuk diekspor", true); return; }
  const stamp = new Date().toISOString().slice(0, 10);
  if (fmt === "csv") {
    const escCsv = (v) => {
      let s = String(v ?? "");
      if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
      return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    };
    const header = ["name", "login_uri", "login_username", "login_password", "login_totp", "notes", "email", "tag", "status", "api_key", "recovery_codes"];
    const lines = [header.join(",")].concat(rows.map((a) => [
      a.service + (a.tag ? " (" + a.tag + ")" : ""),
      a.service,
      a.username || a.address,
      a.password || "",
      a.totp_secret || "",
      a.opsec_note || "",
      a.address || "",
      a.tag || "",
      a.status || "active",
      a.api_key || "",
      a.recovery_codes || ""
    ].map(escCsv).join(",")));
    const blob = new Blob(["\uFEFF" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `account-matrix-vault-${stamp}.csv`;
    document.body.appendChild(link); link.click(); link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast("Vault CSV berhasil diunduh (" + rows.length + " akun)");
    return;
  }
  const payload = {
    exported_at: new Date().toISOString(),
    total_accounts: rows.length,
    accounts: rows
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `account-matrix-vault-${stamp}.json`;
  document.body.appendChild(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  toast("Vault JSON berhasil diunduh (" + rows.length + " akun)");
}

async function spawnMatrixAccount(presetService, presetDays){
  if (spawnMatrixAccount._busy) return;
  spawnMatrixAccount._busy = true;
  const msg = $("mxSpawnMsg");
  if (msg) msg.hidden = true;
  const isPreset = typeof presetService === "string" && presetService.length > 0;
  const count = isPreset ? 1 : Math.max(1, Math.min(10, Number($("mxCount") ? $("mxCount").value : 1) || 1));
  const service = isPreset ? presetService : (($("mxService") && $("mxService").value || "").trim() || "Auto-Detect");
  const btn = $("mxSpawnBtn");
  const presetBtns = document.querySelectorAll("[data-mx-quick]");
  if (btn) btn.disabled = true;
  presetBtns.forEach((b) => { b.disabled = true; });
  const created = [];
  let lastInbox = null;
  let lastErr = null;
  try {
    const trialDays = (isPreset && presetDays !== undefined)
      ? Number(presetDays)
      : Number($("mxTrial") ? $("mxTrial").value : 0);
    const baseTag = ($("mxTag") && $("mxTag").value || "").trim();
    const baseDomain = $("mxDomain") ? $("mxDomain").value : "";
    const baseRegion = $("mxRegion") ? $("mxRegion").value : "random";
    const baseLocal = count === 1 ? ($("mxLocal") && $("mxLocal").value || "").trim() : "";
    const baseUser = count === 1 ? ($("mxUser") && $("mxUser").value || "").trim() : "";
    const basePass = ($("mxPass") && $("mxPass").value || "").trim();
    const baseTotp = count === 1 ? ($("mxTotp") && $("mxTotp").value || "").trim() : "";
    const baseOpsec = ($("mxOpsec") && $("mxOpsec").value || "").trim();

    for (let i = 0; i < count; i++) {
      try {
        const j = await api("/api/matrix", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            service,
            tag: baseTag,
            domain: baseDomain,
            region: baseRegion,
            local: baseLocal,
            trial_days: trialDays > 0 ? trialDays : null,
            status: trialDays > 0 ? "trial" : "active",
            username: baseUser,
            password: basePass,
            totp_secret: baseTotp,
            opsec_note: baseOpsec,
            auto_pin: true
          })
        });
        if (j.account) created.push(j.account);
        if (j.inbox) lastInbox = j.inbox;
      } catch (err) {
        lastErr = err;
        break;
      }
    }

    if (!created.length) {
      if (msg) showMsg(msg, "Gagal spawn akun: " + ((lastErr && lastErr.message) || "error"), "err");
      return;
    }

    for (const id of ["mxService", "mxTag", "mxLocal", "mxUser", "mxPass", "mxTotp", "mxOpsec"]) {
      if ($(id)) $(id).value = "";
    }
    if ($("mxCount")) $("mxCount").value = "1";

    const acc = created[created.length - 1];
    const batchLines = created.map((a) => a.address + (a.password ? ":" + a.password : "")).join("\n");
    state._lastBatchText = batchLines;

    if (created.length > 1) {
      if ($("mxBatchTitle")) $("mxBatchTitle").textContent = `${created.length} akun ${acc.service} dibuat`;
      if ($("mxBatchPre")) $("mxBatchPre").textContent = batchLines;
      if ($("mxBatchOut")) $("mxBatchOut").hidden = false;
      try { await navigator.clipboard.writeText(batchLines); } catch {}
      toast(`Batch ${created.length} akun ${acc.service} dibuat & disalin (email:password)`);
    } else {
      state._lastBatchText = "";
      if ($("mxBatchPre")) $("mxBatchPre").textContent = "";
      if ($("mxBatchOut")) $("mxBatchOut").hidden = true;
      try { await navigator.clipboard.writeText(acc.address); } catch {}
      toast("Spawn " + acc.service + " sukses! Email disalin: " + acc.address);
    }
    if (lastErr && msg) {
      showMsg(msg, `Berhasil ${created.length}/${count} akun. Berhenti: ${lastErr.message}`, "err");
    }

    const isMember = state.me && state.me.role === "member";
    state.address = acc.address;
    state.expires = (lastInbox && lastInbox.expires_at) || (Date.now() + (isMember ? 7 : 14) * 86400_000);
    state.pinned  = lastInbox && lastInbox.pinned !== undefined ? !!lastInbox.pinned : !isMember;
    state.note    = acc.tag ? `${acc.service} (${acc.tag})` : acc.service;
    state.persona = null; state.fixedPassword = null;
    state.messages = []; state.selected = null; state.seen = null; state.seenReady = false;
    store.address = state.address; store.expires = state.expires; store.pinned = state.pinned;
    render();
    loadInbox();
    connectSSE();
    await loadMatrix();
    loadAddresses();
  } finally {
    spawnMatrixAccount._busy = false;
    if (btn) btn.disabled = false;
    presetBtns.forEach((b) => { b.disabled = false; });
  }
}

async function pullMatrixOtp(id){
  try {
    const j = await api("/api/matrix/" + encodeURIComponent(id) + "/otp");
    const idx = (state.matrixList || []).findIndex((x) => x.id === id);
    if (idx >= 0) {
      Object.assign(state.matrixList[idx], j);
      stampMatrixTotpExpiry([state.matrixList[idx]], Date.now());
      renderMatrix();
    }
    if (j.email_otp) {
      try { await navigator.clipboard.writeText(j.email_otp); } catch {}
      toast("OTP ditemukan & disalin: " + j.email_otp);
    } else if (j.magic_link) {
      toast("🔗 Link verifikasi ditemukan! Klik tombol Link di baris akun.");
    } else {
      toast("Belum ada kode OTP baru di inbox " + j.address);
    }
  } catch (e) {
    toast("Gagal menarik OTP: " + e.message, true);
  }
}

function clientGenStrongPass(len = 18){
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%^&*_-+=";
  const rnd = new Uint32Array(len);
  crypto.getRandomValues(rnd);
  return Array.from(rnd, (v) => chars[v % chars.length]).join("");
}

async function openMatrixEditDlg(id){
  const a = (state.matrixList || []).find((x) => x.id === id);
  const dlg = $("matrixEditDlg");
  if (!a || !dlg) return;
  dlg.dataset.mxId = a.id;
  $("mxeAddr").textContent = a.address;
  $("mxeService").value = a.service || "";
  $("mxeTag").value = a.tag || "";
  $("mxeUser").value = a.username || "";
  $("mxePass").value = "";
  $("mxeTotp").value = "";
  $("mxeApiKey").value = "";
  $("mxeRecovery").value = "";
  $("mxeOpsec").value = a.opsec_note || "";
  $("mxeStatus").value = a.status || "active";
  if ($("mxeTrial")) $("mxeTrial").value = "keep";
  if ($("mxeMsg")) $("mxeMsg").hidden = true;
  const saveBtn = $("mxeSave");
  if (saveBtn) saveBtn.disabled = true;
  dlg.showModal();
  try {
    const sec = await api("/api/matrix/" + encodeURIComponent(a.id) + "/secrets");
    if (dlg.dataset.mxId !== a.id) return;
    $("mxePass").value = sec.password || "";
    $("mxeTotp").value = sec.totp_secret || "";
    $("mxeApiKey").value = sec.api_key || "";
    $("mxeRecovery").value = sec.recovery_codes || "";
    if (saveBtn) saveBtn.disabled = false;
  } catch (e) {
    if ($("mxeMsg")) showMsg($("mxeMsg"), "Gagal memuat rahasia vault: " + e.message, "err");
  }
}

async function saveMatrixEdit(){
  const dlg = $("matrixEditDlg");
  if (!dlg || !dlg.dataset.mxId) return;
  const msg = $("mxeMsg");
  if (msg) msg.hidden = true;
  const payload = {
    service: $("mxeService").value,
    tag: $("mxeTag").value,
    username: $("mxeUser").value,
    password: $("mxePass").value,
    totp_secret: $("mxeTotp").value,
    api_key: $("mxeApiKey").value,
    recovery_codes: $("mxeRecovery").value,
    opsec_note: $("mxeOpsec").value,
    status: $("mxeStatus").value
  };
  const trVal = $("mxeTrial") ? $("mxeTrial").value : "keep";
  if (trVal !== "keep") {
    const td = Number(trVal);
    payload.trial_days = td > 0 ? td : 0;
    if (td > 0 && payload.status === "active") payload.status = "trial";
  }
  const saveBtn = $("mxeSave");
  if (saveBtn) saveBtn.disabled = true;
  try {
    await api("/api/matrix/" + encodeURIComponent(dlg.dataset.mxId), {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload)
    });
    dlg.close();
    toast("Vault akun diperbarui");
    loadMatrix({ silent: true });
    loadAddresses();
  } catch (e) {
    if (msg) showMsg(msg, "Gagal menyimpan: " + e.message, "err");
  } finally {
    if (saveBtn) saveBtn.disabled = false;
  }
}

let _ttlOnDone = null;
function openTtlDialog(address, onDone){
  const dlg = $("ttlDlg"); if (!dlg) return;
  const role = state.me ? state.me.role : "member";
  const fixed = role === "member" ? 604800 : 0;
  const maxDays = TTL_MAX_DAYS[role] || 365;
  _ttlOnDone = typeof onDone === "function" ? onDone : null;
  $("ttlAddr").textContent = address;
  dlg.dataset.addr = address;
  $("ttlPickWrap").hidden = !!fixed;
  syncTtlOptions($("ttlPick"));
  $("ttlHint").textContent = fixed
    ? "Peran Anda: masa aktif diperpanjang ke " + (fixed / 86400) + " hari dari sekarang."
    : "Pilih durasi baru (maks " + maxDays + " hari). Berlaku dari sekarang, tidak pernah memperpendek sisa waktu.";
  if (!fixed) $("ttlPick").value = "1209600";
  dlg.showModal();
}

function openNoteDialog(address, currentNote){
  const dlg = $("noteDlg"); if (!dlg) return;
  $("noteAddr").textContent = address;
  dlg.dataset.addr = address;
  $("noteInput").value = currentNote || "";
  dlg.showModal();
  setTimeout(() => $("noteInput").focus(), 30);
}

async function openInboxLog(address){
  const dlg = $("logDlg"); if (!dlg) return;
  $("logAddr").textContent = address;
  $("logRows").innerHTML = '<div class="empty-box">Memuat.</div>';
  dlg.showModal();
  try {
    const j = await api("/api/admin/log?limit=300&address=" + encodeURIComponent(address));
    const rows = j.log || [];
    $("logRows").innerHTML = rows.length
      ? rows.map((r) => `<div class="aitem" style="grid-template-columns:minmax(0,1fr) auto">
          <span class="addr">${esc(r.peer || "-")}${r.peer_name ? ' <span class="ttl">· ' + esc(r.peer_name) + "</span>" : ""}
            <br><span class="ttl">${esc(r.subject || "(tanpa subjek)")}</span></span>
          <span class="chip">${new Date(r.first_at).toLocaleString("id-ID")}</span>
        </div>`).join("")
      : '<div class="empty-box">Belum ada email masuk.</div>';
  } catch (e) {
    $("logRows").innerHTML = '<div class="empty-box">Gagal memuat: ' + esc(e.message) + '</div>';
  }
}

async function openUserInbox(user){
  const dlg = $("userInboxDlg");
  if (!dlg) return;
  $("uiTitle").textContent = "Inbox " + (user.email || "");
  $("uiSub").innerHTML = roleBadge(user.role) + ' <span class="status">' + esc(user.status || "") + "</span>";
  $("uiRows").innerHTML = '<div class="empty-box">Memuat…</div>';
  dlg.showModal();

  const paint = (rows) => {
    if (!rows.length){
      $("uiRows").innerHTML = '<div class="empty-box">Tidak ada alamat aktif.</div>';
      return;
    }
    $("uiRows").innerHTML = rows.map((a) => {
      const left = a.expires_at - Date.now();
      const isPinned = !!a.pinned;
      return '<div class="ui-row">'
        + '<span class="name" title="' + escAttr(a.address) + '">' + esc(a.address) + '</span>'
        + '<span class="status">' + a.messages + ' pesan</span>'
        + '<span class="def">' + (isPinned ? "permanen" : (left > 0 ? "sisa " + fmtLeft(left) : "kedaluwarsa")) + '</span>'
        + '<span class="act">'
        + '<button class="btn btn-sm" data-peek-box="' + escAttr(a.address) + '" data-exp="' + a.expires_at + '" data-pinned="' + (isPinned ? 1 : 0) + '">Buka</button>'
        + '<button class="btn btn-sm" data-pext="' + escAttr(a.address) + '">Perpanjang</button>'
        + '<button class="btn btn-sm" data-ppin="' + escAttr(a.address) + '" data-pinned="' + (isPinned ? 1 : 0) + '">' + (isPinned ? "Lepas permanen" : "Permanen") + '</button>'
        + '<button class="btn btn-sm danger" data-pdel="' + escAttr(a.address) + '">Hapus</button>'
        + '</span></div>';
    }).join("");

    $("uiRows").querySelectorAll("[data-peek-box]").forEach((b) =>
      b.addEventListener("click", () => {
        state.address = b.dataset.peekBox;
        state.expires = Number(b.dataset.exp) || 0;
        state.pinned = b.dataset.pinned === "1";
        state.persona = null; state.fixedPassword = null;
        state.messages = []; state.selected = null; state.seen = null; state.seenReady = false;
        store.address = state.address; store.expires = state.expires; store.pinned = state.pinned;
        dlg.close();
        location.hash = "#/inbox";
        render(); loadInbox(); connectSSE();
      }));

    $("uiRows").querySelectorAll("[data-pext]").forEach((b) =>
      b.addEventListener("click", () => openTtlDialog(b.dataset.pext, () => pull())));

    $("uiRows").querySelectorAll("[data-ppin]").forEach((b) =>
      b.addEventListener("click", async () => {
        const addr = b.dataset.ppin;
        const next = b.dataset.pinned !== "1";
        if (!next && !confirm("Lepas simpanan permanen untuk " + addr + "? Alamat akan diberi masa aktif baru dan dapat kedaluwarsa otomatis setelahnya.")) return;
        try {
          const j = await api("/api/inbox/" + encodeURIComponent(addr), {
            method: "PATCH",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ pinned: next })
          });
          if (state.address === addr) {
            state.pinned = next;
            store.pinned = next;
            if (j && j.expires_at) {
              state.expires = j.expires_at;
              store.expires = j.expires_at;
            }
            tick(); renderTitle();
          }
          toast(next ? "Alamat disimpan permanen" : "Penyimpanan permanen dilepas");
          await pull();
        } catch (e){ toast("Gagal: " + e.message, true); }
      }));

    $("uiRows").querySelectorAll("[data-pdel]").forEach((b) =>
      b.addEventListener("click", async () => {
        if (!confirm("Hapus inbox " + b.dataset.pdel + "?")) return;
        try {
          await api("/api/inbox/" + encodeURIComponent(b.dataset.pdel), { method: "DELETE" });
          toast("Inbox dihapus");
          await pull();
        } catch (e){ toast("Gagal: " + e.message, true); }
      }));
  };

  const pull = async () => {
    try {
      const j = await api("/api/admin/users/" + encodeURIComponent(user.id) + "/inboxes");
      paint(j.inboxes || []);
    } catch (e){
      $("uiRows").innerHTML = '<div class="empty-box">Gagal memuat: ' + esc(e.message) + "</div>";
    }
  };
  pull();
}

/* ---------- kunci API ---------- */
async function loadKeys(){
  try { const j = await api("/api/keys"); state.keys = j.keys || []; }
  catch { state.keys = []; }
  renderKeys();
}

function renderKeys(){
  const wrap = $("keyList");
  if (!wrap) return;
  const rows = state.keys || [];
  if (!rows.length){ wrap.innerHTML = '<div class="empty-box" style="margin-top:4px">Belum ada kunci.</div>'; return; }
  wrap.innerHTML = rows.map((k) => {
    const expired = Boolean(k.expires_at && k.expires_at <= Date.now());
    const active = !k.revoked_at && !expired;
    const expTxt = k.expires_at ? (" · exp " + fmtDate(k.expires_at)) : "";
    return `<div class="drow">
      <span class="name">${esc(k.prefix)}…</span>
      <span class="status">${esc(k.name || "kunci")}</span>
      <span class="def">${active ? ((k.last_used ? "dipakai " + fmtDate(k.last_used) : "belum dipakai") + esc(expTxt)) : (expired ? '<span class="chip no">kedaluwarsa</span>' : '<span class="chip no">dicabut</span>')}</span>
      <span class="act">${!k.revoked_at
        ? `<button class="btn btn-sm" data-revoke="${escAttr(k.id)}">Cabut</button>`
        : `<button class="btn btn-sm btn-quiet" data-delkey="${escAttr(k.id)}" title="Hapus riwayat kunci">Hapus</button>`}</span>
    </div>`;
  }).join("");
  wrap.querySelectorAll("[data-revoke]").forEach((b) =>
    b.addEventListener("click", async () => {
      try { await api("/api/keys/" + encodeURIComponent(b.dataset.revoke), { method: "DELETE" }); toast("Kunci dicabut"); loadKeys(); }
      catch (e){ toast("Gagal: " + e.message, true); }
    }));
  wrap.querySelectorAll("[data-delkey]").forEach((b) =>
    b.addEventListener("click", async () => {
      try { await api("/api/keys/" + encodeURIComponent(b.dataset.delkey) + "?purge=1", { method: "DELETE" }); toast("Riwayat kunci dihapus"); loadKeys(); }
      catch (e){ toast("Gagal: " + e.message, true); }
    }));
}

async function createKey(){
  const msg = $("keyMsg"); msg.hidden = true;
  try {
    const j = await api("/api/keys", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: $("keyName").value })
    });
    showMsg(msg, "Kunci dibuat: " + j.key + " — salin sekarang, tidak ditampilkan lagi.", "ok");
    $("keyName").value = "";
    loadKeys();
  } catch (e){
    const map = { key_limit_reached: "Maksimal 5 kunci aktif. Cabut salah satu dulu." };
    showMsg(msg, map[e.code] || ("Gagal membuat kunci: " + e.message), "err");
  }
}

async function changePassword(){
  const msg = $("pwMsg"); msg.hidden = true;
  const need2fa = Boolean((state.totp && state.totp.enabled) || (state.me && state.me.totp));
  let code = "";
  if (need2fa) {
    code = await uiPrompt("Masukkan kode 2FA (6 digit TOTP atau kode cadangan) untuk mengganti kata sandi:", { title: "Verifikasi 2FA", placeholder: "123456", okText: "Verifikasi" }) || "";
    if (!code.trim()) return;
  }
  const btn = $("pwBtn"); if (btn) btn.disabled = true;
  try {
    await api("/api/auth/password", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ current: $("pwCurrent").value, next: $("pwNext").value, code: code.trim() || undefined })
    });
    showMsg(msg, "Kata sandi diperbarui. Webhook & notifikasi Telegram dinonaktifkan demi keamanan.", "ok");
    $("pwCurrent").value = ""; $("pwNext").value = "";
    loadPasskeys();
    loadSessions();
    loadTelegramSettings();
  } catch (e){
    const map = {
      invalid_credentials: "Sandi sekarang salah.",
      password_too_short: "Sandi baru minimal " + (e.min || 8) + " karakter.",
      totp_required: "Kode 2FA diperlukan.",
      invalid_totp: "Kode 2FA tidak valid.",
      totp_replayed: "Kode 2FA baru saja dipakai. Tunggu kode 30 detik berikutnya."
    };
    showMsg(msg, e.note || map[e.code] || ("Gagal: " + e.message), "err");
  } finally {
    if (btn) btn.disabled = false;
  }
}

async function loadSessions(){
  const wrap = $("sessionsList");
  if (!wrap) return;
  try {
    const j = await api("/api/auth/sessions");
    const list = j.sessions || [];
    if (!list.length) { wrap.innerHTML = '<div class="hint">Tidak ada sesi aktif.</div>'; return; }
    wrap.innerHTML = list.map((s) => `<div class="sess-row">
      <div class="sess-main">
        <div class="sess-ua">${esc(s.user_agent)}</div>
        <div class="sess-meta">IP ${esc(s.ip)} · Login ${new Date(s.created_at).toLocaleString("id-ID")}</div>
      </div>
      ${s.current ? '<span class="chip ok">Perangkat ini</span>' : '<span class="chip">Aktif</span>'}
    </div>`).join("");
  } catch (e) {
    wrap.innerHTML = '<div class="hint">Gagal memuat sesi: ' + esc(e.message) + "</div>";
  }
}

function b64uToBuf(str){
  const clean = String(str || "").replace(/-/g, "+").replace(/_/g, "/");
  const pad = clean.length % 4 === 0 ? "" : "=".repeat(4 - (clean.length % 4));
  const bin = atob(clean + pad);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out.buffer;
}

function bufToB64u(buf){
  const u = new Uint8Array(buf);
  let bin = "";
  for (let i = 0; i < u.length; i++) bin += String.fromCharCode(u[i]);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function loginWithPasskey(){
  const msg = $("loginMsg"), btn = $("passkeyLoginBtn");
  if (msg) msg.hidden = true;
  if (!window.PublicKeyCredential) {
    if (msg) showMsg(msg, "Browser ini tidak mendukung Passkey / WebAuthn.", "err");
    return;
  }
  if (btn) btn.disabled = true;
  try {
    const email = ($("loginEmail") && $("loginEmail").value || "").trim();
    const opts = await api("/api/auth/passkeys/login/options", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ email }),
    });
    const pubKeyOpts = {
      challenge: b64uToBuf(opts.challenge),
      rpId: opts.rpId,
      timeout: opts.timeout || 60000,
      userVerification: opts.userVerification || "preferred",
      allowCredentials: (opts.allowCredentials || []).map((c) => ({
        type: "public-key", id: b64uToBuf(c.id), transports: c.transports || undefined,
      })),
    };
    const cred = await navigator.credentials.get({ publicKey: pubKeyOpts });
    if (!cred) throw new Error("Login Passkey dibatalkan.");
    const j = await api("/api/auth/passkeys/login/verify", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({
        id: cred.id,
        clientDataJSON: bufToB64u(cred.response.clientDataJSON),
        authenticatorData: bufToB64u(cred.response.authenticatorData),
        signature: bufToB64u(cred.response.signature),
      }),
    });
    if (j.otp_required){
      state.pendingTicket = j.ticket;
      authTab("otp");
      setTimeout(() => { if ($("otpCode")) $("otpCode").focus(); }, 30);
      return;
    }
    state.me = j.user;
    await enterApp();
    if (j.new_device) toast("Login dari perangkat/IP baru terdeteksi. Cek Sesi aktif di Pengaturan akun.");
  } catch (err) {
    const txt = err && err.name === "NotAllowedError" ? "Permintaan Passkey dibatalkan." : (err.message || "Gagal login Passkey.");
    if (msg) showMsg(msg, txt, "err");
  } finally {
    if (btn) btn.disabled = false;
  }
}

async function loadPasskeys(){
  const wrap = $("passkeyList"), panel = $("passkeyPanel");
  if (!wrap) return;
  if (!window.PublicKeyCredential) {
    if (panel) panel.hidden = true;
    return;
  }
  try {
    const j = await api("/api/auth/passkeys");
    const list = j.passkeys || [];
    if (!list.length) {
      wrap.innerHTML = '<div class="hint">Belum ada Passkey terdaftar.</div>';
      return;
    }
    wrap.innerHTML = list.map((k) => `<div class="sess-row">
      <div class="sess-main">
        <div class="sess-ua">${esc(k.label || "Passkey")}</div>
        <div class="sess-meta">${k.alg === -7 ? "ES256" : "RS256"} · Ditambahkan ${new Date(k.created_at).toLocaleDateString("id-ID")}${k.last_used ? " · Dipakai " + new Date(k.last_used).toLocaleString("id-ID") : ""}</div>
      </div>
      <button class="btn btn-sm" type="button" data-del-pk="${escAttr(k.id)}">Hapus</button>
    </div>`).join("");
    wrap.querySelectorAll("[data-del-pk]").forEach((b) =>
      b.addEventListener("click", async () => {
        try {
          await api("/api/auth/passkeys/" + encodeURIComponent(b.dataset.delPk), { method: "DELETE" });
          toast("Passkey dihapus");
          loadPasskeys();
        } catch (e) { toast("Gagal menghapus: " + e.message, true); }
      }));
  } catch (e) {
    wrap.innerHTML = '<div class="hint">Gagal memuat Passkey: ' + esc(e.message) + "</div>";
  }
}

async function registerPasskey(){
  const msg = $("passkeyMsg"), btn = $("passkeyAddBtn");
  if (msg) msg.hidden = true;
  if (!window.PublicKeyCredential) {
    if (msg) showMsg(msg, "Browser ini tidak mendukung Passkey / WebAuthn.", "err");
    return;
  }
  const password = await uiPrompt("Konfirmasi kata sandi saat ini untuk menambah Passkey:", { title: "Tambah Passkey", placeholder: "Kata sandi saat ini", type: "password", okText: "Lanjut" });
  if (!password) return;
  let code = "";
  const has2fa = Boolean((state.totp && state.totp.enabled) || (state.me && state.me.totp));
  if (has2fa) {
    code = await uiPrompt("Masukkan kode 2FA (6 digit TOTP atau kode cadangan):", { title: "Verifikasi 2FA", placeholder: "123456", okText: "Verifikasi" }) || "";
    if (!code.trim()) return;
  }
  if (btn) btn.disabled = true;
  try {
    const opts = await api("/api/auth/passkeys/register/options", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ password, code }),
    });
    const pubKeyOpts = {
      rp: opts.rp,
      user: { ...opts.user, id: b64uToBuf(opts.user.id) },
      challenge: b64uToBuf(opts.challenge),
      pubKeyCredParams: opts.pubKeyCredParams,
      timeout: opts.timeout || 60000,
      attestation: "none",
      authenticatorSelection: opts.authenticatorSelection,
      excludeCredentials: (opts.excludeCredentials || []).map((c) => ({
        type: "public-key", id: b64uToBuf(c.id), transports: c.transports || undefined,
      })),
    };
    const cred = await navigator.credentials.create({ publicKey: pubKeyOpts });
    if (!cred || !cred.response || typeof cred.response.getPublicKey !== "function") {
      throw new Error("Browser tidak mengekspos publicKey WebAuthn (gunakan Chrome/Edge/Safari terbaru).");
    }
    const label = ($("passkeyLabel") && $("passkeyLabel").value || "").trim() || "Passkey";
    await api("/api/auth/passkeys/register/verify", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({
        id: cred.id,
        label,
        clientDataJSON: bufToB64u(cred.response.clientDataJSON),
        authenticatorData: bufToB64u(cred.response.getAuthenticatorData()),
        publicKey: bufToB64u(cred.response.getPublicKey()),
        alg: cred.response.getPublicKeyAlgorithm(),
        transports: typeof cred.response.getTransports === "function" ? cred.response.getTransports() : [],
      }),
    });
    if ($("passkeyLabel")) $("passkeyLabel").value = "";
    if (msg) showMsg(msg, "Passkey berhasil ditambahkan: " + label, "ok");
    loadPasskeys();
  } catch (err) {
    const txt = err && err.name === "NotAllowedError" ? "Pendaftaran Passkey dibatalkan." : (err.message || "Gagal mendaftarkan Passkey.");
    if (msg) showMsg(msg, txt, "err");
  } finally {
    if (btn) btn.disabled = false;
  }
}

/* ---------- notifikasi suara & desktop ---------- */
const NS_KEY = "menyurat.notify";
const NS_DEFAULT = { enabled: false, sound: "ding", custom: null, customName: "", customSize: 0, hasCustomIdb: false, desktop: false, autoOtp: false };
let nsCustomDataUrl = null;
let nsCustomBuffer = null;
let nsCustomBufferSrc = null;

function nsPrefs(){
  try { return Object.assign({}, NS_DEFAULT, JSON.parse(localStorage.getItem(NS_KEY) || "{}")); }
  catch { return Object.assign({}, NS_DEFAULT); }
}
function nsSave(p){
  try {
    localStorage.setItem(NS_KEY, JSON.stringify(p));
  } catch {
    // Jika dataURL terlalu besar untuk localStorage, simpan metadata saja di localStorage
    const slim = Object.assign({}, p, { custom: null });
    localStorage.setItem(NS_KEY, JSON.stringify(slim));
  }
}

/* IndexedDB untuk menyimpan file audio kustom hingga 6 MB tanpa terbentur limit localStorage */
function nsIdbOpen(){
  return new Promise((resolve, reject) => {
    if (!("indexedDB" in window)) return reject(new Error("no_idb"));
    const req = indexedDB.open("menyurat_media", 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains("audio")) db.createObjectStore("audio");
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error("idb_open_failed"));
  });
}
async function nsIdbPut(dataUrl){
  try {
    const db = await nsIdbOpen();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction("audio", "readwrite");
      tx.objectStore("audio").put(dataUrl, "custom_sound");
      tx.oncomplete = () => { db.close(); resolve(true); };
      tx.onerror = () => { db.close(); reject(tx.error); };
    });
  } catch { return false; }
}
async function nsIdbGet(){
  try {
    const db = await nsIdbOpen();
    return await new Promise((resolve) => {
      const tx = db.transaction("audio", "readonly");
      const req = tx.objectStore("audio").get("custom_sound");
      req.onsuccess = () => { db.close(); resolve(req.result || null); };
      req.onerror = () => { db.close(); resolve(null); };
    });
  } catch { return null; }
}
async function nsIdbDel(){
  try {
    const db = await nsIdbOpen();
    await new Promise((resolve) => {
      const tx = db.transaction("audio", "readwrite");
      tx.objectStore("audio").delete("custom_sound");
      tx.oncomplete = () => { db.close(); resolve(); };
      tx.onerror = () => { db.close(); resolve(); };
    });
  } catch {}
}

function dataUrlToArrayBuffer(dataUrl){
  const idx = String(dataUrl || "").indexOf(",");
  if (idx < 0) return null;
  const b64 = dataUrl.slice(idx + 1);
  const bin = atob(b64);
  const len = bin.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) bytes[i] = bin.charCodeAt(i);
  return bytes.buffer;
}

async function nsEnsureCustomLoaded(){
  const p = nsPrefs();
  if (!nsCustomDataUrl) {
    if (p.custom) nsCustomDataUrl = p.custom;
    else if (p.hasCustomIdb) nsCustomDataUrl = await nsIdbGet();
  }
  if (!nsCustomDataUrl) return null;
  const ctx = nsAudioCtx();
  if (ctx && (!nsCustomBuffer || nsCustomBufferSrc !== nsCustomDataUrl)) {
    try {
      const ab = dataUrlToArrayBuffer(nsCustomDataUrl);
      if (ab) {
        nsCustomBuffer = await ctx.decodeAudioData(ab.slice(0));
        nsCustomBufferSrc = nsCustomDataUrl;
      }
    } catch {}
  }
  return nsCustomDataUrl;
}

function fireDesktopNotify(msg, isTest){
  if (!("Notification" in window)) return;
  const p = nsPrefs();
  if (!isTest && !p.desktop) return;
  if (Notification.permission !== "granted") return;
  try {
    const who = (msg && (msg.from_name || msg.from_addr)) || "Pengirim";
    const subj = (msg && msg.subject) || "(tanpa subjek)";
    const otp = msg ? extractOtp(msg.subject, msg.snippet || "", "") : null;
    const title = otp ? ("OTP: " + otp + " · " + who) : ("Email baru · " + who);
    const targetAddr = (msg && msg.inbox) || state.address || "";
    const body = subj + (targetAddr ? " (" + targetAddr + ")" : "");
    const n = new Notification(title, {
      body,
      icon: "/icon.svg",
      tag: msg && msg.id ? ("menyurat-" + msg.id) : "menyurat-test"
    });
    n.onclick = () => {
      try { window.focus(); } catch {}
      if (msg && msg.id) {
        location.hash = "#/inbox";
        if (targetAddr && (state.address || "").toLowerCase() !== targetAddr.toLowerCase()) {
          const item = (state.addressList || []).find((x) => x.address.toLowerCase() === targetAddr.toLowerCase()) || {};
          state.address = targetAddr;
          state.expires = item.expires_at || (Date.now() + 86400_000);
          state.pinned = !!item.pinned;
          state.note = item.note || null;
          state.persona = null; state.fixedPassword = null;
          state.messages = []; state.selected = null; state.seen = null; state.seenReady = false;
          store.address = state.address; store.expires = state.expires; store.pinned = state.pinned;
          render();
          const addrLower = targetAddr.toLowerCase();
          loadInbox().then(() => { if (state.me && (state.address || "").toLowerCase() === addrLower) openMessage(msg.id); });
          connectSSE();
        } else {
          openMessage(msg.id);
        }
      }
      n.close();
    };
  } catch {}
}

let nsCtx = null;
function nsAudioCtx(){
  if (!nsCtx) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; nsCtx = new C(); }
  if (nsCtx.state === "suspended") nsCtx.resume().catch(() => {});
  return nsCtx;
}

const NS_TONES = {
  ding:  [{ f: 880,  d: 0.16, t: 0 }, { f: 1320, d: 0.22, t: 0.08 }],
  chime: [{ f: 660,  d: 0.2,  t: 0 }, { f: 990,  d: 0.2,  t: 0.12 }, { f: 1320, d: 0.26, t: 0.24 }],
  pop:   [{ f: 420,  d: 0.12, t: 0 }, { f: 620,  d: 0.14, t: 0.06 }],
  bell:  [{ f: 1046, d: 0.5,  t: 0 }, { f: 1568, d: 0.4,  t: 0 }]
};

function nsPlayTone(name){
  const ctx = nsAudioCtx();
  if (!ctx) return;
  const notes = NS_TONES[name] || NS_TONES.ding;

  const go = () => {
    const now = ctx.currentTime;
    for (const n of notes) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = name === "pop" ? "triangle" : "sine";
      osc.frequency.value = n.f;
      gain.gain.setValueAtTime(0.0001, now + n.t);
      gain.gain.exponentialRampToValueAtTime(0.18, now + n.t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + n.t + n.d);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now + n.t);
      osc.stop(now + n.t + n.d + 0.02);
    }
  };

  // context suspended = waktu beku; resume dulu baru jadwalkan nada
  if (ctx.state === "running") go();
  else ctx.resume().then(go).catch(() => {});
}

async function nsPlay(force){
  const p = nsPrefs();
  if (!p.enabled && !force) return;
  if (p.sound === "custom" && (p.custom || p.hasCustomIdb || nsCustomDataUrl)) {
    const dataUrl = await nsEnsureCustomLoaded();
    if (dataUrl) {
      const ctx = nsAudioCtx();
      // Prioritaskan Web Audio API (AudioBufferSourceNode) agar tetap bunyi di background/SSE
      if (ctx && nsCustomBuffer) {
        const playBuf = () => {
          try {
            const src = ctx.createBufferSource();
            const gain = ctx.createGain();
            src.buffer = nsCustomBuffer;
            gain.gain.value = 0.9;
            src.connect(gain).connect(ctx.destination);
            src.start(0);
          } catch {}
        };
        if (ctx.state === "running") playBuf();
        else ctx.resume().then(playBuf).catch(() => {});
        return;
      }
      // Fallback ke HTML5 Audio jika codec hanya didukung elemen <audio>
      try {
        const a = new Audio(dataUrl);
        a.volume = 0.9;
        const pr = a.play();
        if (pr && pr.catch) pr.catch(() => nsPlayTone("ding"));
        return;
      } catch {}
    }
  }
  nsPlayTone(p.sound === "custom" ? "ding" : p.sound);
}

/* AudioContext ditahan browser sampai ada gesture. Buka sekali di interaksi pertama. */
let nsUnlocked = false;
function nsUnlock(){
  if (nsUnlocked) return;
  nsUnlocked = true;
  const ctx = nsAudioCtx();
  if (!ctx) return;
  const prime = () => {
    try {
      const b = ctx.createBuffer(1, 1, 22050);
      const s = ctx.createBufferSource();
      s.buffer = b; s.connect(ctx.destination); s.start(0);
    } catch {}
    nsEnsureCustomLoaded().catch(() => {});
  };
  if (ctx.state === "suspended") ctx.resume().then(prime).catch(() => {}); else prime();
}

function nsRender(){
  const p = nsPrefs();
  if (!$("nsEnabled")) return;
  $("nsEnabled").checked = !!p.enabled;
  $("nsSound").value = p.sound || "ding";
  if ($("nsDesktop")) {
    $("nsDesktop").checked = !!(p.desktop && "Notification" in window && Notification.permission === "granted");
  }
  if ($("nsAutoOtp")) {
    $("nsAutoOtp").checked = !!p.autoOtp;
  }
  const info = $("nsCustomInfo");
  if (info) {
    const hasCustom = !!(p.custom || p.hasCustomIdb || nsCustomDataUrl);
    if (hasCustom) {
      info.hidden = false;
      const meta = p.customName
        ? ("Audio kustom aktif: " + p.customName + (p.customSize ? " (" + Math.round(p.customSize / 1024) + " KB)" : ""))
        : "Audio kustom tersimpan di browser ini.";
      info.textContent = meta;
    } else {
      info.hidden = true;
      info.textContent = "";
    }
  }
}

function nsMsg(text, bad){
  const el = $("nsMsg"); if (!el) return;
  if (!text) { el.hidden = true; el.textContent = ""; return; }
  el.className = "auth-msg " + (bad ? "err" : "ok");
  el.textContent = text; el.hidden = false;
}

function nsInit(){
  if (!$("nsEnabled")) return;
  nsRender();
  if (nsInit._done) return;
  nsInit._done = true;

  // buka audio context pada gesture pertama (aturan autoplay browser)

  $("nsEnabled").addEventListener("change", (e) => {
    const p = nsPrefs(); p.enabled = e.target.checked; nsSave(p);
    if (p.enabled) nsPlay(true);
  });

  if ($("nsDesktop")) {
    $("nsDesktop").addEventListener("change", async (e) => {
      const p = nsPrefs();
      if (!("Notification" in window)) {
        e.target.checked = false;
        nsMsg("Browser ini tidak mendukung notifikasi desktop.", true);
        return;
      }
      if (e.target.checked) {
        let perm = Notification.permission;
        if (perm === "default") {
          try { perm = await Notification.requestPermission(); } catch {}
        }
        if (perm !== "granted") {
          e.target.checked = false;
          p.desktop = false; nsSave(p);
          nsMsg("Izin notifikasi ditolak di pengaturan browser.", true);
          return;
        }
        p.desktop = true; nsSave(p);
        nsMsg("Notifikasi pop-up desktop aktif.", false);
        fireDesktopNotify({ from_name: "menyurat", subject: "Kode verifikasi Anda adalah 482910" }, true);
      } else {
        p.desktop = false; nsSave(p);
        nsMsg("Notifikasi pop-up desktop dinonaktifkan.", false);
      }
    });
  }

  if ($("nsAutoOtp")) {
    $("nsAutoOtp").addEventListener("change", (e) => {
      const p = nsPrefs();
      p.autoOtp = e.target.checked;
      nsSave(p);
      nsMsg(p.autoOtp ? "Auto-salin OTP ke clipboard aktif." : "Auto-salin OTP dinonaktifkan.", false);
    });
  }

  on("nsDeskTest", "click", async () => {
    if (!("Notification" in window)) { nsMsg("Browser ini tidak mendukung notifikasi desktop.", true); return; }
    let perm = Notification.permission;
    if (perm === "default") {
      try { perm = await Notification.requestPermission(); } catch {}
    }
    if (perm !== "granted") { nsMsg("Izinkan notifikasi browser terlebih dahulu.", true); return; }
    const p = nsPrefs(); p.desktop = true; nsSave(p); nsRender();
    fireDesktopNotify({ from_name: "menyurat", subject: "Kode OTP percobaan: 839201" }, true);
  });

  $("nsSound").addEventListener("change", (e) => {
    const p = nsPrefs();
    p.sound = e.target.value;
    p.enabled = true;                       // pilih suara = niat mengaktifkan
    const hasCustom = !!(p.custom || p.hasCustomIdb || nsCustomDataUrl);
    if (p.sound === "custom" && !hasCustom) {
      nsMsg("Belum ada audio kustom. Klik 'Upload audio' untuk memilih file.", true);
      if ($("nsFile")) $("nsFile").click();
    } else {
      nsMsg("", false);
    }
    nsSave(p); nsRender(); nsPlay(true);
  });

  on("nsTest", "click", () => nsPlay(true));
  on("nsUploadBtn", "click", () => { if ($("nsFile")) $("nsFile").click(); });

  $("nsFile").addEventListener("change", (e) => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    if (!/^audio\//i.test(f.type) && !/\.(mp3|ogg|wav|m4a|aac|opus|flac|webm|mp4)$/i.test(f.name)) {
      nsMsg("Format file tidak didukung. Gunakan MP3, WAV, OGG, M4A, atau AAC.", true);
      e.target.value = "";
      return;
    }
    if (f.size > 6 * 1024 * 1024) {
      nsMsg("Ukuran file terlalu besar (maksimal 6 MB).", true);
      e.target.value = "";
      return;
    }
    nsMsg("Memproses file audio…", false);
    const fr = new FileReader();
    fr.onload = async () => {
      const dataUrl = String(fr.result || "");
      nsCustomDataUrl = dataUrl;
      nsCustomBuffer = null;
      nsCustomBufferSrc = null;
      const savedIdb = await nsIdbPut(dataUrl);
      const p = nsPrefs();
      p.sound = "custom";
      p.enabled = true;
      p.customName = f.name.slice(0, 60);
      p.customSize = f.size;
      p.hasCustomIdb = savedIdb;
      // Simpan di localStorage hanya jika kecil (< 512 KB) sebagai cadangan, sisanya di IndexedDB
      p.custom = (!savedIdb || f.size <= 512 * 1024) ? dataUrl : null;
      try {
        nsSave(p);
      } catch {
        if (!savedIdb) {
          nsMsg("Gagal menyimpan (penyimpanan browser penuh). Coba file audio yang lebih pendek.", true);
          return;
        }
      }
      await nsEnsureCustomLoaded();
      nsRender();
      nsMsg("Audio kustom \"" + p.customName + "\" tersimpan (" + Math.round(f.size / 1024) + " KB).", false);
      toast("Suara notifikasi kustom aktif: " + p.customName);
      nsPlay(true);
    };
    fr.onerror = () => nsMsg("Gagal membaca file audio.", true);
    fr.readAsDataURL(f);
    e.target.value = "";
  });

  on("nsReset", "click", async () => {
    const p = nsPrefs();
    p.custom = null; p.customName = ""; p.customSize = 0; p.hasCustomIdb = false;
    if (p.sound === "custom") p.sound = "ding";
    nsCustomDataUrl = null; nsCustomBuffer = null; nsCustomBufferSrc = null;
    await nsIdbDel();
    nsSave(p); nsRender(); nsMsg("Audio kustom dihapus.", false);
  });
}
/* ---------- 2FA (opsional) ---------- */
async function loadTOTP(){
  try { state.totp = await api("/api/auth/2fa"); }
  catch { state.totp = { enabled: false, recovery_left: 0 }; }
  if (state.me) state.me.totp = Boolean(state.totp && state.totp.enabled);
  renderTOTP();
}

function renderTOTP(){
  const t = state.totp || { enabled: false, recovery_left: 0 };
  if (!$("totpChip")) return;
  $("totpChip").textContent = t.enabled ? "aktif" : "nonaktif";
  $("totpChip").className = "chip " + (t.enabled ? "ok" : "");
  const inSetup = !t.enabled && $("totpSetup") && !$("totpSetup").hidden;
  $("totpOff").hidden = !!t.enabled || inSetup;
  $("totpOn").hidden = !t.enabled;
  if (t.enabled) $("totpLeft").textContent = String(t.recovery_left || 0);
}

let _pendingTotpPass = "";

function clearTotpSetupState(){
  _pendingTotpPass = "";
  if ($("totpSecret")) {
    $("totpSecret").textContent = "—";
    $("totpSecret").onclick = null;
  }
  if ($("totpQrImg")) $("totpQrImg").removeAttribute("src");
  if ($("totpQrWrap")) $("totpQrWrap").hidden = true;
  if ($("totpCode")) $("totpCode").value = "";
  if ($("totpSetupPass")) $("totpSetupPass").value = "";
  if ($("totpPass")) $("totpPass").value = "";
  if ($("totpCodesList")) $("totpCodesList").textContent = "";
  if ($("totpCodes")) $("totpCodes").hidden = true;
  if ($("keyMsg")) { $("keyMsg").textContent = ""; $("keyMsg").hidden = true; }
  if ($("totpSetup")) $("totpSetup").hidden = true;
  if ($("totpOff")) $("totpOff").hidden = !!(state.totp && state.totp.enabled);
}

async function totpStart(){
  const msg = $("totpMsg"); msg.hidden = true;
  const pw = $("totpSetupPass") ? $("totpSetupPass").value : "";
  if (!pw) {
    showMsg(msg, "Masukkan sandi saat ini terlebih dahulu.", "err");
    if ($("totpSetupPass")) $("totpSetupPass").focus();
    return;
  }
  const btn = $("totpStart");
  if (btn) btn.disabled = true;
  try {
    const j = await api("/api/auth/2fa/setup", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ password: pw })
    });
    _pendingTotpPass = pw;
    if ($("totpSetupPass")) $("totpSetupPass").value = "";
    $("totpSecret").textContent = j.secret;
    $("totpSecret").onclick = async () => {
      try { await navigator.clipboard.writeText(j.secret); toast("Secret 2FA disalin"); }
      catch { toast("Secret: " + j.secret); }
    };
    const qrWrap = $("totpQrWrap"), qrImg = $("totpQrImg");
    if (qrWrap && qrImg && j.otpauth && typeof qrcode === "function") {
      try {
        const qr = qrcode(0, "M");
        qr.addData(j.otpauth);
        qr.make();
        qrImg.src = qr.createDataURL(5, 2);
        qrWrap.hidden = false;
      } catch {
        qrWrap.hidden = true;
      }
    }
    $("totpSetup").hidden = false;
    $("totpOff").hidden = true;
    $("totpCodes").hidden = true;
    $("totpCode").value = "";
    $("totpCode").focus();
  } catch (e){
    const map = { invalid_credentials: "Sandi salah." };
    showMsg(msg, map[e.code] || ("Gagal menyiapkan 2FA: " + e.message), "err");
  } finally {
    if (btn) btn.disabled = false;
  }
}

async function totpEnable(){
  const msg = $("totpMsg"); msg.hidden = true;
  const btn = $("totpEnable"); if (btn) btn.disabled = true;
  try {
    const pw = _pendingTotpPass || ($("totpSetupPass") ? $("totpSetupPass").value : "");
    const j = await api("/api/auth/2fa/enable", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ code: $("totpCode").value, password: pw })
    });
    if ($("totpSetupPass")) $("totpSetupPass").value = "";
    clearTotpSetupState();
    $("totpCodesList").textContent = (j.recovery_codes || []).join("\n");
    $("totpCodes").hidden = false;
    toast("2FA aktif. Simpan kode cadangan.");
    await loadTOTP();
  } catch (e){
    const map = { invalid_code: "Kode salah, coba lagi.", setup_required: "Mulai ulang proses aktivasi.", invalid_credentials: "Sandi salah. Mulai ulang proses aktivasi." };
    showMsg(msg, map[e.code] || ("Gagal: " + e.message), "err");
    if (e.code === "invalid_credentials" || e.code === "setup_required") {
      clearTotpSetupState();
    }
  } finally {
    if (btn) btn.disabled = false;
  }
}

async function totpDisable(){
  const msg = $("totpMsg2"); msg.hidden = true;
  const code = await uiPrompt("Masukkan kode TOTP 6 digit atau kode cadangan untuk menonaktifkan 2FA:", { title: "Nonaktifkan 2FA", placeholder: "123456", okText: "Nonaktifkan" });
  if (!code || !code.trim()) return;
  const btn = $("totpDisable"); if (btn) btn.disabled = true;
  try {
    await api("/api/auth/2fa/disable", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ password: $("totpPass").value, code: code.trim() })
    });
    $("totpPass").value = "";
    if ($("totpCodesList")) $("totpCodesList").textContent = "";
    $("totpCodes").hidden = true;
    $("totpSetup").hidden = true;
    toast("2FA dinonaktifkan");
    await loadTOTP();
  } catch (e){
    const map = { invalid_credentials: "Sandi salah." };
    showMsg(msg, map[e.code] || ("Gagal: " + e.message), "err");
  } finally {
    if (btn) btn.disabled = false;
  }
}

/* ---------- kelola domain ---------- */
async function loadAdminDomains(){
  if ($("domainForm")) $("domainForm").hidden = !isStaff();
  if ($("domainAdmin")) $("domainAdmin").hidden = !isStaff();
  if (!isStaff()) return;
  try { const j = await api("/api/admin/domains"); state.adminDomains = j.domains || []; }
  catch { state.adminDomains = []; }
  renderAdminDomains();
}

function formatDomainExpiryBadge(isoDate){
  if (!isoDate) return '<span class="chip exp-none" title="Masa aktif belum diatur">Exp: belum diatur</span>';
  const raw = String(isoDate).trim();
  const ms = Date.parse(raw + "T00:00:00Z");
  if (Number.isNaN(ms)) return `<span class="chip exp-ok">${esc(raw)}</span>`;
  const d = new Date(ms);
  const months = ["Jan","Feb","Mar","Apr","Mei","Jun","Jul","Agu","Sep","Okt","Nov","Des"];
  const label = `${d.getUTCDate()} ${months[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
  const days = Math.ceil((ms - Date.now()) / 86400_000);
  if (days < 0) return `<span class="chip no" title="Sudah kadaluarsa (${label})">Expired · ${esc(label)}</span>`;
  if (days <= 30) return `<span class="chip no" title="Segera kadaluarsa (${days} hari lagi)">Exp ${esc(label)} · ${days}h</span>`;
  if (days <= 90) return `<span class="chip wait" title="${days} hari lagi">Exp ${esc(label)} · ${days}h</span>`;
  if (days >= 3650) return `<span class="chip ok" title="Masa aktif panjang (${label})">Exp ${esc(label)} · Seumur hidup</span>`;
  return `<span class="chip exp-ok" title="${days} hari lagi">Exp ${esc(label)} · ${days}h</span>`;
}

function renderAdminDomains(){
  const wrap = $("adminDomainRows");
  if (!wrap) return;
  const raw = state.adminDomains || [];
  if (!raw.length){ wrap.innerHTML = '<div class="empty-box" style="margin-top:4px">Belum ada domain.</div>'; return; }
  const todayMs = Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), new Date().getUTCDate());
  const daysLeft = (iso) => {
    if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return Infinity;
    const ms = Date.parse(iso + "T00:00:00Z");
    return Number.isFinite(ms) ? Math.round((ms - todayMs) / 86400_000) : Infinity;
  };
  const rows = [...raw].sort((a, b) => {
    const da = daysLeft(a.expires_at);
    const db = daysLeft(b.expires_at);
    if (da !== db) return da - db;
    return String(a.domain || "").localeCompare(String(b.domain || ""));
  });
  const urgent = rows.filter((d) => d.is_active && daysLeft(d.expires_at) <= 30);
  const bannerHtml = urgent.length
    ? `<div class="dom-exp-banner"><strong>Peringatan masa aktif:</strong> ${urgent.length} domain aktif kadaluarsa dalam &le; 30 hari (${urgent.slice(0, 4).map((d) => `${esc(d.domain)} (${daysLeft(d.expires_at)}h)`).join(", ")}${urgent.length > 4 ? ", …" : ""}).</div>`
    : "";
  wrap.innerHTML = bannerHtml + rows.map((d) => `<div class="arow">
      <span class="name">@${esc(d.domain)}</span>
      <span class="chips">
        <span class="chip ${d.is_active ? "ok" : "no"}">${d.is_active ? "aktif" : "nonaktif"}</span>
        ${d.is_default ? '<span class="chip">default</span>' : ""}
        ${d.is_premium ? '<span class="chip wait">premium</span>' : ""}
        ${formatDomainExpiryBadge(d.expires_at)}
      </span>
      <span class="acts">
        <details class="rowmenu">
          <summary class="btn btn-sm">Kelola</summary>
          <div class="menu-pop">
            ${d.is_active && !d.is_default ? `<button class="menu-item" data-default="${escAttr(d.domain)}">Jadikan default</button>` : ""}
            <button class="menu-item" data-premium="${escAttr(d.domain)}" data-prem="${d.is_premium ? 1 : 0}">${d.is_premium ? "Jadikan standar" : "Jadikan premium"}</button>
            <button class="menu-item" data-expiry="${escAttr(d.domain)}" data-exp-val="${escAttr(d.expires_at || "")}">Atur masa aktif</button>
            <button class="menu-item${d.is_active ? " danger" : ""}" data-toggle="${escAttr(d.domain)}" data-active="${d.is_active ? 1 : 0}">${d.is_active ? "Nonaktifkan" : "Aktifkan"}</button>
          </div>
        </details>
      </span>
    </div>`).join("");

  wrap.querySelectorAll("[data-premium]").forEach((b) =>
    b.addEventListener("click", async () => {
      try {
        await api("/api/admin/domains/" + encodeURIComponent(b.dataset.premium), {
          method: "PATCH", headers: { "content-type": "application/json" },
          body: JSON.stringify({ is_premium: b.dataset.prem !== "1" })
        });
        await loadDomains(); await loadAdminDomains();
      } catch (e){ toast("Gagal: " + e.message, true); }
    }));
  wrap.querySelectorAll("[data-expiry]").forEach((b) =>
    b.addEventListener("click", async () => {
      const dom = b.dataset.expiry;
      const cur = b.dataset.expVal || "";
      const m = b.closest("details"); if (m) m.open = false;
      const val = await uiPrompt("Pilih tanggal kadaluarsa domain (kosongkan untuk menghapus):", {
        title: "Masa aktif @" + dom,
        type: "date",
        defaultValue: cur,
        okText: "Simpan"
      });
      if (val === null) return;
      try {
        await api("/api/admin/domains/" + encodeURIComponent(dom), {
          method: "PATCH", headers: { "content-type": "application/json" },
          body: JSON.stringify({ expires_at: val.trim() || null })
        });
        await loadAdminDomains();
        toast("Masa aktif @" + dom + " diperbarui");
      } catch (e){
        const map = { invalid_expires_at: "Format tanggal tidak valid (gunakan YYYY-MM-DD)." };
        toast(map[e.code] || ("Gagal: " + e.message), true);
      }
    }));
  wrap.querySelectorAll("[data-toggle]").forEach((b) =>
    b.addEventListener("click", async () => {
      try {
        await api("/api/admin/domains/" + encodeURIComponent(b.dataset.toggle), {
          method: "PATCH", headers: { "content-type": "application/json" },
          body: JSON.stringify({ is_active: b.dataset.active !== "1" })
        });
        await loadDomains(); await loadAdminDomains();
      } catch (e){ toast("Gagal: " + e.message, true); }
    }));
  wrap.querySelectorAll("[data-default]").forEach((b) =>
    b.addEventListener("click", async () => {
      try {
        await api("/api/admin/domains/" + encodeURIComponent(b.dataset.default), {
          method: "PATCH", headers: { "content-type": "application/json" },
          body: JSON.stringify({ is_default: true })
        });
        await loadDomains(); await loadAdminDomains();
      } catch (e){ toast("Gagal: " + e.message, true); }
    }));
}

async function addDomain(){
  const msg = $("ndMsg"); msg.hidden = true;
  const expiresAt = ($("ndExpires") ? $("ndExpires").value.trim() : "") || null;
  try {
    await api("/api/admin/domains", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ domain: $("ndDomain").value, label: $("ndLabel").value, expires_at: expiresAt })
    });
    showMsg(msg, "Domain ditambahkan.", "ok");
    $("ndDomain").value = ""; $("ndLabel").value = "";
    if ($("ndExpires")) $("ndExpires").value = "";
    await loadDomains(); await loadAdminDomains();
  } catch (e){
    const map = { invalid_domain: "Format domain tidak valid.", invalid_expires_at: "Format masa aktif tidak valid." };
    showMsg(msg, map[e.code] || ("Gagal: " + e.message), "err");
  }
}

/* ---------- audit ---------- */
async function loadAudit(){
  if (!isStaff()) return;
  try { const j = await api("/api/admin/audit?limit=200"); state.audit = j.entries || []; }
  catch { state.audit = []; }
  renderAudit();
  if (state.view === "audit") renderTitle();
}

function renderAudit(){
  const wrap = $("auditRows");
  if (!wrap) return;
  const rows = state.audit || [];
  if (!rows.length){ wrap.innerHTML = '<div class="empty-box" style="margin-top:12px">Belum ada aktivitas.</div>'; return; }
  wrap.innerHTML = rows.map((e) => `<div class="drow audit-row">
      <span class="status">${esc(e.action)}</span>
      <span class="name">${esc(e.actor_email || "sistem")}${e.target ? " -> " + esc(e.target) : ""}</span>
      <span class="status">${esc(e.ip || "")}</span>
      <span class="def">${fmtDate(e.created_at)}</span>
    </div>`).join("");
}

/* ---------- realtime ---------- */
let evtSource = null;
let sseReconnectTimer = null;
let sseBackoff = 1500;
let allEvtSource = null;
let allSseReconnectTimer = null;
let allSseBackoff = 1500;

function setSseLive(isLive){
  const badge = $("sseLiveBadge"), txt = $("sseLiveText");
  if (!badge) return;
  badge.dataset.live = isLive ? "true" : "false";
  if (txt) txt.textContent = isLive ? "Live" : "Idle";
}

function setAllSseLive(isLive){
  const badge = $("allSseLiveBadge"), txt = $("allSseLiveText");
  if (!badge) return;
  badge.dataset.live = isLive ? "true" : "false";
  if (txt) txt.textContent = isLive ? "Live" : "Idle";
}

function disconnectAllSSE(){
  clearTimeout(allSseReconnectTimer);
  if (allEvtSource) { try { allEvtSource.close(); } catch {} allEvtSource = null; }
  setAllSseLive(false);
}

function connectAllSSE(){
  disconnectAllSSE();
  if (!state.me || state.view !== "all") return;
  if (!("EventSource" in window)) return;
  try {
    const es = new EventSource("/api/events?address=__all__");
    allEvtSource = es;
    es.onopen = () => {
      if (es !== allEvtSource) return;
      allSseBackoff = 1500;
      setAllSseLive(true);
    };
    es.onmessage = (ev) => {
      if (es !== allEvtSource) return;
      try {
        const d = JSON.parse(ev.data);
        if (d.type === "open" || d.type === "ping") setAllSseLive(true);
        if (d.type === "state") {
          setAllSseLive(true);
          const curLatestKey = state.allMessages[0] ? `${state.allMessages[0].inbox}\0${state.allMessages[0].id}` : null;
          const nextLatestKey = d.latest ? `${d.latest.inbox || ""}\0${d.latest.id}` : null;
          if (d.count !== state.allMessages.length || nextLatestKey !== curLatestKey) {
            loadAllInbox({ silent: true });
            loadAddresses();
            loadMatrix({ silent: true });
            if (state.address && d.latest && d.latest.inbox === state.address) loadInbox();
          }
        }
      } catch {}
    };
    es.onerror = () => {
      try { es.close(); } catch {}
      if (allEvtSource !== es) return;
      allEvtSource = null;
      if (state.me && state.view === "all" && !document.hidden) {
        const delay = allSseBackoff;
        allSseBackoff = Math.min(20000, allSseBackoff * 2);
        allSseReconnectTimer = setTimeout(connectAllSSE, delay);
      } else {
        setAllSseLive(false);
      }
    };
  } catch {
    setAllSseLive(false);
  }
}

function connectSSE(){
  clearTimeout(sseReconnectTimer);
  if (evtSource) { try { evtSource.close(); } catch {} evtSource = null; }
  if (!state.address || !state.me) { setSseLive(false); return; }
  if (!("EventSource" in window)) { setSseLive(false); return; }
  try {
    const es = new EventSource("/api/events?address=" + encodeURIComponent(state.address));
    evtSource = es;
    es.onopen = () => {
      if (es !== evtSource) return;
      sseBackoff = 1500;
      setSseLive(true);
    };
    es.onmessage = (ev) => {
      if (es !== evtSource) return;
      try {
        const d = JSON.parse(ev.data);
        if (d.type === "open" || d.type === "ping") setSseLive(true);
        if (d.type === "state") {
          setSseLive(true);
          const curLatestId = state.messages[0] ? state.messages[0].id : null;
          const nextLatestId = d.latest ? d.latest.id : null;
          if (d.count !== state.messages.length || nextLatestId !== curLatestId) {
            loadInbox();
            loadAllInbox({ silent: true });
            loadAddresses();
            loadMatrix({ silent: true });
          }
        }
      } catch {}
    };
    es.onerror = () => {
      try { es.close(); } catch {}
      if (evtSource !== es) return;
      evtSource = null;
      // Worker menutup stream setiap ~18 detik; sambung ulang otomatis jika inbox masih aktif
      if (state.address && state.me && !document.hidden) {
        const delay = sseBackoff;
        sseBackoff = Math.min(20000, sseBackoff * 2);
        sseReconnectTimer = setTimeout(connectSSE, delay);
      } else {
        setSseLive(false);
      }
    };
  } catch {
    setSseLive(false);
  }
}

document.addEventListener("visibilitychange", () => {
  if (!document.hidden && state.me) {
    if (state.address && state.view !== "all") {
      loadInbox();
      if (!evtSource) connectSSE();
    }
    if (state.view === "all") {
      loadAllInbox({ silent: true });
      if (!allEvtSource) connectAllSSE();
    }
    if (state.view === "matrix") {
      loadMatrix({ silent: true });
    }
  }
});
window.addEventListener("hashchange", route);

async function copyAddress(){
  if (!state.address) return;
  try {
    await navigator.clipboard.writeText(state.address);
    flashCopied($("copyBtn"));
    flashCopied($("copyTop"));
    toast(t("copied_addr"));
  }
  catch { toast("Gagal menyalin, salin manual: " + state.address, true); }
}

function openNav(){
  const src = document.querySelector(".sidebar nav");
  if (!src) return;
  // Hapus atribut id agar tidak membuat duplikat ID DOM dengan sidebar desktop
  $("navSheetBody").innerHTML = src.innerHTML.replace(/\sid="[^"]*"/g, "");
  $("navSheetBody").querySelectorAll("a[href]").forEach((a) => {
    a.addEventListener("click", () => closeNav());
  });
  $("navSheet").dataset.open = "true";
  if ($("menuBtn")) $("menuBtn").setAttribute("aria-expanded", "true");
  if ($("navClose")) $("navClose").focus();
}
function closeNav(){
  const ns = $("navSheet");
  const wasOpen = ns && ns.dataset.open === "true";
  if (ns) ns.dataset.open = "false";
  if ($("menuBtn")) $("menuBtn").setAttribute("aria-expanded", "false");
  if (wasOpen && $("menuBtn")) $("menuBtn").focus();
}

function resetClientSession(opts = {}){
  _mxReqSeq++; _allInboxReqSeq++; _addrReqSeq++;
  if (_mxAbort) { try { _mxAbort.abort(); } catch {} _mxAbort = null; }
  try { localStorage.removeItem("menyurat.favDomains"); } catch {}
  state.me = null; state.address = ""; state.expires = 0; state.pinned = false; state.note = null; state.persona = null; state.fixedPassword = null; state.personaPwVisible = false;
  state.messages = []; state.selected = null; state.seen = null; state.seenReady = false; state.read = new Set();
  try { localStorage.removeItem("menyurat.read"); } catch {}
  if (state.sel) state.sel.clear();
  syncBulkBar();
  if (state.mxSel) state.mxSel.clear();
  syncMxBulkBar();
  state._lastBatchText = "";
  if ($("mxBatchPre")) $("mxBatchPre").textContent = "";
  if ($("mxBatchOut")) $("mxBatchOut").hidden = true;
  if ($("whMsg")) { $("whMsg").textContent = ""; $("whMsg").hidden = true; }
  state.allMessages = []; state.allTotal = 0; state.allSelected = null; state.allSelectedAddr = ""; state.allSeen = null; state.allSeenReady = false;
  state.allFilter = "all"; state.allAddrFilter = ""; state.filter = "all"; state.mxStatus = "all"; state.userFilter = "all";
  [["tabAll","all"],["tabPrimary","primary"],["tabPromo","promo"],["tabSpam","spam"],["tabUnread","unread"]].forEach(([id, val]) => {
    if ($(id)) $(id).setAttribute("aria-selected", String(val === "all"));
  });
  [["allTabAll","all"],["allTabPrimary","primary"],["allTabPromo","promo"],["allTabSpam","spam"],["allTabUnread","unread"]].forEach(([id, val]) => {
    if ($(id)) $(id).setAttribute("aria-selected", String(val === "all"));
  });
  [["uAll","all"],["uPending","pending"],["uApproved","approved"]].forEach(([id, val]) => {
    if ($(id)) $(id).setAttribute("aria-selected", String(val === "all"));
  });
  state.addrPinOnly = false; state.addrPage = 1;
  state.mxPage = 1; state.mxPages = 1; state.mxTotal = 0; state.mxTotalAll = 0; state.mxCounts = null; state.domains = [];
  state.matrixList = []; state.addressList = []; state.mxSeenOtps = null; state.mxSeenReady = false;
  state.keys = []; state.resetRequests = []; state.pending = 0; state.pendingTicket = null;
  state.query = ""; state.allQuery = ""; state.addrQuery = ""; state.mxQuery = "";
  state.lastReset = null; state.users = []; state.audit = []; state.adminDomains = [];
  state.totp = null; state.stats = null; state.announcements = [];
  if ($("navMatrix")) $("navMatrix").textContent = "0";
  if ($("navAllCount")) $("navAllCount").textContent = "0";
  if ($("navAddr")) $("navAddr").textContent = "0";
  if ($("navCount")) $("navCount").textContent = "0";
  if ($("navPending")) $("navPending").textContent = "0";
  if ($("addrPinCount")) $("addrPinCount").textContent = "0";
  if ($("addrPinFilter")) { $("addrPinFilter").classList.remove("active"); $("addrPinFilter").setAttribute("aria-pressed", "false"); }
  if ($("addrSwitchList")) $("addrSwitchList").innerHTML = "";
  if ($("addrSwitchWrap")) { $("addrSwitchWrap").hidden = true; $("addrSwitchWrap").removeAttribute("open"); }
  if ($("allAddrFilter")) $("allAddrFilter").innerHTML = '<option value="">Semua alamat terdaftar</option>';
  if ($("addrPager")) { $("addrPager").innerHTML = ""; $("addrPager").hidden = true; }
  if ($("uiRows")) $("uiRows").innerHTML = "";
  if ($("logRows")) $("logRows").innerHTML = "";
  if ($("whList")) $("whList").innerHTML = "";
  if ($("matrixRows")) $("matrixRows").innerHTML = "";
  if ($("keyList")) $("keyList").innerHTML = "";
  if ($("passkeyList")) $("passkeyList").innerHTML = "";
  if ($("sessionsList")) $("sessionsList").innerHTML = "";
  if ($("personaGrid")) $("personaGrid").innerHTML = "";
  if ($("addressRows")) $("addressRows").innerHTML = "";
  if ($("msgList")) $("msgList").innerHTML = "";
  if ($("allMsgList")) $("allMsgList").innerHTML = "";
  if ($("banner")) { $("banner").innerHTML = ""; $("banner").hidden = true; }
  clearTotpSetupState();
  for (const id of ["mxePass", "mxeTotp", "mxeApiKey", "mxeRecovery", "mxService", "mxTag", "mxLocal", "mxUser", "mxPass", "mxTotp", "mxOpsec", "whUrl", "totpCode", "tgBotToken", "tgChatId", "cmpTo", "cmpSubject", "cmpBody", "addrSearch", "mxSearch", "searchInput", "mobileSearchInput", "allMobileSearchInput", "pwCurrent", "pwNext", "cuPass", "cuEmail", "cuName", "localInput", "totpSetupPass", "totpPass"]) {
    if ($(id)) $(id).value = "";
  }
  if ($("tgBotToken")) $("tgBotToken").placeholder = "Bot Token (mis. 123456789:AA...)";
  if ($("tgEnabled")) $("tgEnabled").checked = true;
  if ($("tgOtpOnly")) $("tgOtpOnly").checked = false;
  if ($("tgSkipSpam")) $("tgSkipSpam").checked = true;
  if ($("tgMsg")) { $("tgMsg").textContent = ""; $("tgMsg").hidden = true; }
  if ($("cmpFrom")) $("cmpFrom").innerHTML = "";
  if ($("cmpMsg")) { $("cmpMsg").textContent = ""; $("cmpMsg").hidden = true; }
  if ($("cmpSentList")) $("cmpSentList").innerHTML = "";
  if ($("cmpSentCount")) $("cmpSentCount").textContent = "0";
  document.querySelectorAll("dialog[open]").forEach((d) => { try { d.close(); } catch {} });
  closeAcct();
  if ($("keyMsg")) { $("keyMsg").textContent = ""; $("keyMsg").hidden = true; }
  if ($("totpCodesList")) $("totpCodesList").innerHTML = "";
  if ($("totpSecret")) $("totpSecret").textContent = "";
  if ($("totpCodes")) $("totpCodes").hidden = true;
  if ($("totpSetupPass")) $("totpSetupPass").value = "";
  if ($("totpPass")) $("totpPass").value = "";
  if ($("totpCodesList")) $("totpCodesList").textContent = "";
  if ($("totpCodes")) $("totpCodes").hidden = true;
  if ($("keyMsg")) { $("keyMsg").textContent = ""; $("keyMsg").hidden = true; }
  if ($("totpSetup")) $("totpSetup").hidden = true;
  if ($("resetQueue")) $("resetQueue").innerHTML = "";
  if ($("statGrid")) $("statGrid").innerHTML = "";
  if ($("statsBars")) $("statsBars").innerHTML = "";
  if ($("statsDomains")) $("statsDomains").innerHTML = "";
  if ($("statsSummary")) $("statsSummary").textContent = "";
  const ct = document.getElementById("chartTip"); if (ct) ct.hidden = true;
  if ($("annList")) $("annList").innerHTML = "";
  if ($("userTable")) $("userTable").innerHTML = "";
  if ($("auditRows")) $("auditRows").innerHTML = "";
  if ($("readCol")) $("readCol").innerHTML = "";
  if ($("allReadCol")) $("allReadCol").innerHTML = "";
  store.address = ""; store.expires = 0; store.pinned = false; store.domain = "";
  clearTimeout(sseReconnectTimer);
  if (evtSource) { try { evtSource.close(); } catch {} evtSource = null; }
  setSseLive(false);
  disconnectAllSSE();
  for (const id of ["mxSpawnMsg", "pwMsg", "passkeyMsg", "totpMsg", "totpMsg2", "cuMsg", "ndMsg", "annMsg", "sessionsMsg"]) {
    const el = $(id);
    if (el) { el.textContent = ""; el.hidden = true; }
  }
  clearAuthForms();
  if ($("appShell")) $("appShell").hidden = true;
  $("authScreen").hidden = false;
  authTab("login");
  if (opts && opts.expired) toast("Sesi berakhir, silakan masuk kembali.", true);
}

function bindAppShellEvents(){
  if (bindAppShellEvents._bound) return;
  bindAppShellEvents._bound = true;

  on("acctLogout", "click", async () => {
    try { await api("/api/auth/logout", { method: "POST" }); } catch {}
    resetClientSession();
  });

  on("dlgLocal", "input", dlgPreviewText);
  on("dlgDomain", "change", dlgPreviewText);
  on("dlgCancel", "click", () => $("newAddrDlg").close());
  on("uiClose", "click", () => $("userInboxDlg").close());
  on("newAddrForm", "submit", (e) => {
    e.preventDefault();
    const local = $("dlgLocal").value.trim();
    const domain = dlgDomainValue();
    const note = $("dlgNote") ? $("dlgNote").value.trim() : "";
    const region = $("dlgRegion") ? $("dlgRegion").value : "random";
    $("newAddrDlg").close();
    createInbox(local, domain, $("dlgTtl") ? $("dlgTtl").value : null, note, region);
  });
  on("personaBtn", "click", openPersonaDialog);
  on("personaCloseBtn", "click", () => { const d = $("personaDlg"); if (d) d.close(); });
  if ($("personaDlg")) {
    $("personaDlg").addEventListener("close", () => {
      state.personaPwVisible = false;
      if ($("personaGrid")) $("personaGrid").innerHTML = "";
    });
  }
  if ($("whDlg")) {
    $("whDlg").addEventListener("close", () => {
      if ($("whMsg")) { $("whMsg").textContent = ""; $("whMsg").hidden = true; }
      if ($("whUrl")) $("whUrl").value = "";
    });
  }
  on("personaRegPick", "change", regeneratePersona);
  on("personaRegenBtn", "click", regeneratePersona);
  on("personaCopyAllBtn", "click", () => {
    const p = state.persona;
    if (!p) return;
    const lines = [];
    if (state.address) lines.push(`Email: ${state.address}`);
    if (state.fixedPassword) lines.push(`Password Tetap: ${state.fixedPassword}`);
    lines.push(
      `Nama: ${p.full_name}`,
      `Username: ${p.username || ""}`,
      `Gender: ${p.gender}`,
      `Tanggal Lahir: ${p.dob}`,
      `Telepon: ${p.phone}`,
      `Alamat: ${p.street}, ${p.city}, ${p.state} ${p.zip}, ${p.country}`,
      `Zona Waktu / Mata Uang: ${p.timezone || ""} / ${p.currency || ""}`,
      `Google Maps: ${p.maps_url}`
    );
    const text = lines.join("\n");
    navigator.clipboard.writeText(text).then(() => toast("Seluruh identitas disalin")).catch(() => toast("Gagal menyalin", true));
  });
  function copyPersonaItem(btn){
    if (!btn) return;
    if (btn.dataset.copyFixedPw === "1") {
      if (!state.fixedPassword) return;
      navigator.clipboard.writeText(state.fixedPassword).then(() => {
        toast("Password tetap disalin ke clipboard");
      }).catch(() => {});
      return;
    }
    if (!btn.dataset.copy) return;
    navigator.clipboard.writeText(btn.dataset.copy).then(() => {
      toast("Disalin: " + btn.dataset.copy);
    }).catch(() => {});
  }
  on("personaGrid", "click", (e) => {
    if (e.target.closest(".persona-eye")) {
      e.stopPropagation();
      state.personaPwVisible = !state.personaPwVisible;
      renderPersonaGrid(state.persona);
      return;
    }
    copyPersonaItem(e.target.closest(".persona-item"));
  });
  on("personaGrid", "keydown", (e) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    if (e.target.closest(".persona-eye")) return;
    const btn = e.target.closest("div.persona-item[role='button']");
    if (!btn) return;
    e.preventDefault();
    copyPersonaItem(btn);
  });
  on("totpStart", "click", totpStart);
  on("totpEnable", "click", totpEnable);
  on("totpCancel", "click", () => {
    if ($("totpMsg")) $("totpMsg").hidden = true;
    clearTotpSetupState();
  });
  on("totpDisable", "click", totpDisable);

  on("newTop", "click", openNewDialog);
  on("logClose", "click", () => { const d = $("logDlg"); if (d) d.close(); });
  on("ttlCancel", "click", () => { _ttlOnDone = null; const d = $("ttlDlg"); if (d) d.close(); });
  if ($("ttlDlg")) $("ttlDlg").addEventListener("close", () => { _ttlOnDone = null; });
  on("ttlApply", "click", async () => {
    const d = $("ttlDlg"); if (!d) return;
    const address = d.dataset.addr;
    const role = state.me ? state.me.role : "member";
    const body = role === "member" ? { days: 0 } : { ttl: Number($("ttlPick").value) };
    try {
      const j = await api("/api/inbox/" + encodeURIComponent(address), {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body)
      });
      const cb = _ttlOnDone;
      _ttlOnDone = null;
      d.close();
      toast("Masa aktif diperpanjang: sisa " + fmtLeft(j.expires_at - Date.now()));
      if (state.address === address) { state.expires = j.expires_at; store.expires = j.expires_at; render(); }
      loadAddresses();
      if (cb) await cb();
    } catch (e){ toast("Gagal: " + e.message, true); }
  });
  on("acctTheme", "click", (e) => {
    if (e && e.target && e.target.id === "themeToggle") return;
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    setTheme(next);
    toast(next === "dark" ? "Mode gelap aktif" : "Mode terang aktif");
  });
  on("acctLang", "click", () => {
    const next = getLang() === "en" ? "id" : "en";
    setLang(next);
    closeAcct();
    toast(next === "en" ? "Language: English" : "Bahasa: Indonesia");
  });
  on("langSelect", "change", (e) => {
    const next = e.target.value === "en" ? "en" : "id";
    setLang(next);
    toast(next === "en" ? "Language: English" : "Bahasa: Indonesia");
  });
  on("quickThemeBtn", "click", () => {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    setTheme(next);
    toast(next === "dark" ? "Mode gelap aktif" : "Mode terang aktif");
  });
  const applySidebarCollapsed = (collapsed) => {
    const shell = $("appShell"), btn = $("sidebarCollapseBtn");
    if (shell) shell.dataset.collapsed = collapsed ? "true" : "false";
    if (btn) {
      btn.setAttribute("aria-expanded", collapsed ? "false" : "true");
      btn.title = collapsed ? "Perluas sidebar" : "Ciutkan sidebar";
      btn.setAttribute("aria-label", btn.title);
    }
  };
  try { applySidebarCollapsed(localStorage.getItem("menyurat.sidebarCollapsed") === "1"); } catch {}
  on("sidebarCollapseBtn", "click", () => {
    const shell = $("appShell");
    const next = !(shell && shell.dataset.collapsed === "true");
    applySidebarCollapsed(next);
    try { localStorage.setItem("menyurat.sidebarCollapsed", next ? "1" : "0"); } catch {}
  });
  on("themeToggle", "change", (e) => setTheme(e.target.checked ? "dark" : "light"));
  on("qrBtn", "click", () => { if (state.address) openQr(state.address); });
  on("noteBtn", "click", () => { if (state.address) openNoteDialog(state.address, state.note || ""); });
  on("openMatrixBtn", "click", () => { if (state.address) jumpToMatrixForAddress(state.address); });
  on("addrMoreMenu", "click", (e) => { if (e.target.closest(".menu-item")) e.currentTarget.open = false; });
  on("noteCancel", "click", () => { const d = $("noteDlg"); if (d) d.close(); });
  on("noteSave", "click", async () => {
    const d = $("noteDlg"); if (!d) return;
    const address = d.dataset.addr; if (!address) return;
    const note = ($("noteInput") && $("noteInput").value || "").trim();
    try {
      const j = await api("/api/inbox/" + encodeURIComponent(address), {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ note })
      });
      d.close();
      if (state.address === address) {
        state.note = j.note || null;
        if ($("addrNoteChip")) {
          $("addrNoteChip").textContent = state.note || "";
          $("addrNoteChip").hidden = !state.note;
        }
      }
      toast(j.note ? "Label disimpan" : "Label dihapus");
      loadAddresses();
      loadMatrix({ silent: true });
    } catch (e) { toast("Gagal menyimpan label: " + e.message, true); }
  });
  on("noteInput", "keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); $("noteSave").click(); } });
  on("exportBtn", "click", () => { if (state.address) openExport(state.address); });
  on("qrTop", "click", () => { if (state.address) openQr(state.address); });
  on("exportTop", "click", () => { if (state.address) openExport(state.address); });
  on("qrClose", "click", () => { const d = $("qrDlg"); if (d) d.close(); });
  on("expClose", "click", () => { const d = $("exportDlg"); if (d) d.close(); });
  on("expJson", "click", () => doExport("json"));
  on("expCsv", "click", () => doExport("csv"));
  on("expZip", "click", () => doExport("zip"));
  on("whClose", "click", () => { const d = $("whDlg"); if (d) d.close(); });
  on("whAdd", "click", addWebhook);
  on("annBtn", "click", createAnnouncement);
  on("addrSearch", "input", (e) => {
    state.addrQuery = e.target.value;
    state.addrPage = 1;
    if (state.sel && state.sel.size) { state.sel.clear(); syncBulkBar(); }
    renderAddresses();
  });
  on("addrPinFilter", "click", () => {
    state.addrPinOnly = !state.addrPinOnly;
    state.addrPage = 1;
    if (state.sel && state.sel.size) { state.sel.clear(); syncBulkBar(); }
    renderAddresses();
  });
  on("domainFavBtn", "click", () => {
    const sel = $("domainSelect");
    if (sel && sel.value) toggleFavDomain(sel.value);
  });
  on("mxDomainFavBtn", "click", () => {
    const sel = $("mxDomain");
    if (sel && sel.value) toggleFavDomain(sel.value);
  });
  on("mxDomain", "change", (e) => {
    store.domain = e.target.value;
    renderDomainControls();
  });
  on("mxSpawnBtn", "click", () => spawnMatrixAccount());
  on("mxService", "keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); spawnMatrixAccount(); } });
  on("mxSyncBtn", "click", syncMatrixNow);
  document.querySelectorAll("[data-mx-quick]").forEach((b) =>
    b.addEventListener("click", () => spawnMatrixAccount(b.dataset.mxQuick, b.dataset.mxDays)));
  let _mxSearchTimer = null;
  on("mxSearch", "input", (e) => {
    state.mxQuery = e.target.value;
    state.mxPage = 1;
    state.mxSel.clear();
    syncMxBulkBar();
    if (_mxSearchTimer) clearTimeout(_mxSearchTimer);
    _mxSearchTimer = setTimeout(() => loadMatrix({ silent: true }), 250);
  });
  on("mxSelAll", "change", (e) => {
    const checked = !!e.target.checked;
    for (const a of state.matrixList || []) {
      if (checked) state.mxSel.add(a.id); else state.mxSel.delete(a.id);
    }
    wrapMxCheckboxes();
    syncMxBulkBar();
  });
  function wrapMxCheckboxes(){
    document.querySelectorAll("[data-mx-chk]").forEach((cb) => {
      cb.checked = state.mxSel.has(cb.dataset.mxChk);
    });
  }
  on("mxBulkActive", "click", () => runMatrixBulk("status", "active"));
  on("mxBulkCooldown", "click", () => runMatrixBulk("status", "cooldown"));
  on("mxBulkBurned", "click", () => runMatrixBulk("status", "burned"));
  on("mxBulkDel", "click", () => runMatrixBulk("delete"));
  on("mxBulkClear", "click", () => { state.mxSel.clear(); wrapMxCheckboxes(); syncMxBulkBar(); });
  on("mxBatchCopyBtn", "click", async () => {
    const txt = state._lastBatchText || ($("mxBatchPre") ? $("mxBatchPre").textContent : "");
    if (!txt) return;
    try {
      await navigator.clipboard.writeText(txt);
      flashCopied($("mxBatchCopyBtn"));
      toast("Batch email:password disalin");
    } catch { toast("Gagal menyalin", true); }
  });
  on("mxBatchCloseBtn", "click", () => {
    state._lastBatchText = "";
    if ($("mxBatchPre")) $("mxBatchPre").textContent = "";
    if ($("mxBatchOut")) $("mxBatchOut").hidden = true;
  });
  on("mxRefreshAllBtn", "click", () => { loadMatrix(); toast("Memperbarui semua OTP Matrix…"); });
  on("mxExportJson", "click", () => exportMatrixVault("json"));
  on("mxExportCsv", "click", () => exportMatrixVault("csv"));
  on("mxeGenPass", "click", async () => {
    const pw = clientGenStrongPass(18);
    if ($("mxePass")) $("mxePass").value = pw;
    try { await navigator.clipboard.writeText(pw); } catch {}
    toast("Password 18-char dibuat & disalin");
  });
  on("mxeCancel", "click", () => { const d = $("matrixEditDlg"); if (d) d.close(); });
  if ($("matrixEditDlg")) {
    $("matrixEditDlg").addEventListener("close", () => {
      const d = $("matrixEditDlg");
      if (d) d.dataset.mxId = "";
      for (const id of ["mxePass", "mxeTotp", "mxeApiKey", "mxeRecovery"]) {
        const el = $(id);
        if (el) el.value = "";
      }
    });
  }
  on("mxeSave", "click", saveMatrixEdit);
  on("bulkExtend", "click", () => {
    const role = state.me ? state.me.role : "member";
    bulkPatch(role === "member" ? { days: 0 } : { ttl: 1209600 });
  });
  on("bulkPin", "click", () => bulkPatch({ favorite: true }));
  on("bulkUnpin", "click", () => bulkPatch({ favorite: false }));
  on("bulkDel", "click", bulkDelete);
  on("bulkExport", "click", bulkExport);
  on("createBtn", "click", () => createInbox($("localInput").value, null, ($("setupTtlWrap") && !$("setupTtlWrap").hidden) ? $("setupTtl").value : null, null, $("setupRegion") ? $("setupRegion").value : "random"));
  on("localInput", "keydown", (e) => { if (e.key === "Enter") createInbox($("localInput").value, null, ($("setupTtlWrap") && !$("setupTtlWrap").hidden) ? $("setupTtl").value : null, null, $("setupRegion") ? $("setupRegion").value : "random"); });
  on("copyBtn", "click", copyAddress);
  on("extendBtn", "click", () => { if (state.address) openTtlDialog(state.address); });
  on("copyTop", "click", copyAddress);
  on("refreshBtn", "click", () => {
    if (state.view === "all") { loadAllInbox(); loadAddresses(); return; }
    if (state.view === "matrix") { loadMatrix(); return; }
    if (state.view === "addresses") { loadAddresses(); return; }
    if (state.view === "domains") { loadDomains(); loadAdminDomains(); return; }
    if (state.view === "account") { loadKeys(); loadTOTP(); loadPasskeys(); loadTelegramSettings(); loadSessions(); return; }
    if (state.view === "users" && isStaff()) { loadUsers(); return; }
    if (state.view === "audit" && isStaff()) { loadAudit(); return; }
    if (state.view === "dashboard" && isStaff()) { loadDashboard(); return; }
    loadInbox();
    loadAllInbox({ silent: true });
    if (isStaff()) loadUsers();
  });
  on("menuBtn", "click", openNav);
  on("navClose", "click", closeNav);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && $("navSheet") && $("navSheet").dataset.open === "true") {
      e.preventDefault();
      closeNav();
    }
  });
  on("searchInput", "input", (e) => {
    if (state.view === "all") {
      state.allQuery = e.target.value;
      if ($("allMobileSearchInput") && $("allMobileSearchInput").value !== state.allQuery) $("allMobileSearchInput").value = state.allQuery;
      renderAllList();
      return;
    }
    state.query = e.target.value;
    if ($("mobileSearchInput") && $("mobileSearchInput").value !== state.query) $("mobileSearchInput").value = state.query;
    renderList();
  });
  on("mobileSearchInput", "input", (e) => {
    state.query = e.target.value;
    if ($("searchInput") && $("searchInput").value !== state.query) $("searchInput").value = state.query;
    renderList();
  });
  on("allMobileSearchInput", "input", (e) => {
    state.allQuery = e.target.value;
    if ($("searchInput") && state.view === "all" && $("searchInput").value !== state.allQuery) $("searchInput").value = state.allQuery;
    renderAllList();
  });
  on("allAddrFilter", "change", (e) => {
    state.allAddrFilter = e.target.value || "";
    renderAllList();
  });
  const setAllFilter = (f) => {
    state.allFilter = f;
    [["allTabAll","all"],["allTabPrimary","primary"],["allTabPromo","promo"],["allTabSpam","spam"],["allTabUnread","unread"]].forEach(([id, val]) => {
      if ($(id)) $(id).setAttribute("aria-selected", String(f === val));
    });
    renderAllList();
  };
  on("allTabAll", "click", () => setAllFilter("all"));
  on("allTabPrimary", "click", () => setAllFilter("primary"));
  on("allTabPromo", "click", () => setAllFilter("promo"));
  on("allTabSpam", "click", () => setAllFilter("spam"));
  on("allTabUnread", "click", () => setAllFilter("unread"));
  on("allMarkAllReadBtn", "click", () => {
    if (!state.allMessages.length) return;
    for (const m of state.allMessages) markMsgRead(m.inbox, m.id);
    store.read = state.read;
    renderAllList(); renderList(); renderTitle();
    api("/api/my/messages/read-all", { method: "POST" }).catch(() => {});
    toast("Semua pesan di All Inbox ditandai sudah dibaca");
  });
  const setInboxFilter = (f) => {
    state.filter = f;
    [["tabAll","all"],["tabPrimary","primary"],["tabPromo","promo"],["tabSpam","spam"],["tabUnread","unread"]].forEach(([id, val]) => {
      if ($(id)) $(id).setAttribute("aria-selected", String(f === val));
    });
    renderList();
  };
  on("tabAll", "click", () => setInboxFilter("all"));
  on("tabPrimary", "click", () => setInboxFilter("primary"));
  on("tabPromo", "click", () => setInboxFilter("promo"));
  on("tabSpam", "click", () => setInboxFilter("spam"));
  on("tabUnread", "click", () => setInboxFilter("unread"));
  on("revokeOtherSessionsBtn", "click", async () => {
    const msg = $("sessionsMsg"); if (msg) msg.hidden = true;
    try {
      const j = await api("/api/auth/sessions", { method: "DELETE" });
      if (msg) showMsg(msg, j.revoked ? (j.revoked + " sesi lain dicabut.") : "Tidak ada sesi lain.", "ok");
      loadSessions();
    } catch (e) {
      if (msg) showMsg(msg, "Gagal mencabut sesi: " + e.message, "err");
    }
  });
  on("passkeyAddBtn", "click", registerPasskey);
  on("markAllReadBtn", "click", () => {
    if (!state.messages.length) return;
    for (const m of state.messages) markMsgRead(state.address, m.id);
    store.read = state.read;
    renderList(); renderAllList(); renderTitle();
    if (state.address) api("/api/inbox/" + encodeURIComponent(state.address) + "/read-all", { method: "POST" }).catch(() => {});
    toast("Semua pesan ditandai sudah dibaca");
  });
  on("clearMsgsBtn", "click", async () => {
    if (!state.address || !state.messages.length) return;
    if (!confirm("Kosongkan semua (" + state.messages.length + ") pesan di " + state.address + "? Alamat inbox tetap aktif.")) return;
    try {
      const clearedAddr = state.address.toLowerCase();
      await api("/api/inbox/" + encodeURIComponent(state.address) + "/messages", { method: "DELETE" });
      for (const m of state.messages) unmarkMsgRead(clearedAddr, m.id);
      store.read = state.read;
      state.messages = [];
      state.selected = null;
      const beforeAll = (state.allMessages || []).length;
      state.allMessages = (state.allMessages || []).filter((m) => (m.inbox || "").toLowerCase() !== clearedAddr);
      const removedAll = beforeAll - state.allMessages.length;
      if (removedAll > 0 && state.allTotal > 0) state.allTotal = Math.max(0, state.allTotal - removedAll);
      if ((state.allSelectedAddr || "").toLowerCase() === clearedAddr) {
        state.allSelected = null;
        state.allSelectedAddr = "";
      }
      renderList(); renderAllList(); renderTitle(); renderEmptyRead(); renderAllEmptyRead();
      loadAddresses();
      loadMatrix({ silent: true });
      toast("Semua pesan di inbox dikosongkan");
    } catch (e) {
      toast("Gagal mengosongkan pesan: " + e.message, true);
    }
  });
  on("domainSelect", "change", (e) => { store.domain = e.target.value; renderDomainControls(); });
  on("cuBtn", "click", createUser);
  on("keyBtn", "click", createKey);
  on("pwBtn", "click", changePassword);
  on("ndBtn", "click", addDomain);
  on("uAll", "click", () => { state.userFilter = "all"; userTab("uAll","uPending","uApproved"); renderUsers(); });
  on("uPending", "click", () => { state.userFilter = "pending"; userTab("uPending","uAll","uApproved"); renderUsers(); });
  on("uApproved", "click", () => { state.userFilter = "approved"; userTab("uApproved","uAll","uPending"); renderUsers(); });
  on("tgSaveBtn", "click", () => saveTelegramSettings());
  on("tgTestBtn", "click", testTelegramSettings);
  on("tgDelBtn", "click", deleteTelegramSettings);
  on("composeOpenBtn", "click", () => openComposeModal());
  on("cmpCancel", "click", () => $("composeDlg")?.close());
  on("composeForm", "submit", sendOutboundEmail);
  on("cmpClearSent", "click", async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!confirm("Hapus seluruh riwayat email terkirim?")) return;
    try {
      await api("/api/send", { method: "DELETE" });
      toast("Riwayat terkirim dihapus");
      await loadSentHistory();
    } catch (err) {
      toast("Gagal: " + err.message, true);
    }
  });
  on("cmpBody", "keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      $("composeForm")?.requestSubmit();
    }
  });
}

on("mobileLoginJump", "click", (e) => {
  e.preventDefault();
  const c = $("authCard") || $("loginForm");
  if (c) {
    try { c.scrollIntoView({ behavior: "smooth", block: "start" }); } catch {}
  }
  setTimeout(() => { if ($("loginEmail")) $("loginEmail").focus(); }, 150);
});

document.addEventListener("click", (e) => {
  document.querySelectorAll("details.rowmenu[open], details.more[open]").forEach((d) => {
    if (!d.contains(e.target) || e.target.closest(".menu-item, [data-qr], [data-export], [data-wh], [data-pin], [data-log], [data-del]")) {
      d.removeAttribute("open");
    }
  });
});
function userTab(on, ...off){ $(on).setAttribute("aria-selected","true"); off.forEach((x) => $(x).setAttribute("aria-selected","false")); }

/* ---------- tema ---------- */
function applyTheme(t){
  document.documentElement.dataset.theme = t;
  const cb = $("themeToggle"); if (cb) cb.checked = t === "dark";
  const m = document.querySelector('meta[name="theme-color"]');
  if (m) m.content = t === "dark" ? "#0f0e0c" : "#efeae0";
}
function setTheme(t){ try { localStorage.setItem("menyurat.theme2", t); } catch {} applyTheme(t); }
applyTheme(document.documentElement.dataset.theme === "dark" ? "dark" : "light");

/* ---------- banner pengumuman (hanya untuk user yang sudah login) ---------- */
async function loadBanner(){
  if (!state.me) return;
  const el = $("banner");
  if (!el) return;
  try {
    const j = await api("/api/announcement");
    const a = j && j.announcement;
    if (!a || !a.message) { el.hidden = true; return; }
    const lvl = ["info", "warning", "critical"].includes(a.level) ? a.level : "info";
    el.className = "banner" + (lvl !== "info" ? " " + lvl : "");
    el.innerHTML = '<span class="banner-text">' + esc(a.message) + '</span>' +
      '<button class="banner-x" type="button" aria-label="Tutup">&times;</button>';
    el.hidden = false;
    const x = el.querySelector(".banner-x");
    if (x) x.addEventListener("click", () => { el.hidden = true; });
  } catch { el.hidden = true; }
}

/* ---------- ringkasan (staff) ---------- */
async function loadDashboard(){
  if (!isStaff()) return;
  try { state.stats = await api("/api/admin/stats?days=14"); } catch { state.stats = null; }
  renderStats();
  loadAnnouncements();
}
let _statsMode = "all";
function niceChartMax(v){
  if (v <= 5) return 5;
  if (v <= 10) return 10;
  const mag = Math.pow(10, Math.floor(Math.log10(v)));
  const norm = v / mag;
  const step = norm <= 1.5 ? 1.5 : norm <= 2 ? 2 : norm <= 3 ? 3 : norm <= 5 ? 5 : 10;
  return Math.ceil(step * mag);
}
function renderStats(){
  const g = $("statGrid"), bars = $("statsBars"), dom = $("statsDomains"), sumEl = $("statsSummary");
  if (!g) return;
  const s = state.stats;
  if (!s) {
    g.innerHTML = '<div class="empty-box">Gagal memuat statistik.</div>';
    if (bars) bars.innerHTML = "";
    if (dom) dom.innerHTML = "";
    if (sumEl) sumEl.textContent = "";
    return;
  }
  const t = s.totals || {};
  g.innerHTML = [
    ["Alamat aktif", t.inboxes ?? 0],
    ["Email tersimpan", t.messages ?? 0],
    ["Pengguna", t.users ?? 0],
    ["Menunggu persetujuan", t.pending ?? 0]
  ].map(([k, v]) => '<div class="stat"><div class="stat-k">' + k + '</div><div class="stat-v">' + Number(v).toLocaleString("id-ID") + "</div></div>").join("");

  const tabs = $("statsModeTabs");
  if (tabs && !tabs.dataset.bound) {
    tabs.dataset.bound = "1";
    tabs.querySelectorAll("[data-stats-mode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        _statsMode = btn.dataset.statsMode || "all";
        tabs.querySelectorAll("[data-stats-mode]").forEach((b) =>
          b.setAttribute("aria-pressed", String(b === btn)));
        renderStats();
      });
    });
  }

  const span = Math.max(1, parseInt(s.days || "14", 10) || 14);
  const map = new Map((s.by_day || []).map((d) => [d.day, d]));
  const series = [];
  let sumInboxes = 0, sumMessages = 0;
  for (let i = span - 1; i >= 0; i--) {
    const dt = new Date(Date.now() - i * 86400000);
    const key = dt.toISOString().slice(0, 10);
    const row = map.get(key) || { day: key, inboxes: 0, messages: 0 };
    sumInboxes += Number(row.inboxes || 0);
    sumMessages += Number(row.messages || 0);
    series.push(row);
  }
  if (sumEl) sumEl.textContent = `Total ${span}d: ${sumInboxes} inbox · ${sumMessages} email`;

  const rawMax = Math.max(1, ...series.map((d) => {
    if (_statsMode === "inboxes") return d.inboxes || 0;
    if (_statsMode === "messages") return d.messages || 0;
    return Math.max(d.inboxes || 0, d.messages || 0);
  }));
  const yMax = niceChartMax(rawMax);

  if (bars) {
    if (!window._statsResizeBound) {
      window._statsResizeBound = true;
      let rt = null;
      window.addEventListener("resize", () => {
        if (state.view !== "dashboard" || !state.stats) return;
        clearTimeout(rt);
        rt = setTimeout(renderStats, 120);
      });
    }
    const W = Math.max(360, Math.round(bars.clientWidth || 760));
    const H = 220, padL = 36, padR = 10, padT = 10, padB = 26;
    const plotW = W - padL - padR, plotH = H - padT - padB;
    const colW = plotW / series.length;
    const gridLines = [0, 0.333, 0.667, 1].map((f) => {
      const y = (padT + plotH * (1 - f)).toFixed(1);
      const val = Math.round(yMax * f);
      const cls = f === 0 ? "chart-axis-line" : "chart-grid-line";
      return `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" class="${cls}"/>`
        + `<text x="${padL - 8}" y="${Number(y) + 3.5}" text-anchor="end" class="chart-tick">${val}</text>`;
    }).join("");

    const cols = series.map((d, idx) => {
      const x0 = padL + idx * colW;
      const cx = x0 + colW / 2;
      const inb = Number(d.inboxes || 0), msg = Number(d.messages || 0);
      const hInb = inb > 0 ? Math.max(3, (inb / yMax) * plotH) : 2;
      const hMsg = msg > 0 ? Math.max(3, (msg / yMax) * plotH) : 2;
      const bw = _statsMode === "all" ? Math.min(16, Math.max(6, (colW - 14) / 2)) : Math.min(28, Math.max(10, colW - 16));
      let rects = "";
      if (_statsMode === "all") {
        const gap = 3;
        const bx1 = cx - bw - gap / 2, bx2 = cx + gap / 2;
        rects += `<rect x="${bx1.toFixed(1)}" y="${(padT + plotH - hInb).toFixed(1)}" width="${bw.toFixed(1)}" height="${hInb.toFixed(1)}" rx="3" class="${inb > 0 ? "chart-bar-inbox" : "chart-bar-zero"}"/>`;
        rects += `<rect x="${bx2.toFixed(1)}" y="${(padT + plotH - hMsg).toFixed(1)}" width="${bw.toFixed(1)}" height="${hMsg.toFixed(1)}" rx="3" class="${msg > 0 ? "chart-bar-msg" : "chart-bar-zero"}"/>`;
      } else if (_statsMode === "inboxes") {
        const bx = cx - bw / 2;
        rects += `<rect x="${bx.toFixed(1)}" y="${(padT + plotH - hInb).toFixed(1)}" width="${bw.toFixed(1)}" height="${hInb.toFixed(1)}" rx="3" class="${inb > 0 ? "chart-bar-inbox" : "chart-bar-zero"}"/>`;
      } else {
        const bx = cx - bw / 2;
        rects += `<rect x="${bx.toFixed(1)}" y="${(padT + plotH - hMsg).toFixed(1)}" width="${bw.toFixed(1)}" height="${hMsg.toFixed(1)}" rx="3" class="${msg > 0 ? "chart-bar-msg" : "chart-bar-zero"}"/>`;
      }
      const showLbl = series.length <= 14 ? (window.innerWidth > 640 || (idx % 2 === 0 && idx < series.length - 2) || idx === series.length - 1) : idx % 2 === 0;
      const lbl = showLbl ? `<text x="${cx.toFixed(1)}" y="${H - 6}" text-anchor="middle" class="chart-tick">${esc((d.day || "").slice(5))}</text>` : "";
      return `<g class="chart-col-grp" data-day="${escAttr(d.day)}" data-inb="${inb}" data-msg="${msg}">`
        + `<rect x="${x0.toFixed(1)}" y="${padT}" width="${colW.toFixed(1)}" height="${plotH}" rx="4" class="chart-col-bg"/>`
        + rects + lbl
        + `<rect x="${x0.toFixed(1)}" y="${padT}" width="${colW.toFixed(1)}" height="${plotH + padB}" class="chart-col-hit"/></g>`;
    }).join("");

    bars.innerHTML = `<svg class="chart-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Grafik aktivitas 14 hari">${gridLines}${cols}</svg>`;
    let tip = document.getElementById("chartTip");
    if (!tip) {
      tip = document.createElement("div");
      tip.id = "chartTip";
      tip.className = "chart-tip";
      tip.hidden = true;
      document.body.appendChild(tip);
    }
    bars.querySelectorAll(".chart-col-grp").forEach((grp) => {
      const showTip = (ev) => {
        tip.innerHTML = `<strong>${esc(grp.dataset.day)}</strong><div>${esc(grp.dataset.inb)} inbox baru · ${esc(grp.dataset.msg)} email masuk</div>`;
        tip.hidden = false;
        const r = grp.getBoundingClientRect();
        const x = ev && ev.clientX ? ev.clientX : (r.left + r.width / 2);
        const y = ev && ev.clientY ? ev.clientY : r.top;
        tip.style.left = Math.min(window.innerWidth - tip.offsetWidth - 12, Math.max(12, x + 12)) + "px";
        tip.style.top = Math.max(12, y - tip.offsetHeight - 10) + "px";
      };
      grp.addEventListener("pointerenter", showTip);
      grp.addEventListener("pointermove", showTip);
      grp.addEventListener("pointerleave", () => { tip.hidden = true; });
    });
  }
  if (dom) {
    const ds = s.top_domains || [];
    const maxDom = Math.max(1, ...ds.map((d) => Number(d.inboxes || 0)));
    dom.innerHTML = ds.length
      ? ds.map((d) => {
          const cnt = Number(d.inboxes || 0);
          const pct = Math.max(4, Math.round((cnt / maxDom) * 100));
          return '<div class="drow2"><span class="name">@' + esc(d.domain) + '</span>'
            + '<span class="dom-bar-track" aria-hidden="true"><span class="dom-bar-fill" style="width:' + pct + '%"></span></span>'
            + '<span class="act"><span class="chip">' + cnt + " alamat</span></span></div>";
        }).join("")
      : '<div class="empty-box">Belum ada domain.</div>';
  }
}
async function loadAnnouncements(){
  if (!isStaff()) return;
  try {
    const j = await api("/api/admin/announcements");
    state.announcements = j.announcements || [];
  } catch { state.announcements = []; }
  renderAnnouncements();
}
function renderAnnouncements(){
  const wrap = $("annList"); if (!wrap) return;
  const rows = state.announcements || [];
  wrap.innerHTML = rows.length
    ? rows.map((a) => '<div class="annrow"><span class="ann-text">' + esc(a.message) + '</span>' +
        '<span class="meta"><span class="chip ' + (a.active ? "ok" : "no") + '">' + (a.active ? "aktif" : "nonaktif") + "</span></span>" +
        '<span class="acts"><button class="btn btn-sm" data-ann-toggle="' + a.id + '" data-active="' + (a.active ? "1" : "0") + '">' +
        (a.active ? "Nonaktifkan" : "Aktifkan") + '</button>' +
        '<button class="btn btn-sm" data-ann-del="' + a.id + '">Hapus</button></span></div>').join("")
    : '<div class="empty-box">Belum ada pengumuman.</div>';
  wrap.querySelectorAll("[data-ann-toggle]").forEach((b) =>
    b.addEventListener("click", async () => {
      try {
        await api("/api/admin/announcements/" + encodeURIComponent(b.dataset.annToggle), {
          method: "PATCH", headers: { "content-type": "application/json" },
          body: JSON.stringify({ active: b.dataset.active !== "1" })
        });
        await loadAnnouncements(); loadBanner();
      } catch (e) { toast("Gagal: " + e.message, true); }
    }));
  wrap.querySelectorAll("[data-ann-del]").forEach((b) =>
    b.addEventListener("click", async () => {
      if (!confirm("Hapus pengumuman ini?")) return;
      try {
        await api("/api/admin/announcements/" + encodeURIComponent(b.dataset.annDel), { method: "DELETE" });
        await loadAnnouncements(); loadBanner();
      } catch (e) { toast("Gagal: " + e.message, true); }
    }));
}
async function createAnnouncement(){
  const inp = $("annText"), msg = $("annMsg"), btn = $("annBtn");
  const text = (inp && inp.value || "").trim();
  if (!text) { if (msg) showMsg(msg, "Isi pengumuman dulu.", "err"); return; }
  if (btn) btn.disabled = true;
  try {
    await api("/api/admin/announcements", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ message: text, level: ($("annLevel") && $("annLevel").value) || "info" })
    });
    if (inp) inp.value = "";
    if (msg) {
      showMsg(msg, "Pengumuman tampil.", "ok");
      clearTimeout(createAnnouncement._t);
      createAnnouncement._t = setTimeout(() => { msg.hidden = true; msg.textContent = ""; }, 2500);
    }
    await loadAnnouncements(); loadBanner();
  } catch (e) { if (msg) showMsg(msg, "Gagal: " + e.message, "err"); }
  finally { if (btn) btn.disabled = false; }
}

/* ---------- QR ---------- */
function openQr(address){
  const dlg = $("qrDlg"); if (!dlg) return;
  $("qrAddr").textContent = address;
  if ($("qrLink")) $("qrLink").textContent = address;
  const img = $("qrImg");
  try {
    const qr = qrcode(0, "M");
    qr.addData(address);
    qr.make();
    img.src = qr.createDataURL(6, 2);
  } catch { img.removeAttribute("src"); }
  dlg.showModal();
}

/* ---------- ekspor ---------- */
function openExport(address){
  const dlg = $("exportDlg"); if (!dlg) return;
  $("expAddr").textContent = address;
  dlg.dataset.addr = address;
  dlg.showModal();
}
function doExport(fmt){
  const dlg = $("exportDlg"); if (!dlg) return;
  const address = dlg.dataset.addr; if (!address) return;
  dlg.close();
  const a = document.createElement("a");
  a.href = "/api/inbox/" + encodeURIComponent(address) + "/export?format=" + encodeURIComponent(fmt);
  a.rel = "noopener";
  document.body.appendChild(a); a.click(); a.remove();
  toast("Menyiapkan ekspor " + fmt.toUpperCase() + ".");
}

/* ---------- webhook ---------- */
async function openWebhook(address){
  const dlg = $("whDlg"); if (!dlg) return;
  $("whAddr").textContent = address;
  dlg.dataset.addr = address;
  $("whMsg").hidden = true;
  dlg.showModal();
  await loadWebhooks(address);
}
async function loadWebhooks(address){
  const wrap = $("whList"); if (!wrap) return;
  wrap.innerHTML = '<div class="empty-box">Memuat.</div>';
  try {
    const j = await api("/api/webhook/" + encodeURIComponent(address));
    const rows = j.webhooks || [];
    wrap.innerHTML = rows.length
      ? rows.map((w) => '<div class="drow2"><span class="name mono" style="word-break:break-all">' + esc(w.url) + '</span>' +
          '<span class="status"><span class="chip ' + (!w.active ? "no" : (w.last_status && w.last_status >= 200 && w.last_status < 300 ? "ok" : "no")) + '">' +
          (!w.active ? "Nonaktif" : (w.last_status === -1 ? "Timeout/Error" : (w.last_status === -2 ? "Diblokir (SSRF)" : (w.last_status ? "HTTP " + w.last_status : "belum dipanggil")))) + '</span></span>' +
          '<span class="act" style="display:flex;gap:6px;flex-wrap:wrap">' +
          '<button class="btn btn-sm" data-wh-test="' + escAttr(w.id) + '">Test</button>' +
          '<button class="btn btn-sm" data-wh-toggle="' + escAttr(w.id) + '" data-wh-next="' + (w.active ? "0" : "1") + '">' + (w.active ? "Nonaktifkan" : "Aktifkan") + '</button>' +
          '<button class="btn btn-sm" data-wh-del="' + escAttr(w.id) + '">Hapus</button></span></div>').join("")
      : '<div class="empty-box">Belum ada webhook.</div>';
    wrap.querySelectorAll("[data-wh-test]").forEach((b) =>
      b.addEventListener("click", async () => {
        b.disabled = true;
        try {
          const r = await api("/api/webhook/" + encodeURIComponent(address), {
            method: "PUT",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ id: b.dataset.whTest })
          });
          toast("Webhook test: HTTP " + (r.status || 200), !r.ok);
          await loadWebhooks(address);
        } catch (e) {
          toast("Webhook test gagal: " + e.message, true);
          await loadWebhooks(address);
        } finally { b.disabled = false; }
      }));
    wrap.querySelectorAll("[data-wh-toggle]").forEach((b) =>
      b.addEventListener("click", async () => {
        try {
          await api("/api/webhook/" + encodeURIComponent(address), {
            method: "PATCH",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ id: b.dataset.whToggle, active: b.dataset.whNext === "1" })
          });
          await loadWebhooks(address);
        } catch (e) { toast("Gagal: " + e.message, true); }
      }));
    wrap.querySelectorAll("[data-wh-del]").forEach((b) =>
      b.addEventListener("click", async () => {
        try {
          await api("/api/webhook/" + encodeURIComponent(address) + "?id=" + encodeURIComponent(b.dataset.whDel), { method: "DELETE" });
          await loadWebhooks(address);
        } catch (e) { toast("Gagal: " + e.message, true); }
      }));
  } catch (e) {
    wrap.innerHTML = '<div class="empty-box">Gagal memuat: ' + esc(e.message) + "</div>";
  }
}
async function addWebhook(){
  const dlg = $("whDlg"), msg = $("whMsg"), btn = $("whAdd");
  if (!dlg) return;
  const address = dlg.dataset.addr;
  const url = ($("whUrl") && $("whUrl").value || "").trim();
  if (!url) { if (msg) showMsg(msg, "URL wajib diisi.", "err"); return; }
  if (btn) btn.disabled = true;
  try {
    const j = await api("/api/webhook/" + encodeURIComponent(address), {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ url })
    });
    if (msg) showMsg(msg, "Webhook ditambahkan." + (j.secret ? " Simpan secret: " + j.secret : ""), "ok");
    if ($("whUrl")) $("whUrl").value = "";
    await loadWebhooks(address);
  } catch (e) { if (msg) showMsg(msg, "Gagal: " + e.message, "err"); }
  finally { if (btn) btn.disabled = false; }
}

/* ---------- aksi massal ---------- */
function syncBulkBar(){
  const bb = $("bulkBar"); if (!bb) return;
  const n = state.sel ? state.sel.size : 0;
  bb.hidden = n === 0;
  if ($("bulkCount")) $("bulkCount").textContent = n + " dipilih";
}
async function bulkPatch(body){
  const list = [...(state.sel || [])];
  if (!list.length || bulkPatch._busy) return;
  bulkPatch._busy = true;
  const barBtns = [...document.querySelectorAll("#bulkBar button")];
  barBtns.forEach((b) => { b.disabled = true; });
  let ok = 0, fail = 0;
  try {
    for (const address of list) {
      try {
        await api("/api/inbox/" + encodeURIComponent(address), {
          method: "PATCH", headers: { "content-type": "application/json" },
          body: JSON.stringify(body)
        });
        ok++;
      } catch { fail++; }
    }
    state.sel.clear();
    syncBulkBar();
    if (body && body.favorite === true && ok > 0) state.addrPage = 1;
    if (state.address && list.includes(state.address)) {
      if (body && typeof body.pinned === "boolean") {
        state.pinned = body.pinned;
        store.pinned = body.pinned;
      }
      loadInbox();
      tick();
      renderTitle();
    }
    const label = body && body.favorite === true
      ? "Dipin ke atas"
      : body && body.favorite === false
        ? "Pin dilepas"
        : "Diperbarui";
    toast(`${label}: ${ok}` + (fail ? `, gagal: ${fail}` : ""));
    loadAddresses();
  } finally {
    barBtns.forEach((b) => { b.disabled = false; });
    bulkPatch._busy = false;
  }
}
async function bulkDelete(){
  const list = [...(state.sel || [])];
  if (!list.length || bulkDelete._busy) return;
  if (!confirm("Hapus " + list.length + " alamat terpilih?")) return;
  bulkDelete._busy = true;
  const barBtns = [...document.querySelectorAll("#bulkBar button")];
  barBtns.forEach((b) => { b.disabled = true; });
  let ok = 0, fail = 0;
  const deletedList = [];
  try {
    for (const address of list) {
      try { await api("/api/inbox/" + encodeURIComponent(address), { method: "DELETE" }); ok++; deletedList.push(address); }
      catch { fail++; }
    }
  const delSet = new Set(deletedList.map((a) => a.toLowerCase()));
  const beforeAll = (state.allMessages || []).length;
  state.allMessages = (state.allMessages || []).filter((m) => !delSet.has((m.inbox || "").toLowerCase()));
  const removedAll = beforeAll - state.allMessages.length;
  if (removedAll > 0 && state.allTotal > 0) state.allTotal = Math.max(0, state.allTotal - removedAll);
  if (delSet.has((state.allSelectedAddr || "").toLowerCase())) {
    state.allSelected = null;
    state.allSelectedAddr = "";
  }
  if (state.address && deletedList.includes(state.address)) {
    state.address = ""; store.address = ""; state.expires = 0; store.expires = 0;
    state.pinned = false; store.pinned = false; state.note = null; state.persona = null; state.fixedPassword = null;
    state.messages = []; state.selected = null; state.seen = null; state.seenReady = false;
    clearTimeout(sseReconnectTimer);
    if (evtSource) { try { evtSource.close(); } catch {} evtSource = null; }
    setSseLive(false);
    render();
  }
  } finally {
    barBtns.forEach((b) => { b.disabled = false; });
    bulkDelete._busy = false;
  }
  state.sel.clear();
  syncBulkBar();
  renderAllList(); renderAllEmptyRead();
  toast("Dihapus: " + ok + (fail ? ", gagal: " + fail : ""));
  loadAddresses();
  loadMatrix({ silent: true });
}
async function bulkExport(){
  const list = [...(state.sel || [])];
  if (!list.length || bulkExport._busy) return;
  if (list.length > 10) {
    toast("Maksimal 10 alamat per ekspor agar tidak terkena batas rate limit.", true);
    return;
  }
  bulkExport._busy = true;
  const btn = $("bulkExport");
  if (btn) btn.disabled = true;
  toast("Menyiapkan ekspor " + list.length + " alamat.");
  try {
    for (const address of list) {
      if (!state.me) break;
      try {
        const res = await fetch("/api/inbox/" + encodeURIComponent(address) + "/export?format=json", { credentials: "same-origin" });
        if (res.status === 401) {
          resetClientSession({ expired: true });
          break;
        }
        if (res.status === 429) {
          toast("Terlalu banyak ekspor berurutan (429). Tunggu beberapa menit.", true);
          break;
        }
        if (!res.ok || !state.me) continue;
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = address.replace(/[@.]/g, "_") + ".json";
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      } catch {}
      await new Promise((r) => setTimeout(r, 250));
    }
  } finally {
    bulkExport._busy = false;
    if (btn) btn.disabled = false;
  }
}

/* ---------- region custom dropdown (stays inside viewport) ---------- */
function initRegionPickers(){
  const closeAll = (except) => {
    document.querySelectorAll(".region-dd-menu").forEach((m) => {
      if (m !== except) {
        m.hidden = true;
        if (m.previousElementSibling) m.previousElementSibling.setAttribute("aria-expanded", "false");
      }
    });
  };
  if (!window._regionDdDocBound) {
    window._regionDdDocBound = true;
    document.addEventListener("click", (e) => {
      if (!e.target.closest(".region-dd")) closeAll(null);
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        const openMenu = document.querySelector(".region-dd-menu:not([hidden])");
        if (openMenu) {
          e.preventDefault();
          e.stopPropagation();
          closeAll(null);
          if (openMenu.previousElementSibling) openMenu.previousElementSibling.focus();
        }
      }
    }, true);
  }
  document.querySelectorAll("select.region-select").forEach((sel) => {
    if (sel.dataset.enhanced === "1") return;
    sel.dataset.enhanced = "1";
    sel.hidden = true;

    const wrap = document.createElement("div");
    wrap.className = "region-dd";
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "region-dd-btn";
    btn.setAttribute("aria-haspopup", "listbox");
    btn.setAttribute("aria-expanded", "false");
    if (sel.id) {
      const assocLabel = document.querySelector(`label[for="${sel.id}"]`);
      if (assocLabel && assocLabel.textContent.trim()) btn.setAttribute("aria-label", assocLabel.textContent.trim());
    }
    const lbl = document.createElement("span");
    lbl.style.cssText = "overflow:hidden;text-overflow:ellipsis;white-space:nowrap";
    const caret = document.createElement("span");
    caret.setAttribute("aria-hidden", "true");
    caret.style.cssText = "display:inline-flex;align-items:center;color:var(--muted);flex:none";
    caret.innerHTML = '<svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M3 4.5L6 7.5L9 4.5" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    btn.append(lbl, caret);

    const menu = document.createElement("div");
    menu.className = "region-dd-menu";
    menu.hidden = true;
    menu.setAttribute("role", "listbox");

    const syncUi = () => {
      const cur = sel.options[sel.selectedIndex] || sel.options[0];
      lbl.textContent = cur ? cur.textContent : "";
      menu.querySelectorAll(".region-dd-opt").forEach((o) => {
        o.setAttribute("aria-selected", String(o.dataset.val === sel.value));
      });
    };
    sel._syncRegionUi = syncUi;

    Array.from(sel.options).forEach((opt) => {
      const o = document.createElement("button");
      o.type = "button";
      o.className = "region-dd-opt";
      o.dataset.val = opt.value;
      o.textContent = opt.textContent;
      o.setAttribute("role", "option");
      o.addEventListener("click", () => {
        const changed = sel.value !== opt.value;
        sel.value = opt.value;
        syncUi();
        menu.hidden = true;
        btn.setAttribute("aria-expanded", "false");
        btn.focus();
        if (changed) sel.dispatchEvent(new Event("change", { bubbles: true }));
      });
      o.addEventListener("keydown", (ev) => {
        const opts = [...menu.querySelectorAll(".region-dd-opt")];
        const idx = opts.indexOf(o);
        if (ev.key === "ArrowDown") {
          ev.preventDefault();
          opts[(idx + 1) % opts.length].focus();
        } else if (ev.key === "ArrowUp") {
          ev.preventDefault();
          opts[(idx - 1 + opts.length) % opts.length].focus();
        }
      });
      menu.appendChild(o);
    });

    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const willOpen = menu.hidden;
      closeAll(willOpen ? menu : null);
      if (!willOpen) { menu.hidden = true; btn.setAttribute("aria-expanded", "false"); return; }
      const rect = btn.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom;
      menu.classList.toggle("open-up", spaceBelow < 225 && rect.top > spaceBelow);
      menu.hidden = false;
      btn.setAttribute("aria-expanded", "true");
    });

    sel.addEventListener("change", syncUi);
    syncUi();
    wrap.append(btn, menu);
    sel.insertAdjacentElement("afterend", wrap);
  });
}

/* ---------- Telegram Bot & Outbound Resend ---------- */
async function loadTelegramSettings(){
  if (!$("telegramPanel")) return;
  try {
    const j = await api("/api/telegram");
    if ($("tgChatId")) $("tgChatId").value = j.chat_id || "";
    if ($("tgEnabled")) $("tgEnabled").checked = j.enabled !== false;
    if ($("tgOtpOnly")) $("tgOtpOnly").checked = Boolean(j.otp_only);
    if ($("tgSkipSpam")) $("tgSkipSpam").checked = j.skip_spam !== false;
    if ($("tgBotToken")) {
      $("tgBotToken").value = "";
      $("tgBotToken").placeholder = j.configured ? "Token tersimpan (kosongkan jika tidak diubah)" : "Bot Token (mis. 123456789:AA...)";
    }
  } catch {}
}

function setTgBusy(busy){
  for (const id of ["tgSaveBtn", "tgTestBtn", "tgDelBtn"]) {
    if ($(id)) $(id).disabled = Boolean(busy);
  }
}

const OUTBOUND_ERR_MAP = {
  telegram_not_configured: "Simpan Bot Token dan Chat ID terlebih dahulu.",
  telegram_failed: "Gagal mengirim pesan ke Bot Telegram.",
  resend_unconfigured: "Pengiriman keluar belum diaktifkan (RESEND_API_KEY belum diset).",
  resend_failed: "Gagal mengirim email keluar.",
  from_not_owned: "Alamat pengirim harus milik Anda dan masih aktif.",
  too_many_requests: "Terlalu banyak permintaan. Coba lagi beberapa saat.",
  session_required: "Aksi ini memerlukan sesi login browser."
};

async function saveTelegramSettings(opts = {}){
  const msg = $("tgMsg");
  if (msg && !opts.silent) msg.hidden = true;
  setTgBusy(true);
  try {
    await api("/api/telegram", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        bot_token: ($("tgBotToken")?.value || "").trim() || undefined,
        chat_id: ($("tgChatId")?.value || "").trim(),
        enabled: Boolean($("tgEnabled")?.checked),
        otp_only: Boolean($("tgOtpOnly")?.checked),
        skip_spam: Boolean($("tgSkipSpam")?.checked),
      }),
    });
    if ($("tgBotToken")) $("tgBotToken").value = "";
    if (!opts.silent) toast("Pengaturan Telegram disimpan");
    await loadTelegramSettings();
    return true;
  } catch (e) {
    if (msg) showMsg(msg, e.note || OUTBOUND_ERR_MAP[e.code] || e.message || "Gagal menyimpan pengaturan Telegram.", "err");
    return false;
  } finally {
    setTgBusy(false);
  }
}

async function testTelegramSettings(){
  const msg = $("tgMsg");
  if (msg) msg.hidden = true;
  if (($("tgBotToken")?.value || "").trim() || ($("tgChatId")?.value || "").trim()) {
    const saved = await saveTelegramSettings({ silent: true });
    if (!saved) return;
  }
  setTgBusy(true);
  try {
    await api("/api/telegram/test", { method: "POST" });
    if (msg) showMsg(msg, "Pesan tes berhasil dikirim ke Telegram!", "ok");
  } catch (e) {
    if (msg) showMsg(msg, e.note || OUTBOUND_ERR_MAP[e.code] || e.message || "Gagal mengirim tes Telegram.", "err");
  } finally {
    setTgBusy(false);
  }
}

async function deleteTelegramSettings(){
  if (!confirm("Hapus konfigurasi Bot Telegram dari akun Anda?")) return;
  const msg = $("tgMsg");
  if (msg) msg.hidden = true;
  setTgBusy(true);
  try {
    await api("/api/telegram", { method: "DELETE" });
    if ($("tgBotToken")) $("tgBotToken").value = "";
    if ($("tgChatId")) $("tgChatId").value = "";
    toast("Notifikasi Telegram dihapus");
    await loadTelegramSettings();
  } catch (e) {
    if (msg) showMsg(msg, e.note || OUTBOUND_ERR_MAP[e.code] || e.message || "Gagal menghapus pengaturan.", "err");
  } finally {
    setTgBusy(false);
  }
}

async function loadSentHistory(){
  const listEl = $("cmpSentList"), cntEl = $("cmpSentCount"), msg = $("cmpMsg"), btn = $("cmpSend");
  try {
    const j = await api("/api/send");
    const rows = j.sent || [];
    if (cntEl) cntEl.textContent = String(rows.length);
    if (listEl) {
      listEl.innerHTML = rows.length
        ? rows.map((s) => `<div class="drow2"><span class="name"><b>${esc(s.to_addr)}</b> — ${esc(s.subject)}</span><span class="def">${fmtDate(s.created_at)}</span></div>`).join("")
        : '<div class="hint">Belum ada riwayat email terkirim.</div>';
    }
    if (j.configured === false) {
      if (msg) showMsg(msg, "Layanan pengiriman keluar belum aktif (RESEND_API_KEY belum dikonfigurasi).", "err");
      if (btn) btn.disabled = true;
    }
  } catch {}
}

async function openComposeModal(prefill = {}){
  const dlg = $("composeDlg"), sel = $("cmpFrom"), msg = $("cmpMsg"), btn = $("cmpSend");
  if (!dlg || !sel) return;
  if (msg) msg.hidden = true;
  const applyOptions = (list) => {
    sel.innerHTML = list.length
      ? list.map((b) => `<option value="${escAttr(b.address)}">${esc(b.address)}</option>`).join("")
      : '<option value="">Belum ada inbox aktif</option>';
    if (btn) btn.disabled = list.length === 0;
    if (prefill.from) {
      if (![...sel.options].some((o) => o.value === prefill.from) && list.some((b) => b.address === prefill.from)) {
        const opt = document.createElement("option");
        opt.value = prefill.from;
        opt.textContent = prefill.from;
        sel.appendChild(opt);
      }
      if ([...sel.options].some((o) => o.value === prefill.from)) sel.value = prefill.from;
    } else if (state.address && [...sel.options].some((o) => o.value === state.address)) sel.value = state.address;
  };
  const cached = (state.addressList || []).filter((b) => b.expires_at > Date.now() || b.pinned);
  applyOptions(cached.length ? cached : (state.address ? [{ address: state.address }] : []));
  if ($("cmpTo")) $("cmpTo").value = prefill.to || "";
  if ($("cmpSubject")) $("cmpSubject").value = prefill.subject || "";
  if ($("cmpBody")) $("cmpBody").value = prefill.text || "";
  dlg.dataset.inReplyTo = prefill.in_reply_to || "";
  if (!dlg.open) dlg.showModal();
  setTimeout(() => {
    if (prefill.to && $("cmpBody")) $("cmpBody").focus();
    else if ($("cmpTo")) $("cmpTo").focus();
  }, 20);
  try {
    const j = await api("/api/my/inboxes");
    applyOptions(j.inboxes || []);
  } catch {}
  loadSentHistory();
}

async function sendOutboundEmail(e){
  if (e) e.preventDefault();
  if (sendOutboundEmail._busy) return;
  const dlg = $("composeDlg"), msg = $("cmpMsg"), btn = $("cmpSend");
  const fromVal = $("cmpFrom")?.value || "";
  if (!fromVal) {
    if (msg) showMsg(msg, "Buat atau pilih inbox aktif terlebih dahulu.", "err");
    return;
  }
  sendOutboundEmail._busy = true;
  if (msg) msg.hidden = true;
  if (btn) btn.disabled = true;
  try {
    await api("/api/send", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        from: fromVal,
        to: ($("cmpTo")?.value || "").trim(),
        subject: ($("cmpSubject")?.value || "").trim(),
        text: ($("cmpBody")?.value || "").trim(),
        in_reply_to: dlg?.dataset?.inReplyTo || undefined,
      }),
    });
    if (dlg) dlg.close();
    toast("Email berhasil dikirim!");
  } catch (err) {
    if (msg) showMsg(msg, err.note || OUTBOUND_ERR_MAP[err.code] || err.message || "Gagal mengirim email.", "err");
  } finally {
    sendOutboundEmail._busy = false;
    if (btn) btn.disabled = false;
  }
}

/* ---------- boot ---------- */
(async function boot(){
  applyI18n(document);
  on("authLangBtn", "click", () => {
    setLang(getLang() === "en" ? "id" : "en");
  });
  on("authThemeBtn", "click", () => {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    setTheme(next);
  });
  document.addEventListener("keydown", (e) => {
    if (!state.me || e.ctrlKey || e.metaKey || e.altKey) return;
    const tag = (e.target && e.target.tagName) || "";
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || (e.target && e.target.isContentEditable)) return;
    if (document.querySelector("dialog[open]")) return;
    if (e.key === "/") {
      e.preventDefault();
      const target = state.view === "matrix" ? $("mxSearch") : $("searchInput");
      if (target) target.focus();
    } else if (e.key === "c" && state.view === "inbox" && state.address) {
      e.preventDefault();
      copyAddress();
    } else if (e.key === "r") {
      e.preventDefault();
      if (state.view === "inbox" && state.address) loadInbox();
      else if (state.view === "all") loadAllInbox();
      else if (state.view === "matrix") loadMatrix();
      else if (state.view === "addresses") loadAddresses();
    } else if (e.key === "Escape") {
      closeAcct();
      closeNav();
      document.querySelectorAll("details.rowmenu[open]").forEach((d) => { d.open = false; });
    }
  });
  initTurnstile();
  if ($("passkeyLoginBtn") && window.PublicKeyCredential) $("passkeyLoginBtn").hidden = false;
  on("passkeyLoginBtn", "click", loginWithPasskey);
  if ("serviceWorker" in navigator) { navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" }).catch(() => {}); }
  // izin audio dibuka pada interaksi pertama di halaman mana pun
  ["pointerdown","keydown","touchstart"].forEach((ev) =>
    document.addEventListener(ev, nsUnlock, { once: true, passive: true }));
  setInterval(tick, 1000);
  setInterval(() => { if (state.me && state.address && state.view !== "all" && !evtSource && !document.hidden) loadInbox(); }, 15000);
  setInterval(() => { if (state.me && state.view === "all" && !allEvtSource && !document.hidden) loadAllInbox({ silent: true }); }, 10000);
  setInterval(() => { if (state.me && state.view === "matrix" && !document.hidden && (!state.mxSel || state.mxSel.size === 0) && !document.querySelector("#matrixRows details.rowmenu[open]")) loadMatrix({ silent: true }); }, 8000);
  setInterval(() => { if (state.me && isStaff() && state.view === "users" && !document.hidden && !document.querySelector("#userTable details.rowmenu[open]")) loadUsers(); }, 20000);
  const rm = location.hash.match(/#\/reset\?token=(.+)$/);
  if (rm){
    let tok = rm[1];
    try { tok = decodeURIComponent(rm[1]); } catch {}
    $("resetToken").value = tok;
    try { history.replaceState(null, "", location.pathname + location.search); } catch {}
    authTab("reset");
    return;
  }
  try {
    const j = await api("/api/auth/me");
    if (j && j.user) {
      state.me = j.user;
      await enterApp();
    } else {
      authTab("login");
    }
  } catch {
    authTab("login");
  }
})();
