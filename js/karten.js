// Kartenhintergründe (Lagekarte, freie Karte, Passpunkte der Pläne)
const ESRI = 'https://server.arcgisonline.com/ArcGIS/rest/services';
export const BASES = {
  hybrid: {
    name: 'Satellit + Straßen', layers: [
      { url: ESRI + '/World_Imagery/MapServer/tile/{z}/{y}/{x}', maxNativeZoom: 19, cors: true, attr: 'Luftbild © Esri, Maxar, Earthstar Geographics' },
      { url: ESRI + '/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}', maxNativeZoom: 18, cors: true, attr: '' },
      { url: ESRI + '/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}', maxNativeZoom: 18, cors: true, attr: '' },
    ],
  },
  sat: { name: 'Satellit', layers: [{ url: ESRI + '/World_Imagery/MapServer/tile/{z}/{y}/{x}', maxNativeZoom: 19, cors: true, attr: 'Luftbild © Esri, Maxar, Earthstar Geographics' }] },
  osm: { name: 'Straßenkarte (OSM)', layers: [{ url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png', maxNativeZoom: 19, cors: true, attr: '© OpenStreetMap-Mitwirkende' }] },
  none: { name: 'Ohne Kartenhintergrund', layers: [] },
  basemap: { name: 'basemap.de (amtlich)', layers: [{ url: 'https://sgx.geodatenzentrum.de/wmts_basemapde/tile/1.0.0/de_basemapde_web_raster_farbe/default/GLOBAL_WEBMERCATOR/{z}/{y}/{x}.png', maxNativeZoom: 18, cors: false, attr: '© basemap.de / BKG' }] },
};
