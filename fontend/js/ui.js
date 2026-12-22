/* Shared UI helpers for Gram Panchayat Portal (static prototype).
   Handles language dropdown, modals, toasts, and sample Shivamogga locations. */
(function () {
  'use strict';

  // Sample hierarchy matching database/seed.sql (7 taluks, 14 GPs, 31 villages)
  window.GP_LOCATIONS = [
    {
      id: 1, key: 'shivamogga', name: 'Shivamogga',
      grams: [
        { id: 1, name: 'Gajanur', villages: [
          { id: 1, name: 'Gajanur', lat: 13.8485, lng: 75.5245 },
          { id: 2, name: 'Sakrebailu', lat: 13.8350, lng: 75.5050 },
          { id: 3, name: 'Veerapura', lat: 13.8600, lng: 75.5400 }
        ]},
        { id: 2, name: 'Kumsi', villages: [
          { id: 4, name: 'Kumsi', lat: 14.0600, lng: 75.4050 },
          { id: 5, name: 'Choradi', lat: 14.0450, lng: 75.4300 }
        ]}
      ]
    },
    {
      id: 2, key: 'bhadravathi', name: 'Bhadravathi',
      grams: [
        { id: 3, name: 'Holehonnur', villages: [
          { id: 6, name: 'Holehonnur', lat: 13.9870, lng: 75.6750 },
          { id: 7, name: 'Aralihalli', lat: 13.9650, lng: 75.6900 }
        ]},
        { id: 4, name: 'Kudligere', villages: [
          { id: 8, name: 'Kudligere', lat: 13.7900, lng: 75.7500 },
          { id: 9, name: 'Singanamane', lat: 13.7500, lng: 75.7200 }
        ]}
      ]
    },
    {
      id: 3, key: 'thirthahalli', name: 'Thirthahalli',
      grams: [
        { id: 5, name: 'Agumbe', villages: [
          { id: 10, name: 'Agumbe', lat: 13.5085, lng: 75.0955 },
          { id: 11, name: 'Guddekeri', lat: 13.5300, lng: 75.1400 },
          { id: 12, name: 'Megaravalli', lat: 13.5650, lng: 75.1850 }
        ]},
        { id: 6, name: 'Konandur', villages: [
          { id: 13, name: 'Konandur', lat: 13.7450, lng: 75.2150 },
          { id: 14, name: 'Araga', lat: 13.7200, lng: 75.2450 }
        ]}
      ]
    },
    {
      id: 4, key: 'hosanagara', name: 'Hosanagara',
      grams: [
        { id: 7, name: 'Ripponpet', villages: [
          { id: 15, name: 'Ripponpet', lat: 13.9880, lng: 75.2520 },
          { id: 16, name: 'Arasalu', lat: 14.0150, lng: 75.3100 }
        ]},
        { id: 8, name: 'Nagara', villages: [
          { id: 17, name: 'Nagara', lat: 13.8220, lng: 75.0330 },
          { id: 18, name: 'Humcha', lat: 13.8450, lng: 75.1650 }
        ]}
      ]
    },
    {
      id: 5, key: 'sagara', name: 'Sagara',
      grams: [
        { id: 9, name: 'Anandapuram', villages: [
          { id: 19, name: 'Anandapuram', lat: 14.0760, lng: 75.1970 },
          { id: 20, name: 'Dasanagadde', lat: 14.0950, lng: 75.1700 }
        ]},
        { id: 10, name: 'Jog-Kargal', villages: [
          { id: 21, name: 'Kargal', lat: 14.2220, lng: 74.8280 },
          { id: 22, name: 'Talaguppa', lat: 14.2050, lng: 74.9150 },
          { id: 23, name: 'Jog Falls', lat: 14.2290, lng: 74.8120 }
        ]}
      ]
    },
    {
      id: 6, key: 'sorab', name: 'Sorab',
      grams: [
        { id: 11, name: 'Anavatti', villages: [
          { id: 24, name: 'Anavatti', lat: 14.5650, lng: 75.1480 },
          { id: 25, name: 'Kuppagadde', lat: 14.5200, lng: 75.1200 }
        ]},
        { id: 12, name: 'Jade', villages: [
          { id: 26, name: 'Jade', lat: 14.5050, lng: 75.0550 },
          { id: 27, name: 'Chandragutti', lat: 14.4380, lng: 74.9550 }
        ]}
      ]
    },
    {
      id: 7, key: 'shikaripura', name: 'Shikaripura',
      grams: [
        { id: 13, name: 'Shiralakoppa', villages: [
          { id: 28, name: 'Shiralakoppa', lat: 14.3800, lng: 75.2480 },
          { id: 29, name: 'Togarsi', lat: 14.4150, lng: 75.2800 }
        ]},
        { id: 14, name: 'Issur', villages: [
          { id: 30, name: 'Issur', lat: 14.2150, lng: 75.3250 },
          { id: 31, name: 'Ambligola', lat: 14.1850, lng: 75.3000 }
        ]}
      ]
    }
  ];

  // Populate cascading Taluk -> Gram Panchayat -> Village selects
  window.gpInitCascade = function (talukSel, gramSel, villageSel, onChange) {
    if (!talukSel || !gramSel || !villageSel) return;

    function fill(selectEl, items, placeholder) {
      selectEl.innerHTML = '<option value="">' + placeholder + '</option>';
      items.forEach(function (item) {
        var opt = document.createElement('option');
        opt.value = item.name;
        opt.textContent = item.name;
        selectEl.appendChild(opt);
      });
    }

    fill(talukSel, window.GP_LOCATIONS, 'Select Taluk');
    fill(gramSel, [], 'Select Gram Panchayat');
    fill(villageSel, [], 'Select Village');

    talukSel.addEventListener('change', function () {
      var taluk = window.GP_LOCATIONS.find(function (t) { return t.name === talukSel.value; });
      fill(gramSel, taluk ? taluk.grams : [], 'Select Gram Panchayat');
      fill(villageSel, [], 'Select Village');
      if (onChange) onChange();
    });

    gramSel.addEventListener('change', function () {
      var taluk = window.GP_LOCATIONS.find(function (t) { return t.name === talukSel.value; });
      var gram = taluk ? taluk.grams.find(function (g) { return g.name === gramSel.value; }) : null;
      fill(villageSel, gram ? gram.villages : [], 'Select Village');
      if (onChange) onChange();
    });

    villageSel.addEventListener('change', function () {
      if (onChange) onChange();
    });
  };

  // Language dropdown toggle (UI only; saves choice in localStorage)
  var langLabels = { en: 'English', kn: 'ಕನ್ನಡ', hi: 'हिन्दी' };
  var langWrap = document.querySelector('.lang-wrap');
  var langBtn = document.getElementById('langBtn');
  var langMenu = document.getElementById('langMenu');

  function setLangUI(code) {
    if (!langBtn || !langMenu) return;
    var safe = langLabels[code] ? code : 'en';
    langBtn.textContent = langLabels[safe] + ' ⌄';
    langMenu.querySelectorAll('[role="option"]').forEach(function (opt) {
      opt.setAttribute('aria-selected', opt.getAttribute('data-lang') === safe ? 'true' : 'false');
    });
    document.documentElement.lang = safe;
    try { localStorage.setItem('gp_lang', safe); } catch (e) {}
  }

  if (langWrap && langBtn && langMenu) {
    var saved = 'en';
    try { saved = localStorage.getItem('gp_lang') || 'en'; } catch (e) {}
    setLangUI(saved);

    langBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      var isOpen = langWrap.classList.toggle('open');
      langBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    });

    langMenu.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-lang]');
      if (!btn) return;
      setLangUI(btn.getAttribute('data-lang'));
      langWrap.classList.remove('open');
      langBtn.setAttribute('aria-expanded', 'false');
    });

    document.addEventListener('click', function (e) {
      if (!langWrap.contains(e.target)) {
        langWrap.classList.remove('open');
        langBtn.setAttribute('aria-expanded', 'false');
      }
    });
  }

  // Toast helper
  var toastTimer;
  window.gpToast = function (msg) {
    var existing = document.getElementById('gpToast');
    if (existing) existing.remove();
    var el = document.createElement('div');
    el.id = 'gpToast';
    el.className = 'toast';
    el.setAttribute('role', 'status');
    el.textContent = msg;
    document.body.appendChild(el);
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.remove(); }, 2800);
  };

  // Compress uploaded photo to a compact JPEG data URL for safe localStorage persistence
  window.gpReadPhotoDataUrl = function (file, callback) {
    if (!file) { callback(null); return; }
    var reader = new FileReader();
    reader.onerror = function () { callback(null); };
    reader.onload = function (ev) {
      var img = new Image();
      img.onerror = function () { callback(null); };
      img.onload = function () {
        var maxW = 640;
        var w = img.width;
        var h = img.height;
        if (w > maxW) {
          h = Math.round((h * maxW) / w);
          w = maxW;
        }
        try {
          var canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          canvas.getContext('2d').drawImage(img, 0, 0, w, h);
          callback(canvas.toDataURL('image/jpeg', 0.72));
        } catch (err) {
          callback(null);
        }
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  };

  // Shared localStorage ticket store for Option B (static demo persistence without MySQL)
  var STORE_KEY = 'gp_demo_tickets_v1';
  var STATUS_LABELS = {
    submitted: 'Submitted',
    in_progress: 'In Progress',
    awaiting_verification: 'Awaiting Verification',
    resolved: 'Resolved',
    reopened: 'Reopened'
  };
  var CATEGORY_PHOTO_CLASS = {
    water: 'i-tap',
    roads: 'i-road',
    electricity: 'i-road',
    sanitation: 'i-tree',
    other: 'i-bldg'
  };

  function formatNow() {
    var d = new Date();
    var months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    var hrs = d.getHours();
    var ampm = hrs >= 12 ? 'PM' : 'AM';
    var h12 = hrs % 12 || 12;
    var mins = String(d.getMinutes()).padStart(2, '0');
    return months[d.getMonth()] + ' ' + String(d.getDate()).padStart(2, '0') + ', ' + d.getFullYear() + ' · ' + h12 + ':' + mins + ' ' + ampm;
  }

  function formatShortDate(d) {
    d = d || new Date();
    var months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return months[d.getMonth()] + ' ' + String(d.getDate()).padStart(2, '0') + ', ' + d.getFullYear();
  }

  function makeSeedTickets() {
    return [
      {
        id: 'GP-7K4M2Q', category: 'Sanitation', taluk: 'Shivamogga', gram: 'Gajanur GP', village: 'Gajanur',
        description: 'Garbage collection bin near the dairy booth was overflowing and causing foul smell along the school walkway.',
        status: 'resolved', created: 'Dec 12, 2026', createdAt: '2026-12-12T09:15:00Z',
        citizenName: 'Hema Devi', citizenPhone: '9845011208', photoClass: 'i-tree', reopenCount: 0, overdue: false,
        timeline: [
          { status: 'submitted', label: 'Submitted', role: 'Citizen', date: 'Dec 12, 2026 · 09:15 AM', remark: 'Complaint registered with site photo.' },
          { status: 'in_progress', label: 'In Progress', role: 'Admin', date: 'Dec 13, 2026 · 11:00 AM', remark: 'Sanitation crew assigned to clear the overflowing bin and disinfect the spot.' },
          { status: 'awaiting_verification', label: 'Awaiting Verification', role: 'Admin', date: 'Dec 14, 2026 · 04:30 PM', remark: 'Work marked fixed by panchayat office. Sent for volunteer verification.' },
          { status: 'resolved', label: 'Resolved', role: 'Volunteer', date: 'Dec 15, 2026 · 10:20 AM', remark: 'Verified on site: bin cleared, lid replaced, and surrounding area swept clean.' }
        ],
        verification: { photoClass: 'i-bldg', remark: 'Verified on site: bin cleared, lid replaced, and surrounding area swept clean.', date: 'Dec 15, 2026 · 10:20 AM' }
      },
      {
        id: 'GP-5R8N3T', category: 'Water', taluk: 'Shivamogga', gram: 'Gajanur GP', village: 'Gajanur',
        description: 'Overhead tank valve near Ward 2 was dripping continuously, wasting drinking water every morning.',
        status: 'awaiting_verification', created: 'Dec 17, 2026', createdAt: '2026-12-17T08:40:00Z',
        fixedAt: 'Dec 18, 2026', daysWaiting: 2,
        citizenName: 'Farida Begum', citizenPhone: '9845011206', photoClass: 'i-tap', reopenCount: 0, overdue: false,
        timeline: [
          { status: 'submitted', label: 'Submitted', role: 'Citizen', date: 'Dec 17, 2026 · 08:40 AM', remark: 'Valve leak reported near Ward 2 junction.' },
          { status: 'in_progress', label: 'In Progress', role: 'Admin', date: 'Dec 17, 2026 · 02:10 PM', remark: 'Plumber dispatched with replacement gasket.' },
          { status: 'awaiting_verification', label: 'Awaiting Verification', role: 'Admin', date: 'Dec 18, 2026 · 05:00 PM', remark: 'Repair completed; awaiting volunteer verification.' }
        ]
      },
      {
        id: 'GP-7P2X9K', category: 'Roads', taluk: 'Shivamogga', gram: 'Gajanur GP', village: 'Gajanur',
        description: 'Cracked culvert slab edge near the bus stop corner was repaired with fresh concrete mix.',
        status: 'awaiting_verification', created: 'Dec 10, 2026', createdAt: '2026-12-10T09:00:00Z',
        fixedAt: 'Dec 12, 2026', daysWaiting: 8,
        citizenName: 'Prakash Rao', citizenPhone: '9845011299', photoClass: 'i-road', reopenCount: 0, overdue: true,
        timeline: [
          { status: 'submitted', label: 'Submitted', role: 'Citizen', date: 'Dec 10, 2026 · 09:00 AM', remark: 'Cracked culvert edge near bus stop.' },
          { status: 'in_progress', label: 'In Progress', role: 'Admin', date: 'Dec 11, 2026 · 10:30 AM', remark: 'Masonry crew assigned.' },
          { status: 'awaiting_verification', label: 'Awaiting Verification', role: 'Admin', date: 'Dec 12, 2026 · 04:00 PM', remark: 'Concrete mix applied; waiting for volunteer check.' }
        ]
      },
      {
        id: 'GP-2P9W4L', category: 'Roads', taluk: 'Bhadravathi', gram: 'Holehonnur GP', village: 'Holehonnur',
        description: 'Pothole patching at the school crossroad washed away after rain, making two-wheeler travel unsafe.',
        status: 'reopened', created: 'Dec 10, 2026', createdAt: '2026-12-10T10:05:00Z',
        citizenName: 'Kiran Shetty', citizenPhone: '9845011211', photoClass: 'i-road', reopenCount: 1, overdue: false,
        timeline: [
          { status: 'submitted', label: 'Submitted', role: 'Citizen', date: 'Dec 10, 2026 · 10:05 AM', remark: 'Road surface damaged near primary school gate.' },
          { status: 'in_progress', label: 'In Progress', role: 'Admin', date: 'Dec 11, 2026 · 09:30 AM', remark: 'Patching crew assigned.' },
          { status: 'awaiting_verification', label: 'Awaiting Verification', role: 'Admin', date: 'Dec 13, 2026 · 03:15 PM', remark: 'Cold-mix asphalt applied.' },
          { status: 'reopened', label: 'Reopened', role: 'Volunteer', date: 'Dec 14, 2026 · 11:45 AM', remark: 'Patching is still loose and crumbling on the left side.' }
        ]
      },
      {
        id: 'GP-4M1Q6X', category: 'Electricity', taluk: 'Thirthahalli', gram: 'Agumbe GP', village: 'Agumbe',
        description: 'Three LED streetlights on Temple Street have not turned on for four nights.',
        status: 'in_progress', created: 'Dec 16, 2026', createdAt: '2026-12-16T19:20:00Z',
        citizenName: 'Deepa Rao', citizenPhone: '9845011204', photoClass: 'i-road', reopenCount: 0, overdue: false,
        timeline: [
          { status: 'submitted', label: 'Submitted', role: 'Citizen', date: 'Dec 16, 2026 · 07:20 PM', remark: 'Dark stretch reported near Temple Street.' },
          { status: 'in_progress', label: 'In Progress', role: 'Admin', date: 'Dec 17, 2026 · 10:00 AM', remark: 'Assigned to panchayat field electrician.' }
        ]
      },
      {
        id: 'GP-DM0001', category: 'Water', taluk: 'Shivamogga', gram: 'Gajanur GP', village: 'Gajanur',
        description: 'Public borewell handpump near the primary school is loose and leaking water.',
        status: 'submitted', created: 'Dec 18, 2026', createdAt: '2026-12-18T09:20:00Z',
        citizenName: 'Arun Kumar', citizenPhone: '9845011201', photoClass: 'i-tap', reopenCount: 0, overdue: false,
        timeline: [
          { status: 'submitted', label: 'Submitted', role: 'Citizen', date: 'Dec 18, 2026 · 09:20 AM', remark: 'Handpump leaking continuously.' }
        ]
      },
      {
        id: 'GP-DM0005', category: 'Sanitation', taluk: 'Sorab', gram: 'Anavatti GP', village: 'Anavatti',
        description: 'Open storm-water drain near the weekly market needs silt removal.',
        status: 'in_progress', created: 'Dec 15, 2026', createdAt: '2026-12-15T08:25:00Z',
        citizenName: 'Eshwar Naik', citizenPhone: '9845011205', photoClass: 'i-tree', reopenCount: 0, overdue: false,
        timeline: [
          { status: 'submitted', label: 'Submitted', role: 'Citizen', date: 'Dec 15, 2026 · 08:25 AM', remark: 'Complaint registered.' },
          { status: 'in_progress', label: 'In Progress', role: 'Admin', date: 'Dec 16, 2026 · 09:45 AM', remark: 'Drain clearing scheduled.' }
        ]
      },
      {
        id: 'GP-DM0007', category: 'Roads', taluk: 'Thirthahalli', gram: 'Agumbe GP', village: 'Agumbe',
        description: 'Culvert slab near the forest check-post road had a deep pothole.',
        status: 'awaiting_verification', created: 'Dec 07, 2026', createdAt: '2026-12-07T08:50:00Z',
        fixedAt: 'Dec 09, 2026', daysWaiting: 10,
        citizenName: 'Ganesh Bhat', citizenPhone: '9845011207', photoClass: 'i-road', reopenCount: 0, overdue: true,
        timeline: [
          { status: 'submitted', label: 'Submitted', role: 'Citizen', date: 'Dec 07, 2026 · 08:50 AM', remark: 'Deep pothole near culvert.' },
          { status: 'in_progress', label: 'In Progress', role: 'Admin', date: 'Dec 08, 2026 · 11:00 AM', remark: 'Repair crew dispatched.' },
          { status: 'awaiting_verification', label: 'Awaiting Verification', role: 'Admin', date: 'Dec 09, 2026 · 04:45 PM', remark: 'Slab repaired; awaiting volunteer verification.' }
        ]
      },
      {
        id: 'GP-DM0009', category: 'Water', taluk: 'Bhadravathi', gram: 'Holehonnur GP', village: 'Holehonnur',
        description: 'Pipeline joint leak near the community hall wasted drinking water.',
        status: 'resolved', created: 'Dec 09, 2026', createdAt: '2026-12-09T10:00:00Z',
        citizenName: 'Irfan Ahmed', citizenPhone: '9845011209', photoClass: 'i-tap', reopenCount: 0, overdue: false,
        timeline: [
          { status: 'submitted', label: 'Submitted', role: 'Citizen', date: 'Dec 09, 2026 · 10:00 AM', remark: 'Leak reported near community hall.' },
          { status: 'in_progress', label: 'In Progress', role: 'Admin', date: 'Dec 10, 2026 · 09:00 AM', remark: 'Maintenance team started work.' },
          { status: 'awaiting_verification', label: 'Awaiting Verification', role: 'Admin', date: 'Dec 11, 2026 · 03:30 PM', remark: 'Joint replaced by plumber.' },
          { status: 'resolved', label: 'Resolved', role: 'Volunteer', date: 'Dec 12, 2026 · 11:10 AM', remark: 'Confirmed no leakage after pressure test.' }
        ],
        verification: { photoClass: 'i-tap', remark: 'Confirmed no leakage after pressure test.', date: 'Dec 12, 2026 · 11:10 AM' }
      }
    ];
  }

  function loadTickets() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length) return parsed;
      }
    } catch (e) {}
    var seeded = makeSeedTickets();
    saveTickets(seeded);
    return seeded;
  }

  function saveTickets(list) {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(list));
      return true;
    } catch (e) {
      // Fallback: strip large photo data URLs if storage quota is full
      try {
        var slim = list.map(function (t) {
          var copy = Object.assign({}, t);
          if (copy.photoDataUrl && copy.photoDataUrl.length > 50000) delete copy.photoDataUrl;
          return copy;
        });
        localStorage.setItem(STORE_KEY, JSON.stringify(slim));
        return true;
      } catch (e2) {
        return false;
      }
    }
  }

  window.gpStore = {
    statusLabels: STATUS_LABELS,
    formatNow: formatNow,
    formatShortDate: formatShortDate,
    getTickets: loadTickets,
    saveTickets: saveTickets,
    getTicket: function (id) {
      var code = String(id || '').trim().toUpperCase();
      return loadTickets().find(function (t) { return t.id.toUpperCase() === code; }) || null;
    },
    addTicket: function (input) {
      var list = loadTickets();
      var catKey = String(input.category || 'other').toLowerCase();
      var catLabel = catKey.charAt(0).toUpperCase() + catKey.slice(1);
      var gramText = input.gram ? (input.gram.indexOf('GP') >= 0 ? input.gram : input.gram + ' GP') : '';
      var ticket = {
        id: input.id,
        category: catLabel,
        taluk: input.taluk,
        gram: gramText,
        village: input.village,
        description: input.description,
        status: 'submitted',
        created: formatShortDate(new Date()),
        createdAt: new Date().toISOString(),
        citizenName: input.citizenName,
        citizenPhone: input.citizenPhone,
        photoClass: CATEGORY_PHOTO_CLASS[catKey] || 'i-bldg',
        photoDataUrl: input.photoDataUrl || null,
        reopenCount: 0,
        overdue: false,
        timeline: [
          {
            status: 'submitted',
            label: 'Submitted',
            role: 'Citizen',
            date: formatNow(),
            remark: input.photoDataUrl ? 'Complaint registered with site photo.' : 'Complaint registered online.'
          }
        ]
      };
      list.unshift(ticket);
      saveTickets(list);
      return ticket;
    },
    updateTicketStatus: function (id, nextStatus, role, remark, extra) {
      var list = loadTickets();
      var code = String(id || '').trim().toUpperCase();
      var ticket = list.find(function (t) { return t.id.toUpperCase() === code; });
      if (!ticket) return null;

      ticket.status = nextStatus;
      ticket.timeline = ticket.timeline || [];
      ticket.timeline.push({
        status: nextStatus,
        label: STATUS_LABELS[nextStatus] || nextStatus,
        role: role || 'Admin',
        date: formatNow(),
        remark: remark || ''
      });

      if (nextStatus === 'awaiting_verification') {
        ticket.fixedAt = formatShortDate(new Date());
        ticket.daysWaiting = 0;
        ticket.overdue = false;
      } else if (nextStatus === 'reopened') {
        ticket.reopenCount = (ticket.reopenCount || 0) + 1;
        ticket.overdue = false;
        if (extra && extra.verification) ticket.verification = extra.verification;
      } else if (nextStatus === 'resolved') {
        ticket.overdue = false;
        if (extra && extra.verification) ticket.verification = extra.verification;
      }

      saveTickets(list);
      return ticket;
    },
    getCounts: function () {
      var list = loadTickets();
      var c = { total: list.length, submitted: 0, in_progress: 0, awaiting_verification: 0, resolved: 0, reopened: 0, overdue: 0 };
      list.forEach(function (t) {
        if (typeof c[t.status] === 'number') c[t.status]++;
        if (t.status === 'awaiting_verification' && t.overdue) c.overdue++;
      });
      c.completed = c.resolved;
      c.notCompleted = c.submitted + c.in_progress + c.awaiting_verification + c.reopened;
      c.completedPct = c.total ? Math.round((c.completed / c.total) * 100) : 0;
      c.notCompletedPct = c.total ? (100 - c.completedPct) : 0;
      return c;
    }
  };

  // Sync Home page Complaint Status card with localStorage counts if present
  var csCard = document.querySelector('.cs-card');
  if (csCard && window.gpStore) {
    var counts = window.gpStore.getCounts();
    var mapStats = {
      'completed': counts.completed,
      'completed-pct': counts.completedPct + '%',
      'not-completed': counts.notCompleted,
      'not-completed-pct': counts.notCompletedPct + '%',
      'total': counts.total,
      'submitted': counts.submitted,
      'in_progress': counts.in_progress,
      'awaiting_verification': counts.awaiting_verification,
      'reopened': counts.reopened
    };
    Object.keys(mapStats).forEach(function (k) {
      csCard.querySelectorAll('[data-stat="' + k + '"]').forEach(function (el) {
        el.textContent = mapStats[k];
      });
    });
    var barDone = csCard.querySelector('.cs-bar-done');
    var barOpen = csCard.querySelector('.cs-bar-open');
    if (barDone && barOpen) {
      barDone.style.width = counts.completedPct + '%';
      barOpen.style.width = counts.notCompletedPct + '%';
      barDone.innerHTML = '<span data-i18n="home.completedShort">Completed</span> ' + counts.completedPct + '%';
      barOpen.innerHTML = '<span data-i18n="home.notCompletedShort">Not Completed</span> ' + counts.notCompletedPct + '%';
    }
    var bar = csCard.querySelector('.cs-bar');
    if (bar) bar.setAttribute('aria-label', counts.completedPct + ' percent completed, ' + counts.notCompletedPct + ' percent not completed');
  }

  // Close open modals / drawers on Escape key or backdrop click
  document.addEventListener('click', function (e) {
    var closeBtn = e.target.closest('[data-close-modal]');
    if (closeBtn) {
      var target = document.getElementById(closeBtn.getAttribute('data-close-modal'));
      if (target) target.classList.add('hidden');
      return;
    }
    if (e.target.classList.contains('modal-backdrop') || e.target.classList.contains('drawer-backdrop')) {
      e.target.classList.add('hidden');
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (langWrap) {
        langWrap.classList.remove('open');
        if (langBtn) langBtn.setAttribute('aria-expanded', 'false');
      }
      document.querySelectorAll('.modal-backdrop:not(.hidden), .drawer-backdrop:not(.hidden)').forEach(function (el) {
        el.classList.add('hidden');
      });
    }
  });
})();
