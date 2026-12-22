import '/js/layout.js';
import { apiFetch } from '/js/api.js';

const POLYGON_STYLE = {
  color: '#14532d',
  weight: 0,
  opacity: 0,
  fillColor: '#15803d',
  fillOpacity: 0,
};

const POLYGON_HIGHLIGHT_STYLE = {
  color: '#14532d',
  weight: 0,
  opacity: 0,
  fillColor: '#16a34a',
  fillOpacity: 0,
};

function getLocalizedName(item) {
  const lang = localStorage.getItem('gp_lang') || 'en';
  if (lang === 'kn' && item.name_kn) return item.name_kn;
  if (lang === 'hi' && item.name_hi) return item.name_hi;
  return item.name;
}

document.addEventListener('DOMContentLoaded', async () => {
  const errorBanner = document.getElementById('mapErrorBanner');
  const infoPanel = document.getElementById('mapInfoPanel');
  const panelTalukName = document.getElementById('panelTalukName');
  const panelGramCount = document.getElementById('panelGramCount');
  const panelVillageCount = document.getElementById('panelVillageCount');
  const backToDistrictBtn = document.getElementById('backToDistrictBtn');
  const panelBackBtn = document.getElementById('panelBackBtn');

  // Initialize Leaflet map centered on Shivamogga district
  const map = L.map('shivamoggaMap').setView([13.95, 75.3], 9);

  L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}', {
    maxZoom: 18,
    attribution: 'Tiles &copy; Esri &mdash; Source: Esri, HERE, Garmin, USGS, Intermap, NGA, OpenStreetMap contributors',
  }).addTo(map);

  const villageMarkersLayer = L.layerGroup().addTo(map);
  let geoJsonLayer = null;
  let talukByKey = new Map();
  let selectedSummary = null;
  let selectedVillages = [];

  function renderSelectedTalukInfo() {
    if (!selectedSummary) return;
    panelTalukName.textContent = getLocalizedName(selectedSummary);
    panelGramCount.textContent = selectedSummary.gram_count ?? 0;
    panelVillageCount.textContent = selectedSummary.village_count ?? 0;
    villageMarkersLayer.clearLayers();
    for (const v of selectedVillages) {
      const marker = L.marker([Number(v.latitude), Number(v.longitude)]);
      marker.bindPopup(`<strong>${getLocalizedName(v)}</strong><br/>${v.gram_name}`);
      marker.addTo(villageMarkersLayer);
    }
  }

  function resetToDistrictView() {
    selectedSummary = null;
    selectedVillages = [];
    villageMarkersLayer.clearLayers();
    infoPanel.hidden = true;
    backToDistrictBtn.hidden = true;
    if (geoJsonLayer) {
      map.fitBounds(geoJsonLayer.getBounds(), { padding: [16, 16] });
    }
    setTimeout(() => map.invalidateSize(), 150);
  }

  backToDistrictBtn.addEventListener('click', resetToDistrictView);
  panelBackBtn.addEventListener('click', resetToDistrictView);

  try {
    const [talukData, geoRes] = await Promise.all([
      apiFetch('/map/taluks'),
      fetch('/data/taluks.geojson').then((r) => {
        if (!r.ok) throw new Error('GeoJSON not found');
        return r.json();
      }),
    ]);

    for (const tk of talukData.taluks || []) {
      talukByKey.set(tk.geojson_key, tk);
    }

    geoJsonLayer = L.geoJSON(geoRes, {
      style: () => POLYGON_STYLE,
      onEachFeature: (feature, layer) => {
        const key = feature.properties?.key;
        const dbTaluk = talukByKey.get(key);
        const displayName = dbTaluk ? getLocalizedName(dbTaluk) : (feature.properties?.name || key);

        // Hover: highlight polygon and show ONLY the taluk name
        layer.bindTooltip(displayName, { sticky: true, direction: 'top' });

        layer.on('mouseover', () => {
          layer.setStyle(POLYGON_HIGHLIGHT_STYLE);
        });
        layer.on('mouseout', () => {
          geoJsonLayer.resetStyle(layer);
        });

        // Click: zoom in, show village pins, open info panel
        layer.on('click', async () => {
          if (!dbTaluk) return;

          map.fitBounds(layer.getBounds(), { padding: [24, 24] });
          villageMarkersLayer.clearLayers();
          backToDistrictBtn.hidden = false;

          try {
            const [summary, vilData] = await Promise.all([
              apiFetch(`/map/taluks/${dbTaluk.id}/summary`),
              apiFetch(`/map/taluks/${dbTaluk.id}/villages`),
            ]);

            selectedSummary = summary;
            selectedVillages = vilData.villages || [];
            renderSelectedTalukInfo();
            infoPanel.hidden = false;

            setTimeout(() => map.invalidateSize(), 150);
          } catch {
            errorBanner.hidden = false;
          }
        });
      },
    }).addTo(map);

    map.fitBounds(geoJsonLayer.getBounds(), { padding: [16, 16] });

    window.addEventListener('gp:langchange', () => {
      geoJsonLayer?.eachLayer((layer) => {
        const key = layer.feature?.properties?.key;
        const dbTaluk = talukByKey.get(key);
        if (dbTaluk) {
          layer.setTooltipContent(getLocalizedName(dbTaluk));
        }
      });
      renderSelectedTalukInfo();
    });
  } catch {
    errorBanner.hidden = false;
  }
});
