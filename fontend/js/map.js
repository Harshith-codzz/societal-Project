/* UI behaviour for map.html (S7) using Leaflet 1.9 + OpenStreetMap.
   Displays interactive taluk markers across Shivamogga district (no
   placeholder green boxes). Hover shows only the taluk name; click zooms
   to the taluk, shows village pins, and opens the info panel. */
(function () {
  'use strict';

  var mapLoading = document.getElementById('mapLoading');
  var mapError = document.getElementById('mapError');
  var backBtn = document.getElementById('backToDistrictBtn');
  var panel = document.getElementById('mapInfoPanel');
  var closePanelBtn = document.getElementById('closeMapPanelBtn');

  // Approximate coordinates for the 7 taluks of Shivamogga district
  var TALUK_CENTERS = [
    { key: 'shivamogga', name: 'Shivamogga', lat: 13.9299, lng: 75.5681 },
    { key: 'bhadravathi', name: 'Bhadravathi', lat: 13.8485, lng: 75.7050 },
    { key: 'thirthahalli', name: 'Thirthahalli', lat: 13.6897, lng: 75.2450 },
    { key: 'hosanagara', name: 'Hosanagara', lat: 13.9175, lng: 75.0686 },
    { key: 'sagara', name: 'Sagara', lat: 14.1642, lng: 75.0294 },
    { key: 'sorab', name: 'Sorab', lat: 14.3792, lng: 75.0910 },
    { key: 'shikaripura', name: 'Shikaripura', lat: 14.2690, lng: 75.3517 }
  ];

  if (typeof L === 'undefined') {
    if (mapLoading) mapLoading.classList.add('hidden');
    if (mapError) mapError.classList.remove('hidden');
    return;
  }

  var map = L.map('districtMap', { scrollWheelZoom: true }).setView([14.02, 75.28], 9);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 18,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
  }).addTo(map);

  var taluksLayer = L.layerGroup().addTo(map);
  var pinsLayer = L.layerGroup().addTo(map);
  var districtBounds = null;

  function findTalukData(key, name) {
    var list = window.GP_LOCATIONS || [];
    return list.find(function (t) {
      return t.key === key || t.name.toLowerCase() === String(name || '').toLowerCase();
    });
  }

  function showDistrictView() {
    pinsLayer.clearLayers();
    if (!map.hasLayer(taluksLayer)) taluksLayer.addTo(map);
    panel.classList.add('hidden');
    backBtn.classList.add('hidden');
    if (districtBounds) {
      map.fitBounds(districtBounds, { padding: [36, 36] });
    }
  }

  function openTaluk(props) {
    pinsLayer.clearLayers();
    if (map.hasLayer(taluksLayer)) map.removeLayer(taluksLayer);
    backBtn.classList.remove('hidden');

    var taluk = findTalukData(props.key, props.name);
    var gramCount = taluk ? taluk.grams.length : 0;
    var villages = [];
    if (taluk) {
      taluk.grams.forEach(function (g) {
        g.villages.forEach(function (v) {
          villages.push({ name: v.name, gram: g.name, lat: v.lat, lng: v.lng });
        });
      });
    }

    document.getElementById('mapPanelTaluk').textContent = props.name;
    document.getElementById('mapGramCount').textContent = gramCount;
    document.getElementById('mapVillageCount').textContent = villages.length;

    var listEl = document.getElementById('mapVillageList');
    listEl.innerHTML = '';
    var latLngs = [];
    villages.forEach(function (v) {
      latLngs.push([v.lat, v.lng]);
      var marker = L.marker([v.lat, v.lng]).bindPopup(
        '<strong>' + v.name + '</strong><br>Gram Panchayat: ' + v.gram
      );
      marker.addTo(pinsLayer);

      var item = document.createElement('div');
      item.className = 'map-village-item';
      item.innerHTML = '<b>' + v.name + '</b><span>' + v.gram + ' GP</span>';
      listEl.appendChild(item);
    });

    if (latLngs.length) {
      map.fitBounds(L.latLngBounds(latLngs), { padding: [50, 50], maxZoom: 12 });
    } else {
      map.setView([props.lat, props.lng], 11);
    }

    panel.classList.remove('hidden');
  }

  function mountTalukPins() {
    if (mapLoading) mapLoading.classList.add('hidden');
    var coords = [];
    TALUK_CENTERS.forEach(function (t) {
      coords.push([t.lat, t.lng]);
      var marker = L.marker([t.lat, t.lng]);
      // Tooltip shows ONLY the taluk name on hover
      marker.bindTooltip(t.name, { direction: 'top', offset: [0, -28] });
      marker.on('click', function () {
        openTaluk(t);
      });
      marker.addTo(taluksLayer);
    });

    districtBounds = L.latLngBounds(coords);
    map.fitBounds(districtBounds, { padding: [36, 36] });
  }

  backBtn.addEventListener('click', showDistrictView);
  closePanelBtn.addEventListener('click', showDistrictView);

  mountTalukPins();
})();
