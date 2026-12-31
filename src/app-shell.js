// src/app-shell.js — Authenticated dashboard HTML shell (served only after /api/auth/me = 200)
export const APP_SHELL_HTML = `
<div class="app" id="appShell" hidden>
  <aside class="sidebar">
    <div class="brand">
      <span class="brand-mark" aria-hidden="true">
        <svg width="16" height="16" viewBox="0 0 20 20" fill="none">
          <path d="M2.5 5.5h15v9h-15z" stroke="currentColor" stroke-width="1.6"/>
          <path d="M2.5 6.2 10 11l7.5-4.8" stroke="currentColor" stroke-width="1.6"/>
        </svg>
      </span>
      <div class="brand-text">
        <div class="brand-name">menyurat</div>
        <div class="brand-sub" data-i18n="brand.sub">inbox sementara</div>
      </div>
      <button class="sidebar-collapse-btn" id="sidebarCollapseBtn" type="button" aria-expanded="true" aria-label="Ciutkan sidebar" title="Ciutkan sidebar">
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true"><rect x="2" y="2.5" width="12" height="11" rx="1.5" stroke="currentColor" stroke-width="1.35"/><path d="M6 2.5v11" stroke="currentColor" stroke-width="1.35"/></svg>
      </button>
    </div>

    <nav aria-label="Navigasi utama">
      <div class="nav-section" data-i18n="nav.mail">Surat</div>
      <a class="nav-item" href="#/inbox" data-nav="inbox" title="Inbox">
        <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true"><rect x="2" y="3.5" width="12" height="9" rx="1.5" stroke="currentColor" stroke-width="1.35"/><path d="m2.5 4.5 5.5 4 5.5-4" stroke="currentColor" stroke-width="1.35" stroke-linecap="round"/></svg>
        <span>Inbox</span><span class="n" id="navCount">0</span>
      </a>
      <a class="nav-item" href="#/all" data-nav="all" title="All Inbox">
        <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M2.5 4.5h11M2.5 8h11M2.5 11.5h7" stroke="currentColor" stroke-width="1.35" stroke-linecap="round"/></svg>
        <span>All Inbox</span><span class="n" id="navAllCount">0</span>
      </a>
      <a class="nav-item" href="#/addresses" data-nav="addresses" title="Alamat">
        <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true"><circle cx="8" cy="8" r="2.2" stroke="currentColor" stroke-width="1.35"/><path d="M10.2 8v.8a1.6 1.6 0 0 0 3.2 0V8a5.4 5.4 0 1 0-2.1 4.3" stroke="currentColor" stroke-width="1.35" stroke-linecap="round"/></svg>
        <span data-i18n="nav.addresses">Alamat</span><span class="n" id="navAddr">0</span>
      </a>

      <div class="nav-section">Vault</div>
      <a class="nav-item" href="#/matrix" data-nav="matrix" title="Account Matrix">
        <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true"><rect x="2.2" y="2.2" width="4.8" height="4.8" rx="1" stroke="currentColor" stroke-width="1.35"/><rect x="9" y="2.2" width="4.8" height="4.8" rx="1" stroke="currentColor" stroke-width="1.35"/><rect x="2.2" y="9" width="4.8" height="4.8" rx="1" stroke="currentColor" stroke-width="1.35"/><rect x="9" y="9" width="4.8" height="4.8" rx="1" stroke="currentColor" stroke-width="1.35"/></svg>
        <span>Matrix</span><span class="n" id="navMatrix">0</span>
      </a>
      <a class="nav-item" href="#/domains" data-nav="domains" title="Domain">
        <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true"><circle cx="8" cy="8" r="5.5" stroke="currentColor" stroke-width="1.35"/><path d="M2.8 8h10.4M8 2.5c1.6 1.5 2.4 3.4 2.4 5.5S9.6 12 8 13.5M8 2.5C6.4 4 5.6 5.9 5.6 8s.8 4 2.4 5.5" stroke="currentColor" stroke-width="1.2"/></svg>
        <span data-i18n="nav.domains">Domain</span><span class="n" id="navDomains">0</span>
      </a>

      <div class="nav-section" id="navAdminSec" hidden>Admin</div>
      <a class="nav-item" href="#/dashboard" data-nav="dashboard" id="navDash" hidden title="Ringkasan">
        <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3 13V8.5M8 13V4M13 13V6.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>
        <span data-i18n="nav.overview">Ringkasan</span>
      </a>
      <a class="nav-item" href="#/audit" data-nav="audit" id="navAudit" hidden title="Log">
        <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true"><rect x="3" y="2.5" width="10" height="11" rx="1.4" stroke="currentColor" stroke-width="1.35"/><path d="M5.5 6h5M5.5 8.5h5M5.5 11h3" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/></svg>
        <span data-i18n="nav.log">Log</span>
      </a>
      <a class="nav-item" href="#/users" data-nav="users" id="navUsers" hidden title="Pengguna">
        <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true"><circle cx="6.2" cy="5.5" r="2.2" stroke="currentColor" stroke-width="1.35"/><path d="M2.5 12.8c.4-2 1.8-3 3.7-3s3.3 1 3.7 3" stroke="currentColor" stroke-width="1.35" stroke-linecap="round"/><path d="M11 5.8c1 .3 1.7 1.1 1.7 2.2M13.5 12.8c-.2-1.2-.9-2.1-2-2.5" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/></svg>
        <span data-i18n="nav.users">Pengguna</span><span class="n" id="navPending">0</span>
      </a>
    </nav>

    <div class="sidebar-foot">
      <div class="ttl-card">
        <div class="k" id="ttlK">Belum ada alamat aktif</div>
        <div class="v mono" id="ttlV">—</div>
      </div>
      <div class="sidebar-links" style="font-size:11.5px;color:var(--muted);padding:4px 6px 0;display:flex;gap:8px;flex-wrap:wrap">
        <a href="/privacy" style="color:var(--muted);text-decoration:none" data-i18n="nav.privacy">Privasi</a>
        <span>·</span>
        <a href="/terms" style="color:var(--muted);text-decoration:none" data-i18n="nav.terms">Ketentuan</a>
        <span>·</span>
        <a href="https://github.com/aplatogg/inboxstealth/releases/latest/download/Menyurat.exe" target="_blank" rel="noopener noreferrer" style="color:var(--muted);text-decoration:none">Windows</a>
        <span>·</span>
        <a href="https://github.com/aplatogg/inboxstealth/releases/latest/download/Menyurat-android.apk" target="_blank" rel="noopener noreferrer" style="color:var(--muted);text-decoration:none">Android</a>
      </div>
    </div>
  </aside>

  <header class="topbar">
    <button class="menu-btn" id="menuBtn" aria-label="Buka menu" aria-controls="navSheet" aria-expanded="false">Menu</button>
    <div class="search">
      <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <circle cx="6.8" cy="6.8" r="4.4" stroke="currentColor" stroke-width="1.3"/>
        <path d="m10.4 10.4 3 3" stroke="currentColor" stroke-width="1.3"/>
      </svg>
      <input id="searchInput" type="search" placeholder="Cari pengirim atau subjek" data-i18n-placeholder="top.search" aria-label="Cari pesan">
    </div>
    <button class="btn btn-primary" id="composeOpenBtn" type="button" aria-label="Tulis Email">
      <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M11.8 2.2a1.5 1.5 0 0 1 2.1 2.1L5.6 12.6l-3 .7.7-3 8.5-8.1Z" stroke="currentColor" stroke-width="1.35" stroke-linejoin="round"/></svg>
      <span class="btn-lbl"><span data-i18n="top.compose_short">Tulis</span><span class="btn-lbl-extra" data-i18n="top.compose_extra"> Email</span></span>
    </button>
    <button class="btn btn-quiet" id="refreshBtn" type="button" title="Muat ulang" aria-label="Muat ulang">
      <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M13.2 8a5.2 5.2 0 1 1-1.4-3.6M13.2 2.6v2.6h-2.6" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"/></svg>
      <span class="btn-lbl" data-i18n="top.refresh">Muat ulang</span>
    </button>
    <button class="btn btn-quiet theme-icon-btn" id="quickThemeBtn" type="button" title="Ganti tema terang / gelap" aria-label="Ganti tema">
      <svg class="ic-sun" width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true"><circle cx="8" cy="8" r="3" stroke="currentColor" stroke-width="1.4"/><path d="M8 1.8v1.4M8 12.8v1.4M1.8 8h1.4M12.8 8h1.4M3.6 3.6l1 1M11.4 11.4l1 1M12.4 3.6l-1 1M4.6 11.4l-1 1" stroke="currentColor" stroke-width="1.35" stroke-linecap="round"/></svg>
      <svg class="ic-moon" width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M13 9.7A5.3 5.3 0 0 1 6.3 3a5.3 5.3 0 1 0 6.7 6.7Z" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>
    </button>

    <div class="acct" id="acctWrap">
      <button class="acct-btn" id="acctBtn" aria-haspopup="menu" aria-expanded="false" aria-controls="acctMenu">
        <span class="avatar" id="acctInitial">?</span>
        <span class="acct-email" id="acctEmail">—</span>
        <svg class="chev" width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
          <path d="m3 4.5 3 3 3-3" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>
        </svg>
      </button>
      <div class="acct-menu" id="acctMenu" role="menu" hidden>
        <div class="acct-head">
          <span class="avatar big" id="acctInitial2">?</span>
          <div class="who">
            <b id="acctName">—</b>
            <span id="acctMail">—</span>
          </div>
        </div>
        <span class="acct-role" id="acctRole"></span>
        <div class="acct-sep"></div>
        <button class="acct-item" id="acctTheme" role="menuitem"><span data-i18n="menu.dark">Mode gelap</span> <span class="sw"><input type="checkbox" id="themeToggle" tabindex="-1" aria-label="Mode gelap"></span></button>
        <button class="acct-item" id="acctLang" role="menuitem"><span data-i18n="menu.lang">Bahasa</span> <span class="chip" id="acctLangBadge">ID</span></button>
        <button class="acct-item" id="acctSettings" role="menuitem" data-i18n="menu.settings">Pengaturan akun</button>
        <button class="acct-item danger" id="acctLogout" role="menuitem" data-i18n="menu.logout">Keluar</button>
      </div>
    </div>
  </header>

  <main class="sheet">
    <div class="banner" id="banner" hidden></div>
    <div class="title-row">
      <div>
        <h1 id="pageTitle">Inbox</h1>
        <p class="sub" id="pageSub">Belum ada alamat aktif.</p>
      </div>
      <div class="title-actions">
        <button class="btn" id="qrTop" hidden>QR</button>
        <button class="btn" id="exportTop" hidden data-i18n="top.export">Ekspor</button>
        <button class="btn" id="copyTop" data-i18n="top.copy_addr">Salin alamat</button>
        <button class="btn btn-primary" id="newTop" data-i18n="top.new_addr">Alamat baru</button>
      </div>
    </div>

    <section id="inboxView">
      <div class="address-strip" id="addressStrip" hidden>
        <div class="addr">
          <b id="addrText">—</b>
          <details class="rowmenu addr-switcher" id="addrSwitchWrap" hidden>
            <summary class="btn btn-sm addr-switch-btn" title="Ganti alamat aktif dengan cepat" aria-label="Ganti alamat aktif">
              <span data-i18n="addr.switch">Ganti</span>
              <svg width="11" height="11" viewBox="0 0 12 12" fill="none" aria-hidden="true"><path d="m3 4.5 3 3 3-3" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/></svg>
            </summary>
            <div class="menu-pop addr-switch-pop" id="addrSwitchList"></div>
          </details>
          <span class="chip" id="addrDomain">—</span>
          <span class="chip note-chip" id="addrNoteChip" hidden></span>
          <span class="live-pill" id="sseLiveBadge" data-live="false" title="Status pantauan email masuk realtime"><span class="live-dot"></span><span id="sseLiveText">Live</span></span>
        </div>
        <div class="addr-actions">
          <span class="ttl" id="ttlInline">—</span>
          <button class="btn btn-sm" id="personaBtn" title="Lihat & salin identitas + alamat Google Maps inbox ini">
            <svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true"><circle cx="8" cy="5.2" r="2.6" stroke="currentColor" stroke-width="1.35"/><path d="M3.2 13.4c.7-2.2 2.5-3.4 4.8-3.4s4.1 1.2 4.8 3.4" stroke="currentColor" stroke-width="1.35" stroke-linecap="round"/></svg>
            <span data-i18n="addr.persona">Identitas</span>
          </button>
          <button class="btn btn-sm" id="copyBtn">
            <svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true"><rect x="5.5" y="5.5" width="8" height="8" rx="1.4" stroke="currentColor" stroke-width="1.35"/><path d="M10.5 5.5V3.9A1.4 1.4 0 0 0 9.1 2.5H3.9A1.4 1.4 0 0 0 2.5 3.9v5.2a1.4 1.4 0 0 0 1.4 1.4h1.6" stroke="currentColor" stroke-width="1.35"/></svg>
            <span data-i18n="addr.copy">Salin</span>
          </button>
          <details class="rowmenu" id="addrMoreMenu">
            <summary class="btn btn-sm more-btn" title="Opsi alamat lainnya" aria-label="Opsi alamat lainnya">⋯</summary>
            <div class="menu-pop">
              <button type="button" class="menu-item" id="extendBtn" data-i18n="addr.extend">Perpanjang masa aktif</button>
              <button type="button" class="menu-item" id="noteBtn" data-i18n="addr.note">Edit label / catatan</button>
              <button type="button" class="menu-item" id="openMatrixBtn" data-i18n="addr.open_matrix">Buka di Account Matrix</button>
              <button type="button" class="menu-item" id="qrBtn" data-i18n="addr.qr">Tampilkan kode QR</button>
              <button type="button" class="menu-item" id="exportBtn" data-i18n="addr.export">Ekspor pesan</button>
            </div>
          </details>
        </div>
      </div>

      <div class="setup" id="setupBox">
        <div class="setup-grid">
          <section class="panel">
            <h2 class="panel-title" data-i18n="setup.title">Buat alamat baru</h2>
            <div class="field">
              <label for="localInput" data-i18n="setup.name">Nama alamat</label>
              <div class="row-input">
                <input id="localInput" placeholder="tulis nama atau kosongkan untuk acak" data-i18n-placeholder="setup.name_ph" maxlength="64" autocomplete="off">
                <select id="domainSelect" aria-label="Domain"></select>
                <button type="button" class="btn btn-sm fav-dom-btn" id="domainFavBtn" title="Favoritkan domain ini" aria-label="Favoritkan domain">☆</button>
                <button class="btn btn-primary" id="createBtn" data-i18n="setup.create">Buat alamat</button>
              </div>
              <span class="hint" id="premHint" hidden data-i18n="setup.prem_hint">Domain bertanda premium khusus untuk pengguna VIP ke atas.</span>
              <span class="hint" data-i18n="setup.name_hint">Biarkan kosong kalau mau dibuatkan nama acak otomatis.</span>
            </div>
            <div class="field">
              <label for="setupRegion" data-i18n="setup.region">Region identitas &amp; alamat</label>
              <select id="setupRegion" class="region-select" aria-label="Region identitas">
                <option value="random">Worldwide (Acak)</option>
                <option value="eu">Eropa (Acak)</option>
                <option value="id">Indonesia (ID)</option>
                <option value="us">Amerika Serikat (US)</option>
                <option value="gb">Inggris (GB)</option>
                <option value="de">Jerman (DE)</option>
                <option value="fr">Prancis (FR)</option>
                <option value="nl">Belanda (NL)</option>
                <option value="es">Spanyol (ES)</option>
                <option value="it">Italia (IT)</option>
                <option value="jp">Jepang (JP)</option>
                <option value="kr">Korea Selatan (KR)</option>
                <option value="cn">China (CN)</option>
                <option value="sg">Singapura (SG)</option>
                <option value="my">Malaysia (MY)</option>
                <option value="th">Thailand (TH)</option>
                <option value="au">Australia (AU)</option>
                <option value="ca">Kanada (CA)</option>
                <option value="br">Brasil (BR)</option>
                <option value="ae">Uni Emirat Arab (AE)</option>
              </select>
              <span class="hint">Sekaligus menyiapkan nama, nomor HP, dan alamat Google Maps sesuai negara pilihan.</span>
            </div>
            <div class="field" id="setupTtlWrap" hidden>
              <label for="setupTtl">Masa aktif</label>
              <select id="setupTtl">
                <option value="3600">1 jam</option>
                <option value="86400">1 hari</option>
                <option value="259200">3 hari</option>
                <option value="604800">7 hari</option>
                <option value="1209600" selected>14 hari</option>
                <option value="2592000">30 hari</option>
                <option value="7776000">90 hari</option>
              </select>
              <span class="hint">VIP/admin hingga 90 hari, owner hingga 365 hari, member 7 hari.</span>
            </div>
            <div class="preview">
              <span class="k">Pratinjau alamat baru</span>
              <b class="mono" id="previewAddr">nama@domain</b>
            </div>
          </section>

          <section class="panel">
            <h2 class="panel-title">Cara kerja</h2>
            <ol class="steps">
              <li>Pilih domain di bawah atau dari dropdown, lalu tulis nama alamat (atau biarkan acak).</li>
              <li>Pakai alamat tersebut untuk daftar atau terima OTP. Email masuk langsung muncul di sini secara realtime.</li>
              <li>Setelah masa aktif berakhir, alamat dan seluruh emailnya akan dibersihkan otomatis.</li>
            </ol>
            <div class="domain-rows" id="domainRows"></div>
          </section>

          <section class="panel panel-wide">
            <h2 class="panel-title">Info layanan</h2>
            <div class="limits">
              <div><span class="k">Masa aktif</span> <span class="v" id="ttlInfo">sesuai peran</span></div>
              <div><span class="k">Ukuran maksimal</span> <span class="v">15 MB per email (arsip .eml hingga 6 MB)</span></div>
              <div><span class="k">Pembersihan otomatis</span> <span class="v">tiap 10 menit</span></div>
              <div><span class="k">Riwayat tampil</span> <span class="v">200 email terbaru per alamat</span></div>
            </div>
            <p class="note" style="margin-top:14px">Butuh otomasi? Gunakan API key akunmu lewat <span class="mono">/api/new</span>, <span class="mono">/api/custom</span>, atau <span class="mono">/api/inbox/:alamat</span>.</p>
          </section>
        </div>
      </div>

      <div class="inbox" id="inboxBody" hidden>
        <div class="list-col" id="listCol">
          <div class="mobile-search">
            <input id="mobileSearchInput" type="search" placeholder="Cari pengirim atau subjek…" aria-label="Cari pesan">
          </div>
          <div class="list-toolbar" role="tablist" aria-label="Filter pesan">
            <button class="tab" role="tab" id="tabAll" aria-selected="true" data-i18n="tab.all">Semua</button>
            <button class="tab" role="tab" id="tabPrimary" aria-selected="false" data-i18n="tab.primary">Utama</button>
            <button class="tab" role="tab" id="tabPromo" aria-selected="false" data-i18n="tab.promo">Promosi</button>
            <button class="tab" role="tab" id="tabSpam" aria-selected="false">Spam</button>
            <button class="tab" role="tab" id="tabUnread" aria-selected="false" data-i18n="tab.unread">Belum dibaca</button>
            <span class="list-count" id="listCount">0 pesan</span>
            <button class="btn btn-sm list-ic-btn" id="markAllReadBtn" type="button" title="Tandai semua sudah dibaca" aria-label="Tandai semua sudah dibaca" hidden>
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="m2 8.5 3 3 5.5-6M7.5 11.5l1.5 1.5L14.5 7" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>
            </button>
            <button class="btn btn-sm list-ic-btn danger" id="clearMsgsBtn" type="button" title="Kosongkan semua pesan" aria-label="Kosongkan semua pesan" hidden>
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3 4.5h10M6.2 4.5V3a.8.8 0 0 1 .8-.8h2a.8.8 0 0 1 .8.8v1.5M5 4.5l.6 8.2a1 1 0 0 0 1 .9h2.8a1 1 0 0 0 1-.9l.6-8.2" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"/></svg>
            </button>
          </div>
          <ul class="msg-list" id="msgList"></ul>
        </div>
        <div class="read-col" id="readCol">
          <div class="read-empty" id="readEmpty">
            <h2>Belum ada pesan dibuka</h2>
            <p>Pilih satu pesan di kolom kiri. Email yang masuk ke alamat aktif muncul di daftar itu dalam beberapa detik.</p>
          </div>
        </div>
      </div>
    </section>

    <section id="allInboxView" hidden>
      <div class="all-bar">
        <div class="all-bar-left">
          <span class="live-pill" id="allSseLiveBadge" data-live="false" title="Status pantauan semua email masuk realtime"><span class="live-dot"></span><span id="allSseLiveText">Live</span></span>
          <span class="chip" id="allInboxCountChip">0 alamat</span>
        </div>
        <div class="all-bar-right">
          <select id="allAddrFilter" aria-label="Filter menurut alamat tujuan">
            <option value="">Semua alamat terdaftar</option>
          </select>
        </div>
      </div>

      <div class="inbox" id="allInboxBody">
        <div class="list-col" id="allListCol">
          <div class="mobile-search">
            <input id="allMobileSearchInput" type="search" placeholder="Cari pengirim, subjek, atau alamat…" aria-label="Cari di All Inbox">
          </div>
          <div class="list-toolbar" role="tablist" aria-label="Filter pesan All Inbox">
            <button class="tab" role="tab" id="allTabAll" aria-selected="true" data-i18n="tab.all">Semua</button>
            <button class="tab" role="tab" id="allTabPrimary" aria-selected="false" data-i18n="tab.primary">Utama</button>
            <button class="tab" role="tab" id="allTabPromo" aria-selected="false" data-i18n="tab.promo">Promosi</button>
            <button class="tab" role="tab" id="allTabSpam" aria-selected="false">Spam</button>
            <button class="tab" role="tab" id="allTabUnread" aria-selected="false" data-i18n="tab.unread">Belum dibaca</button>
            <span class="list-count" id="allListCount">0 pesan</span>
            <button class="btn btn-sm list-ic-btn" id="allMarkAllReadBtn" type="button" title="Tandai semua sudah dibaca" aria-label="Tandai semua sudah dibaca" hidden>
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="m2 8.5 3 3 5.5-6M7.5 11.5l1.5 1.5L14.5 7" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>
            </button>
          </div>
          <ul class="msg-list" id="allMsgList"></ul>
        </div>
        <div class="read-col" id="allReadCol">
          <div class="read-empty" id="allReadEmpty">
            <h2>Belum ada pesan dibuka</h2>
            <p>Semua email dari seluruh alamat aktif Anda tampil di kolom kiri secara real-time.</p>
          </div>
        </div>
      </div>
    </section>

    <section id="domainsView" hidden>
      <div class="panel" id="domainForm" hidden>
        <h2 class="panel-title">Tambah domain</h2>
        <div class="row-input">
          <input id="ndDomain" placeholder="contoh.id" autocomplete="off" aria-label="Domain">
          <input id="ndLabel" placeholder="label (opsional)" style="flex:0 1 180px" aria-label="Label">
          <input id="ndExpires" type="date" style="flex:0 1 170px" aria-label="Masa aktif domain (opsional)" title="Masa aktif domain (opsional)">
          <button class="btn btn-primary" id="ndBtn">Tambah</button>
        </div>
        <span class="hint" style="display:block;margin-top:10px">Domain harus aktif di Cloudflare dengan catch-all ke worker ini.</span>
        <div class="auth-msg" id="ndMsg" hidden></div>
      </div>

      <div class="cards" id="domainCards"></div>

      <div class="panel" id="domainAdmin" hidden style="margin-top:24px">
        <h2 class="panel-title">Kelola domain</h2>
        <div class="dtable" id="adminDomainRows"></div>
      </div>

      <p class="note">Semua domain diarahkan catch-all ke worker yang sama. Owner/admin bisa menambah atau menonaktifkan domain lewat <span class="mono">/api/admin/domains</span>.</p>
    </section>

    <section id="usersView" hidden>
      <div id="resetQueue"></div>
      <div class="users-card">
        <div class="list-toolbar" role="tablist" aria-label="Filter pengguna">
          <button class="tab" role="tab" id="uAll" aria-selected="true">Semua</button>
          <button class="tab" role="tab" id="uPending" aria-selected="false">Menunggu</button>
          <button class="tab" role="tab" id="uApproved" aria-selected="false">Disetujui</button>
          <span class="list-count" id="uCount">0</span>
        </div>
        <div class="utable" id="userTable"></div>
      </div>

      <div class="panel" style="margin-top:24px">
        <h2 class="panel-title">Buat akun tanpa registrasi</h2>
        <div class="row-input">
          <input id="cuEmail" type="email" placeholder="email" autocomplete="off" aria-label="Email">
          <input id="cuName" type="text" placeholder="nama (opsional)" maxlength="60" style="flex:0 1 180px" aria-label="Nama">
          <input id="cuPass" type="text" placeholder="kata sandi min 8" autocomplete="off" style="flex:0 1 180px" aria-label="Kata sandi">
          <select id="cuRole" aria-label="Role"></select>
          <button class="btn btn-primary" id="cuBtn">Buat akun</button>
        </div>
        <span class="hint" style="display:block;margin-top:10px">Akun langsung aktif tanpa approval. Hanya owner yang bisa membuat akun VIP atau admin.</span>
        <div class="auth-msg" id="cuMsg" hidden></div>
      </div>
    </section>

    <section id="addressesView" hidden>
      <div class="searchaddr">
        <input id="addrSearch" type="search" placeholder="Cari alamat" aria-label="Cari alamat">
        <button type="button" class="btn btn-sm addr-pin-filter" id="addrPinFilter" aria-pressed="false" title="Tampilkan hanya alamat yang dipin">Dipin <span class="n" id="addrPinCount">0</span></button>
        <label class="selall"><input type="checkbox" id="selAll"> Pilih semua</label>
      </div>
      <div class="bulkbar" id="bulkBar" hidden>
        <span class="n" id="bulkCount">0 dipilih</span>
        <button class="btn btn-sm" id="bulkExtend">Perpanjang</button>
        <button class="btn btn-sm" id="bulkPin">Pin</button>
        <button class="btn btn-sm" id="bulkUnpin">Lepas pin</button>
        <span class="sp"></span>
        <button class="btn btn-sm" id="bulkExport">Ekspor</button>
        <button class="btn btn-sm" id="bulkDel">Hapus</button>
      </div>
      <div class="alist" id="addressRows"></div>
      <div class="pager" id="addrPager" hidden></div>
      <p class="note">Masa aktif mengikuti peran: member 7 hari; VIP dan admin bebas sampai 90 hari; owner sampai 365 hari. Semua isi alamat ikut terhapus saat kedaluwarsa.</p>
    </section>

    <section id="matrixView" hidden>
      <div class="panel mx-composer">
        <div class="mx-composer-head">
          <h2 class="panel-title" data-i18n="mx.spawn_title">Spawn Identitas</h2>
          <span class="mx-composer-meta" data-i18n="mx.spawn_meta">Auto-detect dari email masuk · sandi acak 18-karakter</span>
        </div>

        <div class="mx-presets" id="mxPresetBar">
          <span class="mx-presets-lbl">Preset</span>
          <button type="button" class="mx-preset-btn" data-mx-quick="Auto-Detect" data-mx-days="0" title="Buat email + sandi sekarang, nama layanan terdeteksi saat email pertama masuk">Auto-Detect</button>
          <button type="button" class="mx-preset-btn" data-mx-quick="Claude (Anthropic)" data-mx-days="0">Claude</button>
          <button type="button" class="mx-preset-btn" data-mx-quick="OpenAI" data-mx-days="0">OpenAI</button>
          <button type="button" class="mx-preset-btn" data-mx-quick="Cursor" data-mx-days="14">Cursor · 14d</button>
          <button type="button" class="mx-preset-btn" data-mx-quick="Mistral AI" data-mx-days="0">Mistral</button>
          <button type="button" class="mx-preset-btn" data-mx-quick="AWS" data-mx-days="0">AWS</button>
          <button type="button" class="mx-preset-btn" data-mx-quick="Qwen AI" data-mx-days="0">Qwen</button>
          <button type="button" class="mx-preset-btn" data-mx-quick="GitHub" data-mx-days="0">GitHub</button>
          <button type="button" class="mx-preset-btn" data-mx-quick="Steam" data-mx-days="0">Steam</button>
          <button type="button" class="mx-preset-btn" data-mx-quick="Vercel" data-mx-days="0">Vercel</button>
          <button type="button" class="mx-preset-btn" data-mx-quick="Supabase" data-mx-days="0">Supabase</button>
        </div>

        <div class="mx-grid-form mx-spawn-main">
          <div class="mx-dom-wrap">
            <select id="mxDomain" aria-label="Domain email"></select>
            <button type="button" class="btn btn-sm fav-dom-btn" id="mxDomainFavBtn" title="Favoritkan domain ini" aria-label="Favoritkan domain">☆</button>
          </div>
          <select id="mxRegion" class="region-select" aria-label="Region identitas">
            <option value="random">Worldwide</option>
            <option value="eu">Eropa (Acak)</option>
            <option value="id">Indonesia (ID)</option>
            <option value="us">Amerika (US)</option>
            <option value="gb">Inggris (GB)</option>
            <option value="de">Jerman (DE)</option>
            <option value="fr">Prancis (FR)</option>
            <option value="nl">Belanda (NL)</option>
            <option value="es">Spanyol (ES)</option>
            <option value="it">Italia (IT)</option>
            <option value="jp">Jepang (JP)</option>
            <option value="kr">Korea (KR)</option>
            <option value="cn">China (CN)</option>
            <option value="sg">Singapura (SG)</option>
            <option value="my">Malaysia (MY)</option>
            <option value="th">Thailand (TH)</option>
            <option value="au">Australia (AU)</option>
            <option value="ca">Kanada (CA)</option>
            <option value="br">Brasil (BR)</option>
            <option value="ae">UEA (AE)</option>
          </select>
          <select id="mxTrial" aria-label="Masa aktif / trial">
            <option value="0">Permanen (Active)</option>
            <option value="3">Trial 3 hari</option>
            <option value="7">Trial 7 hari</option>
            <option value="14">Trial 14 hari</option>
            <option value="30">Trial 30 hari</option>
            <option value="90">Trial 90 hari</option>
          </select>
          <input id="mxService" placeholder="Nama layanan (opsional)" data-i18n-placeholder="mx.service_ph" maxlength="60" autocomplete="off" aria-label="Layanan">
          <div class="mx-spawn-act" style="display:flex;gap:6px;align-items:stretch">
            <select id="mxCount" aria-label="Jumlah akun" title="Jumlah akun dibuat sekaligus" style="width:68px;flex:none">
              <option value="1" selected>1x</option>
              <option value="3">3x</option>
              <option value="5">5x</option>
              <option value="10">10x</option>
            </select>
            <button class="btn btn-primary" id="mxSpawnBtn" type="button" style="flex:1">
              <svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M8 3v10M3 8h10" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>
              <span data-i18n="mx.spawn_btn">Spawn Akun</span>
            </button>
          </div>
        </div>

        <details class="mx-adv">
          <summary data-i18n="mx.adv_summary">Opsi kustom (tag, email, sandi, 2FA, catatan)</summary>
          <div class="mx-grid-form" style="margin-top:10px">
            <input id="mxTag" placeholder="Tag (mis. #Alt-01, #Trial)" maxlength="40" autocomplete="off" aria-label="Tag">
            <input id="mxLocal" placeholder="Nama email (kosong = acak natural)" maxlength="64" autocomplete="off" aria-label="Nama lokal email">
            <input id="mxUser" placeholder="Username (kosong = otomatis)" maxlength="80" autocomplete="off" aria-label="Username">
            <input id="mxPass" placeholder="Password (kosong = auto 18-char kuat)" maxlength="200" autocomplete="off" aria-label="Password">
            <input id="mxTotp" placeholder="2FA TOTP Secret / otpauth:// (opsional)" maxlength="200" autocomplete="off" aria-label="2FA TOTP Secret">
            <input id="mxOpsec" placeholder="Catatan OPSEC (mis. Brave #3 · Proxy SG)" maxlength="300" autocomplete="off" aria-label="Catatan OPSEC">
          </div>
        </details>
        <div class="auth-msg" id="mxSpawnMsg" hidden></div>
        <div class="mx-batch-out" id="mxBatchOut" hidden>
          <div class="mx-batch-head">
            <strong id="mxBatchTitle">Batch selesai</strong>
            <div style="display:flex;gap:6px">
              <button class="btn btn-sm" id="mxBatchCopyBtn" type="button">Salin semua (email:password)</button>
              <button class="btn btn-sm" id="mxBatchCloseBtn" type="button" aria-label="Tutup">×</button>
            </div>
          </div>
          <pre id="mxBatchPre"></pre>
        </div>
      </div>

      <div class="mx-toolbar">
        <div class="mx-toolbar-top">
          <input id="mxSearch" class="mx-search" type="search" placeholder="Cari layanan, tag, email, atau catatan…" data-i18n-placeholder="mx.search_ph" aria-label="Cari di Matrix">
          <div class="mx-toolbar-acts">
            <button class="btn btn-sm" id="mxSyncBtn" type="button" title="Pindai semua inbox untuk mendeteksi akun secara otomatis">
              <svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M2.5 8a5.5 5.5 0 0 1 9.4-3.9M13.5 8a5.5 5.5 0 0 1-9.4 3.9" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/><path d="M12.2 2.2v2.4H9.8M3.8 13.8v-2.4h2.4" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>
              <span>Sync Inbox</span>
            </button>
            <button class="btn btn-sm" id="mxRefreshAllBtn" type="button">
              <svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true"><circle cx="8" cy="8" r="5.5" stroke="currentColor" stroke-width="1.4"/><path d="M8 5v3.2l2 1.2" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>
              <span>Refresh OTP</span>
            </button>
            <details class="rowmenu">
              <summary class="btn btn-sm">
                <svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M8 2.5v7.5M5 7.5 8 10.5l3-3M3 13h10" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>
                <span>Export</span>
              </summary>
              <div class="menu-pop">
                <button type="button" class="menu-item" id="mxExportJson">Export JSON (Full Vault)</button>
                <button type="button" class="menu-item" id="mxExportCsv">Export CSV (Bitwarden / KeePass)</button>
              </div>
            </details>
          </div>
        </div>
        <div class="mx-filter-pills" id="mxFilterPills" role="group" aria-label="Filter status akun"></div>
      </div>

      <div class="bulkbar" id="mxBulkBar" hidden>
        <span class="n" id="mxBulkCount">0 dipilih</span>
        <button class="btn btn-sm" id="mxBulkActive" type="button">Set Active</button>
        <button class="btn btn-sm" id="mxBulkCooldown" type="button">Set Cooldown</button>
        <button class="btn btn-sm" id="mxBulkBurned" type="button">Set Burned</button>
        <span class="sp"></span>
        <button class="btn btn-sm danger" id="mxBulkDel" type="button" data-i18n="mx.bulk_del">Hapus</button>
        <button class="btn btn-sm" id="mxBulkClear" type="button" data-i18n="auth.cancel">Batal</button>
      </div>

      <div class="mx-table-wrap">
        <div class="mx-thead">
          <span style="display:flex;align-items:center;gap:6px"><input type="checkbox" id="mxSelAll" class="mx-row-chk" style="margin:0" aria-label="Pilih semua di halaman ini"><span data-i18n="mx.col_service">Layanan</span></span>
          <span data-i18n="mx.col_identity">Identitas &amp; Kredensial</span>
          <span>2FA TOTP</span>
          <span style="text-align:right;padding-right:36px">Email OTP</span>
          <span></span>
        </div>
        <div class="mx-list" id="matrixRows"></div>
        <div class="pager" id="mxPager" hidden style="padding:12px 16px"></div>
      </div>
    </section>

    <section id="accountView" hidden>
      <div class="panel" style="margin-bottom:24px">
        <h2 class="panel-title" data-i18n="acct.lang_title">Bahasa tampilan</h2>
        <div class="row-input">
          <select id="langSelect" aria-label="Bahasa tampilan">
            <option value="id">Bahasa Indonesia (ID)</option>
            <option value="en">English (EN)</option>
          </select>
        </div>
        <p class="hint" style="margin:10px 0 0" data-i18n="acct.lang_hint">Perubahan bahasa langsung berlaku tanpa memuat ulang halaman.</p>
      </div>

      <div class="panel">
        <h2 class="panel-title" data-i18n="acct.keys_title">Kunci API</h2>
        <div class="row-input">
          <input id="keyName" placeholder="nama kunci, mis. cli" autocomplete="off" aria-label="Nama kunci">
          <button class="btn btn-primary" id="keyBtn">Buat kunci</button>
        </div>
        <p class="hint" style="margin:10px 0 0">Pakai lewat <span class="mono">x-api-key: mn_...</span> atau <span class="mono">Authorization: Bearer mn_...</span>. Maksimal 5 kunci aktif.</p>
        <div class="dtable" id="keyList" style="margin-top:14px"></div>
        <div class="auth-msg" id="keyMsg" hidden></div>
      </div>

      <div class="panel" style="margin-top:24px">
        <h2 class="panel-title">Ganti kata sandi</h2>
        <div class="row-input">
          <input id="pwCurrent" type="password" placeholder="sandi sekarang" autocomplete="current-password" aria-label="Sandi sekarang">
          <input id="pwNext" type="password" placeholder="sandi baru, min 8" autocomplete="new-password" aria-label="Sandi baru">
          <button class="btn" id="pwBtn">Simpan</button>
        </div>
        <div class="auth-msg" id="pwMsg" hidden></div>
      </div>

      <div class="panel" style="margin-top:24px">
        <h2 class="panel-title">Verifikasi dua langkah <span class="chip" id="totpChip">nonaktif</span></h2>
        <p class="hint" id="totpHint">Opsional. Kalau aktif, login butuh kode 6 digit dari aplikasi authenticator.</p>

        <div id="totpOff">
          <div class="row-input">
            <input id="totpSetupPass" type="password" placeholder="sandi saat ini" autocomplete="current-password">
            <button class="btn" id="totpStart">Aktifkan</button>
          </div>
        </div>

        <div id="totpSetup" hidden>
          <p class="hint">Pindai QR code ini atau tambahkan secret ke Google Authenticator / Aegis / 1Password, lalu masukkan kode 6 digitnya.</p>
          <div class="qrbox" id="totpQrWrap" hidden style="margin:12px auto"><img id="totpQrImg" alt="QR 2FA TOTP" style="width:180px;height:180px"></div>
          <div class="preview"><span class="k">Secret (klik untuk salin)</span><b class="mono" id="totpSecret" style="cursor:pointer" title="Klik untuk menyalin secret">—</b></div>
          <div class="row-input" style="margin-top:12px">
            <input id="totpCode" placeholder="kode 6 digit" maxlength="6" inputmode="numeric" autocomplete="one-time-code">
            <button class="btn btn-primary" id="totpEnable">Verifikasi &amp; aktifkan</button>
            <button type="button" class="btn" id="totpCancel">Batal</button>
          </div>
        </div>
        <div class="auth-msg" id="totpMsg" hidden></div>

        <div id="totpOn" hidden>
          <div class="preview"><span class="k">Kode cadangan tersisa</span><b id="totpLeft">0</b></div>
          <div class="row-input" style="margin-top:12px">
            <input id="totpPass" type="password" placeholder="sandi untuk menonaktifkan" autocomplete="current-password">
            <button class="btn" id="totpDisable">Nonaktifkan</button>
          </div>
          <div class="auth-msg" id="totpMsg2" hidden></div>
        </div>

        <div id="totpCodes" hidden style="margin-top:12px">
          <p class="hint">Kode cadangan (hanya tampil sekali, simpan sekarang):</p>
          <pre class="mono" id="totpCodesList" style="white-space:pre-wrap;margin:0"></pre>
        </div>
      </div>

      <div class="panel" style="margin-top:24px" id="passkeyPanel">
        <h2 class="panel-title">Passkey / Windows Hello</h2>
        <p class="hint">Login 1-klik tanpa sandi atau OTP menggunakan Windows Hello, Face ID, Touch ID, atau security key.</p>
        <div class="row-input" style="margin-top:12px">
          <input id="passkeyLabel" placeholder="nama perangkat, mis. Laptop Windows" maxlength="60" autocomplete="off" aria-label="Nama perangkat Passkey">
          <button class="btn btn-primary" id="passkeyAddBtn" type="button">Tambah Passkey</button>
        </div>
        <div class="dtable" id="passkeyList" style="margin-top:14px"></div>
        <div class="auth-msg" id="passkeyMsg" hidden></div>
      </div>

      <div class="panel" style="margin-top:24px" id="telegramPanel">
        <h2 class="panel-title">Notifikasi Bot Telegram</h2>
        <p class="hint">Teruskan email masuk &amp; kode OTP langsung ke chat atau grup Telegram Anda (Bot Token dienkripsi di Vault).</p>
        <div class="row-input" style="margin-top:12px">
          <input id="tgBotToken" type="password" placeholder="Bot Token (mis. 123456789:AA...)" autocomplete="off" aria-label="Telegram Bot Token">
          <input id="tgChatId" placeholder="Chat ID (mis. 123456789 atau -100...)" autocomplete="off" aria-label="Telegram Chat ID">
        </div>
        <div class="row-input" style="margin-top:10px;flex-wrap:wrap">
          <label class="switch" for="tgEnabled" style="height:36px"><input type="checkbox" id="tgEnabled" checked> Aktif</label>
          <label class="switch" for="tgOtpOnly" style="height:36px"><input type="checkbox" id="tgOtpOnly"> Hanya jika ada OTP</label>
          <label class="switch" for="tgSkipSpam" style="height:36px"><input type="checkbox" id="tgSkipSpam" checked> Abaikan Spam</label>
        </div>
        <div class="row-actions" style="margin-top:12px;justify-content:flex-start;gap:8px">
          <button class="btn btn-primary" id="tgSaveBtn" type="button">Simpan</button>
          <button class="btn" id="tgTestBtn" type="button">Kirim Tes</button>
          <button class="btn" id="tgDelBtn" type="button">Hapus</button>
        </div>
        <div class="auth-msg" id="tgMsg" hidden></div>
      </div>

      <div class="panel" style="margin-top:24px">
        <h2 class="panel-title">Notifikasi suara &amp; desktop</h2>
        <p class="hint">Bunyi dan pop-up browser saat email baru masuk (otomatis menampilkan kode OTP jika terdeteksi). Suara kustom disimpan di browser ini.</p>

        <div class="row-input" style="margin-top:12px">
          <label class="switch" for="nsEnabled" style="height:38px">
            <input type="checkbox" id="nsEnabled"> Suara aktif
          </label>
          <select id="nsSound" aria-label="Suara notifikasi">
            <option value="ding">Ding</option>
            <option value="chime">Chime</option>
            <option value="pop">Pop</option>
            <option value="bell">Bell</option>
            <option value="custom">Kustom</option>
          </select>
          <label class="switch" for="nsDesktop" style="height:38px">
            <input type="checkbox" id="nsDesktop"> Pop-up desktop
          </label>
          <label class="switch" for="nsAutoOtp" style="height:38px" title="Otomatis menyalin kode OTP ke clipboard saat email baru masuk">
            <input type="checkbox" id="nsAutoOtp"> Auto-salin OTP
          </label>
        </div>

        <div class="row-input" style="margin-top:10px">
          <button class="btn" id="nsTest" type="button">Coba suara</button>
          <button class="btn" id="nsDeskTest" type="button">Coba pop-up</button>
          <button class="btn" id="nsUploadBtn" type="button">Upload audio</button>
          <input id="nsFile" type="file" accept="audio/*,.mp3,.wav,.ogg,.m4a,.aac,.opus,.flac,.webm" hidden>
          <button class="btn btn-quiet" id="nsReset" type="button">Hapus kustom</button>
        </div>

        <p class="hint" id="nsCustomInfo" hidden style="margin:10px 0 0"></p>
        <div class="auth-msg" id="nsMsg" hidden></div>
      </div>

      <div class="panel" style="margin-top:24px">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:8px">
          <h2 class="panel-title" style="margin:0">Sesi aktif</h2>
          <button class="btn btn-sm" id="revokeOtherSessionsBtn" type="button">Cabut semua sesi lain</button>
        </div>
        <p class="hint" style="margin:0 0 12px">Daftar perangkat yang sedang login ke akun Anda. Cabut sesi lain jika ada login yang mencurigakan.</p>
        <div class="dtable" id="sessionsList"></div>
        <div class="auth-msg" id="sessionsMsg" hidden></div>
      </div>
    </section>

    <section id="dashboardView" hidden>
      <div class="statgrid" id="statGrid"></div>
      <div class="panel">
        <div class="chart-head">
          <h2 class="panel-title">Aktivitas 14 Hari</h2>
          <div class="chart-controls">
            <div class="chart-tabs" id="statsModeTabs" role="group" aria-label="Seri grafik">
              <button type="button" class="chart-tab" data-stats-mode="all" aria-pressed="true">Semua</button>
              <button type="button" class="chart-tab" data-stats-mode="messages" aria-pressed="false">Email</button>
              <button type="button" class="chart-tab" data-stats-mode="inboxes" aria-pressed="false">Inbox</button>
            </div>
          </div>
        </div>
        <div class="chart-wrap" id="statsBars"></div>
        <div class="legend">
          <span><i style="background:var(--accent)"></i>Inbox baru</span>
          <span><i style="background:var(--positive)"></i>Email masuk</span>
          <span class="legend-summary" id="statsSummary"></span>
        </div>
      </div>
      <div class="panel panel-wide" style="margin-top:24px">
        <h2 class="panel-title">Domain teratas</h2>
        <div class="dtable" id="statsDomains"></div>
      </div>
      <div class="panel" style="margin-top:24px">
        <h2 class="panel-title">Pengumuman</h2>
        <p class="hint">Banner tampil di atas halaman untuk semua pengguna yang sudah masuk. Hanya satu pengumuman aktif pada satu waktu.</p>
        <div class="row-input" style="margin-top:12px">
          <input id="annText" placeholder="isi pengumuman, maks 300 karakter" maxlength="300" aria-label="Isi pengumuman">
          <select id="annLevel" aria-label="Level">
            <option value="info">Info</option>
            <option value="warning">Peringatan</option>
            <option value="critical">Penting</option>
          </select>
          <button class="btn btn-primary" id="annBtn">Tampilkan</button>
        </div>
        <div id="annList" style="margin-top:14px"></div>
        <div class="auth-msg" id="annMsg" hidden></div>
      </div>
    </section>

    <section id="auditView" hidden>
      <div class="panel">
        <h2 class="panel-title">Log aktivitas terbaru</h2>
        <div class="dtable" id="auditRows"></div>
      </div>
    </section>
  </main>
</div>

<dialog class="dlg" id="logDlg">
  <h2>Log alamat</h2>
  <p class="sub mono" id="logAddr">-</p>
  <div class="alist" id="logRows" style="max-height:52vh;overflow:auto"></div>
  <div class="row-actions"><button type="button" class="btn" id="logClose">Tutup</button></div>
</dialog>

<dialog class="dlg" id="ttlDlg">
  <h2>Perpanjang masa aktif</h2>
  <p class="sub mono" id="ttlAddr">-</p>
  <div class="field" id="ttlPickWrap">
    <label for="ttlPick">Masa aktif baru</label>
    <select id="ttlPick">
      <option value="3600">1 jam</option>
      <option value="86400">1 hari</option>
      <option value="259200">3 hari</option>
      <option value="604800">7 hari</option>
      <option value="1209600">14 hari</option>
      <option value="2592000">30 hari</option>
      <option value="7776000">90 hari</option>
    </select>
  </div>
  <p class="hint" id="ttlHint"></p>
  <div class="row-actions">
    <button type="button" class="btn" id="ttlCancel">Batal</button>
    <button type="button" class="btn btn-primary" id="ttlApply">Perpanjang</button>
  </div>
</dialog>

<dialog class="dlg" id="composeDlg">
  <form id="composeForm">
    <h2>Tulis Email Keluar</h2>
    <p class="sub">Kirim atau balas email menggunakan alamat aktif Anda via Resend.</p>
    <div class="field">
      <label for="cmpFrom">Dari alamat</label>
      <select id="cmpFrom" aria-label="Alamat pengirim"></select>
    </div>
    <div class="field">
      <label for="cmpTo">Kepada</label>
      <input id="cmpTo" type="email" placeholder="tujuan@contoh.com" autocomplete="off" required>
    </div>
    <div class="field">
      <label for="cmpSubject">Subjek</label>
      <input id="cmpSubject" type="text" placeholder="Subjek email" maxlength="200" autocomplete="off" required>
    </div>
    <div class="field">
      <label for="cmpBody">Pesan</label>
      <textarea id="cmpBody" rows="6" placeholder="Tulis pesan Anda…" required></textarea>
    </div>
    <div class="auth-msg" id="cmpMsg" hidden></div>
    <div class="row-actions">
      <button type="button" class="btn" id="cmpCancel">Batal</button>
      <button type="submit" class="btn btn-primary" id="cmpSend">Kirim Email</button>
    </div>
    <details id="cmpSentWrap" style="margin-top:14px">
      <summary class="hint" style="cursor:pointer;user-select:none;display:flex;align-items:center;justify-content:space-between;gap:8px">
        <span>Riwayat terkirim (<span id="cmpSentCount">0</span>)</span>
        <button type="button" class="btn btn-sm" id="cmpClearSent" title="Hapus seluruh riwayat email terkirim">Hapus riwayat</button>
      </summary>
      <div class="dtable" id="cmpSentList" style="margin-top:8px;max-height:160px;overflow-y:auto"></div>
    </details>
  </form>
</dialog>

<dialog class="dlg" id="uiPromptDlg">
  <form id="uiPromptForm">
    <h2 id="uiPromptTitle">Konfirmasi</h2>
    <p class="sub" id="uiPromptText"></p>
    <div class="field">
      <input id="uiPromptInput" type="text" autocomplete="off">
    </div>
    <div class="row-actions">
      <button type="button" class="btn" id="uiPromptCancel">Batal</button>
      <button type="submit" class="btn btn-primary" id="uiPromptOk">OK</button>
    </div>
  </form>
</dialog>

<dialog class="dlg" id="newAddrDlg">
  <form method="dialog" id="newAddrForm">
    <h2>Alamat baru</h2>
    <p class="sub">Kosongkan nama untuk alamat acak. Boleh huruf, angka, dan titik.</p>
    <div class="field">
      <label for="dlgLocal">Nama alamat</label>
      <div class="row-input">
        <input id="dlgLocal" placeholder="mis. roro.janeru" maxlength="64" autocomplete="off">
        <select id="dlgDomain" aria-label="Domain"></select>
      </div>
      <span class="hint">3-64 karakter, tidak diawali/diakhiri titik, tanpa titik ganda.</span>
    </div>
    <div class="field">
      <label for="dlgRegion">Region identitas &amp; alamat</label>
      <select id="dlgRegion" class="region-select" aria-label="Region identitas">
        <option value="random">Worldwide (Acak)</option>
        <option value="eu">Eropa (Acak)</option>
        <option value="id">Indonesia (ID)</option>
        <option value="us">Amerika Serikat (US)</option>
        <option value="gb">Inggris (GB)</option>
        <option value="de">Jerman (DE)</option>
        <option value="fr">Prancis (FR)</option>
        <option value="nl">Belanda (NL)</option>
        <option value="es">Spanyol (ES)</option>
        <option value="it">Italia (IT)</option>
        <option value="jp">Jepang (JP)</option>
        <option value="kr">Korea Selatan (KR)</option>
        <option value="cn">China (CN)</option>
        <option value="sg">Singapura (SG)</option>
        <option value="my">Malaysia (MY)</option>
        <option value="th">Thailand (TH)</option>
        <option value="au">Australia (AU)</option>
        <option value="ca">Kanada (CA)</option>
        <option value="br">Brasil (BR)</option>
        <option value="ae">Uni Emirat Arab (AE)</option>
      </select>
    </div>
    <div class="field">
      <label for="dlgNote">Label / catatan singkat (opsional)</label>
      <input id="dlgNote" placeholder="mis. Akun Netflix, GitHub Trial" maxlength="120" autocomplete="off">
    </div>
    <div class="field" id="dlgTtlWrap" hidden>
      <label for="dlgTtl">Masa aktif</label>
      <select id="dlgTtl">
        <option value="3600">1 jam</option>
        <option value="86400">1 hari</option>
        <option value="259200">3 hari</option>
        <option value="604800">7 hari</option>
        <option value="1209600" selected>14 hari</option>
        <option value="2592000">30 hari</option>
        <option value="7776000">90 hari</option>
      </select>
      <span class="hint">VIP/admin sampai 90 hari; owner sampai 365 hari.</span>
    </div>
    <div class="preview">
      <span class="k">Alamat</span>
      <b class="mono" id="dlgPreview">—</b>
    </div>
    <div class="row-actions">
      <button type="button" class="btn" id="dlgCancel">Batal</button>
      <button type="submit" class="btn btn-primary" id="dlgCreate">Buat alamat</button>
    </div>
    <div class="auth-msg" id="dlgMsg" hidden></div>
  </form>
</dialog>

<dialog class="dlg" id="personaDlg" style="width:min(680px,96vw)">
  <h2>Identitas &amp; Alamat Inbox</h2>
  <p class="sub">Klik kotak data untuk menyalin cepat. Password tetap tidak berubah saat identitas diacak ulang.</p>
  <div class="persona-head">
    <code class="mono" id="personaAddrLabel">—</code>
    <div class="persona-ctrl">
      <select id="personaRegPick" class="region-select" aria-label="Pilih region identitas">
        <option value="random">Worldwide (Acak)</option>
        <option value="eu">Eropa (Acak)</option>
        <option value="id">Indonesia (ID)</option>
        <option value="us">Amerika Serikat (US)</option>
        <option value="gb">Inggris (GB)</option>
        <option value="de">Jerman (DE)</option>
        <option value="fr">Prancis (FR)</option>
        <option value="nl">Belanda (NL)</option>
        <option value="es">Spanyol (ES)</option>
        <option value="it">Italia (IT)</option>
        <option value="jp">Jepang (JP)</option>
        <option value="kr">Korea Selatan (KR)</option>
        <option value="cn">China (CN)</option>
        <option value="sg">Singapura (SG)</option>
        <option value="my">Malaysia (MY)</option>
        <option value="th">Thailand (TH)</option>
        <option value="au">Australia (AU)</option>
        <option value="ca">Kanada (CA)</option>
        <option value="br">Brasil (BR)</option>
        <option value="ae">Uni Emirat Arab (AE)</option>
      </select>
      <button type="button" class="btn btn-sm" id="personaRegenBtn" title="Acak ulang nama, region &amp; alamat (password tetap tidak berubah)">Acak ulang</button>
    </div>
  </div>
  <div class="persona-grid" id="personaGrid"></div>
  <div class="row-actions">
    <a class="btn" id="personaMapsLink" href="#" target="_blank" rel="noopener noreferrer">Buka di Google Maps</a>
    <button type="button" class="btn" id="personaCopyAllBtn">Salin semua</button>
    <button type="button" class="btn btn-primary" id="personaCloseBtn">Tutup</button>
  </div>
</dialog>

<dialog class="dlg" id="userInboxDlg" style="width:min(780px,96vw)">
  <h2 id="uiTitle">Inbox pengguna</h2>
  <p class="sub" id="uiSub">—</p>
  <div class="dtable" id="uiRows"></div>
  <div class="row-actions"><button type="button" class="btn" id="uiClose">Tutup</button></div>
</dialog>

<dialog class="dlg" id="qrDlg">
  <h2>QR alamat</h2>
  <p class="sub mono" id="qrAddr">—</p>
  <div class="qrbox"><img id="qrImg" alt="QR alamat"></div>
  <p class="qrlink mono" id="qrLink"></p>
  <div class="row-actions"><button type="button" class="btn" id="qrClose">Tutup</button></div>
</dialog>

<dialog class="dlg" id="exportDlg">
  <h2>Ekspor inbox</h2>
  <p class="sub mono" id="expAddr">—</p>
  <p class="hint">JSON memuat isi pesan; CSV metadata; ZIP berisi CSV + file .eml (yang tersedia).</p>
  <div class="row-actions">
    <button type="button" class="btn" id="expJson">JSON</button>
    <button type="button" class="btn" id="expCsv">CSV</button>
    <button type="button" class="btn" id="expZip">ZIP</button>
  </div>
  <div class="row-actions"><button type="button" class="btn btn-quiet" id="expClose">Tutup</button></div>
</dialog>

<dialog class="dlg" id="whDlg">
  <h2>Webhook</h2>
  <p class="sub mono" id="whAddr">—</p>
  <p class="hint">Kirim POST JSON setiap email baru. VIP ke atas. Maks 3 URL per alamat.</p>
  <div class="row-input" style="margin-top:10px">
    <input id="whUrl" placeholder="https://contoh.id/hook" aria-label="URL webhook">
    <button class="btn btn-primary" id="whAdd">Tambah</button>
  </div>
  <div class="auth-msg" id="whMsg" hidden></div>
  <div id="whList" style="margin-top:12px"></div>
  <div class="row-actions"><button type="button" class="btn" id="whClose">Tutup</button></div>
</dialog>

<dialog class="dlg" id="noteDlg">
  <h2>Label / catatan alamat</h2>
  <p class="sub mono" id="noteAddr">—</p>
  <div class="field">
    <label for="noteInput">Catatan singkat (maks 120 karakter)</label>
    <input id="noteInput" placeholder="mis. Netflix Trial, Akun GitHub 2" maxlength="120" autocomplete="off">
    <span class="hint">Kosongkan lalu simpan untuk menghapus label.</span>
  </div>
  <div class="row-actions">
    <button type="button" class="btn" id="noteCancel">Batal</button>
    <button type="button" class="btn btn-primary" id="noteSave">Simpan</button>
  </div>
</dialog>

<dialog class="dlg" id="matrixEditDlg" style="width:min(540px,94vw)">
  <h2 id="mxeTitle">Detail &amp; Vault Akun</h2>
  <p class="sub mono" id="mxeAddr">—</p>
  <div class="mx-grid-form" style="margin-top:8px">
    <div class="field" style="margin:0">
      <label for="mxeService">Layanan / Platform</label>
      <input id="mxeService" maxlength="60" autocomplete="off">
    </div>
    <div class="field" style="margin:0">
      <label for="mxeTag">Tag / Label</label>
      <input id="mxeTag" placeholder="#Alt-01" maxlength="40" autocomplete="off">
    </div>
  </div>
  <div class="mx-grid-form" style="margin-top:8px">
    <div class="field" style="margin:0">
      <label for="mxeUser">Username</label>
      <input id="mxeUser" maxlength="80" autocomplete="off">
    </div>
    <div class="field" style="margin:0">
      <label for="mxePass">Password</label>
      <div style="display:flex;gap:6px">
        <input id="mxePass" maxlength="200" autocomplete="off" class="mono">
        <button type="button" class="btn" id="mxeGenPass" style="height:38px;padding:0 12px;white-space:nowrap" title="Generate password kuat 18-karakter">
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M2.5 5h2.2c1.2 0 2 .6 2.8 1.8l1 1.4C9.3 9.4 10.1 10 11.3 10h2.2M12 3.5 14 5l-2 1.5M2.5 11h2.2c1 0 1.8-.4 2.4-1.3M10.5 6.2c.6-.7 1.3-1.2 2.2-1.2h.8M12 8.5l2 1.5-2 1.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>
          <span>Acak</span>
        </button>
      </div>
    </div>
  </div>
  <div class="field" style="margin-top:10px">
    <label for="mxeTotp">2FA TOTP Secret (Base32 atau URI otpauth://)</label>
    <input id="mxeTotp" placeholder="JBSWY3DPEHPK3PXP" maxlength="200" autocomplete="off" class="mono">
  </div>
  <div class="field" style="margin-top:10px">
    <label for="mxeApiKey">API Key / Token / License Key (Vault)</label>
    <input id="mxeApiKey" placeholder="sk-... / token / license" maxlength="500" autocomplete="off" class="mono">
  </div>
  <div class="field" style="margin-top:10px">
    <label for="mxeRecovery">2FA Recovery / Backup Codes</label>
    <input id="mxeRecovery" placeholder="kode backup dipisah spasi/koma" maxlength="1000" autocomplete="off" class="mono">
  </div>
  <div class="mx-grid-form" style="margin-top:8px">
    <div class="field" style="margin:0">
      <label for="mxeOpsec">Catatan OPSEC (Browser Profile / Proxy)</label>
      <input id="mxeOpsec" placeholder="Brave Profile #3 · Proxy SG" maxlength="300" autocomplete="off">
    </div>
    <div class="field" style="margin:0">
      <label for="mxeStatus">Status Akun</label>
      <select id="mxeStatus">
        <option value="active">Active</option>
        <option value="trial">Trial</option>
        <option value="cooldown">Cooldown</option>
        <option value="burned">Burned / Suspended</option>
      </select>
    </div>
    <div class="field" style="margin:0">
      <label for="mxeTrial">Masa Trial / Expiry</label>
      <select id="mxeTrial">
        <option value="keep">Tetap (Tidak diubah)</option>
        <option value="0">Permanen (Hapus Timer)</option>
        <option value="3">Set Trial +3 Hari</option>
        <option value="7">Set Trial +7 Hari</option>
        <option value="14">Set Trial +14 Hari</option>
        <option value="30">Set Trial +30 Hari</option>
        <option value="90">Set Trial +90 Hari</option>
      </select>
    </div>
  </div>
  <div class="auth-msg" id="mxeMsg" hidden></div>
  <div class="row-actions" style="margin-top:14px">
    <button type="button" class="btn" id="mxeCancel">Batal</button>
    <button type="button" class="btn btn-primary" id="mxeSave">Simpan Perubahan</button>
  </div>
</dialog>

<div class="navsheet" id="navSheet" role="dialog" aria-modal="true" aria-label="Navigasi" data-open="false">
  <button class="close" id="navClose">Tutup</button>
  <div style="margin-top:16px" id="navSheetBody"></div>
</div>
`;
