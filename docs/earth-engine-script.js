/****
 * FluxCast Sri Lanka Google Earth Engine Explorer
 *
 * Copy this script into the Earth Engine Code Editor and publish it as a web app.
 * The script assembles a map focused on Sri Lanka with toggleable layers, time controls,
 * measurement utilities, export helpers, and base map switching.
 ****/

// --- Configuration ---------------------------------------------------------
var SL_BOUNDS = ee.Geometry.Rectangle([79.35, 5.4, 82.15, 10.1], null, false);
var SL_CENTER = { lat: 7.8731, lon: 80.7718 };

var DEFAULT_S2_DAYS = 30;
var DEFAULT_VIIRS_MONTHS = 12;

// Provide the Earth Engine asset id for the district-level energy choropleth.
// Leave as null if the asset is not available.
var DISTRICT_ENERGY_ASSET = null; // e.g. 'users/fluxcast/district_energy_2024'
var ENERGY_PROPERTY = 'energy_twh';
var ENERGY_BREAKS = [0, 0.5, 1, 2, 3, 4];
var ENERGY_PALETTE = ['#0f172a', '#1d4ed8', '#2563eb', '#22d3ee', '#4ade80', '#bef264'];

// --- Map scaffolding -------------------------------------------------------
Map.setControlVisibility({
  all: false,
  zoomControl: true,
  scaleControl: true,
  fullscreenControl: true,
  mapTypeControl: false,
});
Map.setOptions('SATELLITE');
Map.setCenter(SL_CENTER.lon, SL_CENTER.lat, 7);
Map.style().set('cursor', 'crosshair');

ui.root.clear();
var mapPanel = ui.Panel(Map, null, { stretch: 'both' });
var controlPanel = ui.Panel({
  layout: ui.Panel.Layout.flow('vertical', true),
  style: {
    width: '360px',
    padding: '16px',
    backgroundColor: '#04070F',
    color: '#F8FAFC',
    fontSize: '13px',
  },
});
ui.root.add(ui.SplitPanel(controlPanel, mapPanel));

controlPanel.add(
  ui.Label({
    value: 'Sri Lanka Google Earth Engine Explorer',
    style: {
      fontSize: '18px',
      fontWeight: 'bold',
      margin: '0 0 12px 0',
      color: '#FFFFFF',
    },
  })
);

// --- Helper functions ------------------------------------------------------
function formatDateRange(range) {
  var start = ee.Date(range.start()).format('YYYY-MM-dd');
  var end = ee.Date(range.end()).format('YYYY-MM-dd');
  return start.cat(' → ').cat(end);
}

function clampToBounds(mapInstance) {
  mapInstance.centerObject(SL_BOUNDS, 7);
}

function computeSliderRangeFromDays(days) {
  var now = ee.Date(Date.now());
  return ee.DateRange(now.advance(-days, 'day'), now);
}

function computeSliderRangeFromMonths(months) {
  var now = ee.Date(Date.now());
  return ee.DateRange(now.advance(-months, 'month'), now);
}

var LEGENDS = {
  sentinel: {
    title: 'Sentinel-2 RGB',
    entries: [
      { color: '#1f2937', label: 'Water & shadow' },
      { color: '#22d3ee', label: 'Urban / bare' },
      { color: '#4ade80', label: 'Vegetation' },
      { color: '#fde047', label: 'Dry vegetation' },
    ],
  },
  viirs: {
    title: 'VIIRS Night Lights',
    entries: [
      { color: '#000004', label: '0 nW' },
      { color: '#2c105c', label: '10 nW' },
      { color: '#711f81', label: '20 nW' },
      { color: '#b63679', label: '30 nW' },
      { color: '#ee605e', label: '45 nW' },
      { color: '#ffa600', label: '60 nW' },
    ],
  },
  population: {
    title: 'Population density (people/km²)',
    entries: [
      { color: '#0f172a', label: '< 25' },
      { color: '#1e3a8a', label: '25-100' },
      { color: '#2563eb', label: '100-250' },
      { color: '#38bdf8', label: '250-500' },
      { color: '#facc15', label: '500-1000' },
      { color: '#fb923c', label: '1000+' },
    ],
  },
  energy: {
    title: 'District energy (TWh)',
    entries: ENERGY_BREAKS.map(function (value, index) {
      if (index === ENERGY_BREAKS.length - 1) return null;
      var next = ENERGY_BREAKS[index + 1];
      return {
        color: ENERGY_PALETTE[index],
        label: value + ' - ' + next,
      };
    }).filter(function (x) { return x !== null; }),
  },
};

function renderLegend(key) {
  var legend = LEGENDS[key];
  if (!legend) return null;
  var panel = ui.Panel({ style: { margin: '12px 0 0 0', padding: '12px', backgroundColor: '#0B1220', border: '1px solid #1E293B', borderRadius: '12px' } });
  panel.add(ui.Label({ value: legend.title, style: { fontWeight: 'bold', margin: '0 0 8px 0', color: '#F8FAFC' } }));
  legend.entries.forEach(function (entry) {
    var row = ui.Panel({ layout: ui.Panel.Layout.flow('horizontal'), style: { margin: '0 0 4px 0', alignItems: 'center' } });
    row.add(ui.Label({
      style: {
        backgroundColor: entry.color,
        padding: '0 12px',
        margin: '0 8px 0 0',
        height: '12px',
        borderRadius: '6px',
      },
    }));
    row.add(ui.Label({ value: entry.label, style: { color: '#CBD5F5', fontSize: '12px' } }));
    panel.add(row);
  });
  return panel;
}

function encodeViewportToGeoJSON(bounds) {
  var coords = [
    [bounds[0], bounds[1]],
    [bounds[2], bounds[1]],
    [bounds[2], bounds[3]],
    [bounds[0], bounds[3]],
    [bounds[0], bounds[1]],
  ];
  var featureCollection = {
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        properties: {},
        geometry: {
          type: 'Polygon',
          coordinates: [coords],
        },
      },
    ],
  };
  return 'https://geojson.io/#data=data:application/json,' + encodeURIComponent(JSON.stringify(featureCollection));
}

// --- Layers ----------------------------------------------------------------
var now = ee.Date(Date.now());
var sentinelRange = ee.DateRange(now.advance(-DEFAULT_S2_DAYS, 'day'), now);
var viirsRange = ee.DateRange(now.advance(-DEFAULT_VIIRS_MONTHS, 'month'), now);

var s2Collection = ee
  .ImageCollection('COPERNICUS/S2_HARMONIZED')
  .filterBounds(SL_BOUNDS)
  .filter(ee.Filter.lt('CLOUDY_PIXEL_PERCENTAGE', 20));

function buildSentinel(range) {
  var filtered = s2Collection.filterDate(range.start(), range.end()).median();
  var clipped = filtered.clip(SL_BOUNDS);
  return {
    raw: clipped,
    vis: clipped.visualize({ bands: ['B4', 'B3', 'B2'], min: 0, max: 3000 }),
  };
}

var sentinelState = buildSentinel(sentinelRange);
var sentinelLayer = ui.Map.Layer(sentinelState.vis, {}, 'Sentinel-2 (Last 30 days)', true);

var viirsCollection = ee
  .ImageCollection('NOAA/VIIRS/DNB/MONTHLY_V1/VCMSLCFG')
  .filterBounds(SL_BOUNDS);

function buildViirs(range) {
  var filtered = viirsCollection.filterDate(range.start(), range.end()).mean().select('avg_rad');
  var clipped = filtered.clip(SL_BOUNDS);
  return {
    raw: clipped,
    vis: clipped.visualize({
      min: 0,
      max: 60,
      palette: ['#000004', '#2c105c', '#711f81', '#b63679', '#ee605e', '#ffa600'],
    }),
  };
}

var viirsState = buildViirs(viirsRange);
var viirsLayer = ui.Map.Layer(viirsState.vis, {}, 'VIIRS Night Lights (Last 12 months)', true);

var elevation = ee.Image('USGS/SRTMGL1_003').clip(SL_BOUNDS);
var hillshade = ee.Terrain.hillshade(elevation);
var hillLayer = ui.Map.Layer(hillshade.visualize({ min: 0, max: 255 }), {}, 'Elevation & Hillshade', false);

var population = ee.Image('WorldPop/GP/100m/pop/2020').clip(SL_BOUNDS);
var populationLayer = ui.Map.Layer(
  population.visualize({
    min: 0,
    max: 2000,
    palette: ['#0f172a', '#1e3a8a', '#2563eb', '#38bdf8', '#facc15', '#fb923c'],
  }),
  {},
  'Population Density (WorldPop 2020)',
  false
);

var adminLevel1 = ee.FeatureCollection('FAO/GAUL/2015/level1').filter(ee.Filter.eq('ADM0_NAME', 'Sri Lanka'));
var adminLevel2 = ee.FeatureCollection('FAO/GAUL/2015/level2').filter(ee.Filter.eq('ADM0_NAME', 'Sri Lanka'));
var adminLevel1Layer = ui.Map.Layer(
  adminLevel1.style({ color: '#38bdf8', fillColor: '00000000', width: 1.5 }),
  {},
  'Administrative Boundaries (ADM1)',
  false
);
var adminLevel2Layer = ui.Map.Layer(
  adminLevel2.style({ color: '#f97316', fillColor: '00000000', width: 1 }),
  {},
  'Administrative Boundaries (ADM2)',
  true
);

var energyLayer = null;
var energyState = null;
if (DISTRICT_ENERGY_ASSET) {
  var energyFeatures = ee.FeatureCollection(DISTRICT_ENERGY_ASSET).filterBounds(SL_BOUNDS);
  var energyImage = energyFeatures.reduceToImage({ properties: [ENERGY_PROPERTY], reducer: ee.Reducer.first() });
  energyState = energyImage.clip(SL_BOUNDS);
  energyLayer = ui.Map.Layer(
    energyState.visualize({
      min: ENERGY_BREAKS[0],
      max: ENERGY_BREAKS[ENERGY_BREAKS.length - 1],
      palette: ENERGY_PALETTE,
    }),
    {},
    'District Energy Choropleth',
    false
  );
}

Map.layers().reset();
Map.layers().add(sentinelLayer);
Map.layers().add(viirsLayer);
Map.layers().add(hillLayer);
Map.layers().add(populationLayer);
Map.layers().add(adminLevel1Layer);
Map.layers().add(adminLevel2Layer);
if (energyLayer) {
  Map.layers().add(energyLayer);
}

// --- Layer controls --------------------------------------------------------
var layerPanel = ui.Panel({ style: { padding: '12px', backgroundColor: '#0B1220', borderRadius: '12px', border: '1px solid #1E293B' } });
layerPanel.add(ui.Label({ value: 'Layers', style: { fontWeight: 'bold', fontSize: '14px', margin: '0 0 8px 0', color: '#E2E8F0' } }));

var layerRegistry = [
  { key: 'sentinel', label: 'Sentinel-2 (visual)', layer: sentinelLayer, legend: renderLegend('sentinel') },
  { key: 'viirs', label: 'Night lights (VIIRS)', layer: viirsLayer, legend: renderLegend('viirs') },
  { key: 'hill', label: 'Elevation & hillshade', layer: hillLayer, legend: null },
  { key: 'population', label: 'Population density', layer: populationLayer, legend: renderLegend('population') },
  { key: 'adm1', label: 'Administrative boundaries – ADM1', layer: adminLevel1Layer, legend: null },
  { key: 'adm2', label: 'Administrative boundaries – ADM2', layer: adminLevel2Layer, legend: null },
];
if (energyLayer) {
  layerRegistry.push({ key: 'energy', label: 'District energy choropleth', layer: energyLayer, legend: renderLegend('energy') });
}

var legendContainer = ui.Panel({ style: { margin: '12px 0 0 0' } });

layerRegistry.forEach(function (entry) {
  var checkbox = ui.Checkbox({
    label: entry.label,
    value: entry.layer.getShown(),
    style: { color: '#F8FAFC', margin: '4px 0' },
    onChange: function (checked) {
      entry.layer.setShown(checked);
      legendContainer.clear();
      layerRegistry.forEach(function (candidate) {
        if (candidate.layer.getShown() && candidate.legend) {
          legendContainer.add(candidate.legend);
        }
      });
    },
  });
  layerPanel.add(checkbox);
});
layerPanel.add(legendContainer);
controlPanel.add(layerPanel);

legendContainer.clear();
layerRegistry.forEach(function (entry) {
  if (entry.layer.getShown() && entry.legend) {
    legendContainer.add(entry.legend);
  }
});

// --- Time controls ---------------------------------------------------------
var timePanel = ui.Panel({ style: { padding: '12px', margin: '12px 0', backgroundColor: '#0B1220', borderRadius: '12px', border: '1px solid #1E293B' } });
timePanel.add(ui.Label({ value: 'Time window', style: { fontWeight: 'bold', fontSize: '14px', margin: '0 0 8px 0', color: '#E2E8F0' } }));

var sentinelPreset = ui.Select({
  items: [
    { label: 'Last 30 days', value: '30' },
    { label: 'Last 12 months', value: '365' },
    { label: 'Custom', value: 'custom' },
  ],
  value: '30',
  style: { stretch: 'horizontal', margin: '0 0 4px 0' },
});

var sentinelSlider = ui.DateSlider({
  start: now.advance(-2, 'year'),
  end: now,
  value: sentinelRange,
  period: 1,
  style: { stretch: 'horizontal' },
});

var sentinelLabel = ui.Label({
  value: 'Sentinel-2: ' + formatDateRange(sentinelRange),
  style: { margin: '4px 0 0 0', color: '#CBD5F5' },
});

timePanel.add(ui.Label({ value: 'Sentinel-2 imagery', style: { fontWeight: 'bold', margin: '8px 0 4px 0', color: '#F8FAFC' } }));
timePanel.add(sentinelPreset);
timePanel.add(sentinelSlider);
timePanel.add(sentinelLabel);

var viirsPreset = ui.Select({
  items: [
    { label: 'Last 12 months', value: '12' },
    { label: 'Last 24 months', value: '24' },
    { label: 'Custom', value: 'custom' },
  ],
  value: '12',
  style: { stretch: 'horizontal', margin: '12px 0 4px 0' },
});

var viirsSlider = ui.DateSlider({
  start: now.advance(-5, 'year'),
  end: now,
  value: viirsRange,
  period: 30,
  style: { stretch: 'horizontal' },
});

var viirsLabel = ui.Label({
  value: 'Night lights: ' + formatDateRange(viirsRange),
  style: { margin: '4px 0 0 0', color: '#CBD5F5' },
});

function updateSentinelFromRange(range) {
  sentinelState = buildSentinel(range);
  sentinelLayer.setEeObject(sentinelState.vis);
  sentinelLabel.setValue('Sentinel-2: ' + formatDateRange(range));
}

function updateViirsFromRange(range) {
  viirsState = buildViirs(range);
  viirsLayer.setEeObject(viirsState.vis);
  viirsLabel.setValue('Night lights: ' + formatDateRange(range));
}

var debouncedSentinelUpdate = ui.util.debounce(updateSentinelFromRange, 400);
var debouncedViirsUpdate = ui.util.debounce(updateViirsFromRange, 400);

sentinelSlider.onChange(function (range) {
  sentinelPreset.setValue('custom', false);
  debouncedSentinelUpdate(range);
});

viirsSlider.onChange(function (range) {
  viirsPreset.setValue('custom', false);
  debouncedViirsUpdate(range);
});

sentinelPreset.onChange(function (value) {
  if (value === 'custom') return;
  var days = ee.Number.parse(value);
  var range = computeSliderRangeFromDays(days);
  sentinelSlider.setValue(range, false);
  updateSentinelFromRange(range);
});

viirsPreset.onChange(function (value) {
  if (value === 'custom') return;
  var months = ee.Number.parse(value);
  var range = computeSliderRangeFromMonths(months);
  viirsSlider.setValue(range, false);
  updateViirsFromRange(range);
});

controlPanel.add(timePanel);
timePanel.add(ui.Label({
  value: 'Changes are debounced by 400 ms to keep tile requests efficient.',
  style: { color: '#64748B', fontSize: '11px', margin: '8px 0 0 0' },
}));

// --- Measurement tools -----------------------------------------------------
var drawingTools = Map.drawingTools();
drawingTools.setShown(false);

function resetDrawingLayer() {
  var layers = drawingTools.layers();
  while (layers.length() > 0) {
    layers.remove(layers.get(0));
  }
  drawingTools.addLayer(ee.FeatureCollection([]), 'measurement');
}

resetDrawingLayer();

var measureInfo = ui.Label({ value: 'Select a tool to start measuring.', style: { color: '#CBD5F5', margin: '8px 0 0 0' } });

function activateMeasurement(shape) {
  resetDrawingLayer();
  drawingTools.setShape(shape);
  drawingTools.draw();
  measureInfo.setValue('Drawing ' + shape + '… double-click to finish.');
}

drawingTools.onDraw(function () {
  var layer = drawingTools.layers().get(0);
  var feature = ee.FeatureCollection(layer.getEeObject()).first();
  if (!feature) return;
  var geom = ee.Geometry(feature.geometry());
  var message = 'No geometry';
  if (geom.type() === 'LineString') {
    var length = geom.length().divide(1000).format('%.2f');
    message = 'Distance: ' + length.getInfo() + ' km';
  } else {
    var area = geom.area().divide(1e6).format('%.2f');
    message = 'Area: ' + area.getInfo() + ' km²';
  }
  measureInfo.setValue(message + ' (results open a blocking request)');
  drawingTools.stop();
});

drawingTools.onEdit(function () {
  drawingTools.stop();
});

drawingTools.onErase(function () {
  measureInfo.setValue('Measurement cleared.');
});

var measurePanel = ui.Panel({ style: { padding: '12px', margin: '12px 0', backgroundColor: '#0B1220', borderRadius: '12px', border: '1px solid #1E293B' } });
measurePanel.add(ui.Label({ value: 'Measure', style: { fontWeight: 'bold', fontSize: '14px', margin: '0 0 8px 0', color: '#E2E8F0' } }));
measurePanel.add(
  ui.Button({
    label: 'Distance',
    style: { margin: '0 8px 0 0', color: '#0F172A', backgroundColor: '#38BDF8' },
    onClick: function () {
      activateMeasurement('LineString');
    },
  })
);
measurePanel.add(
  ui.Button({
    label: 'Area',
    style: { margin: '8px 0', color: '#0F172A', backgroundColor: '#4ADE80' },
    onClick: function () {
      activateMeasurement('Polygon');
    },
  })
);
measurePanel.add(measureInfo);
controlPanel.add(measurePanel);

// --- Export controls -------------------------------------------------------
function getDownloadableLayer() {
  var options = [
    { layer: sentinelLayer, state: sentinelState },
    { layer: viirsLayer, state: viirsState },
    { layer: hillLayer, state: hillshade },
    { layer: populationLayer, state: population },
  ];
  if (energyLayer && energyState) {
    options.push({ layer: energyLayer, state: energyState.visualize({ palette: ENERGY_PALETTE }) });
  }
  for (var i = 0; i < options.length; i++) {
    if (options[i].layer.getShown()) {
      return options[i];
    }
  }
  return null;
}

var exportInfo = ui.Label({ value: 'Select a raster layer to enable exports.', style: { color: '#CBD5F5', margin: '8px 0 0 0' } });

var exportPanel = ui.Panel({ style: { padding: '12px', margin: '12px 0', backgroundColor: '#0B1220', borderRadius: '12px', border: '1px solid #1E293B' } });
exportPanel.add(ui.Label({ value: 'Export', style: { fontWeight: 'bold', fontSize: '14px', margin: '0 0 8px 0', color: '#E2E8F0' } }));
exportPanel.add(
  ui.Button({
    label: 'Export PNG of visible layer',
    style: { color: '#0F172A', backgroundColor: '#FBBF24' },
    onClick: function () {
      var target = getDownloadableLayer();
      if (!target) {
        exportInfo.setValue('No raster layer active. Toggle Sentinel-2, VIIRS, elevation, population, or energy.');
        return;
      }
      var image = target.state.raw ? target.state.raw : target.state;
      var visParams = {};
      if (target.layer === sentinelLayer) {
        visParams = { bands: ['B4', 'B3', 'B2'], min: 0, max: 3000 };
        image = image.visualize(visParams);
      } else if (target.layer === viirsLayer) {
        image = image.visualize({ min: 0, max: 60, palette: ['#000004', '#2c105c', '#711f81', '#b63679', '#ee605e', '#ffa600'] });
      } else if (target.layer === hillLayer) {
        image = hillshade.visualize({ min: 0, max: 255 });
      } else if (target.layer === populationLayer) {
        image = population.visualize({ min: 0, max: 2000, palette: ['#0f172a', '#1e3a8a', '#2563eb', '#38bdf8', '#facc15', '#fb923c'] });
      } else if (energyLayer && target.layer === energyLayer) {
        image = energyState.visualize({
          min: ENERGY_BREAKS[0],
          max: ENERGY_BREAKS[ENERGY_BREAKS.length - 1],
          palette: ENERGY_PALETTE,
        });
      }
      var url = image.getThumbURL({
        region: SL_BOUNDS,
        dimensions: 2048,
        format: 'png',
      });
      exportInfo.setValue('Opening PNG snapshot…');
      ui.url.open(url);
    },
  })
);
exportPanel.add(
  ui.Button({
    label: 'Export current view as GeoJSON',
    style: { margin: '8px 0 0 0', color: '#0F172A', backgroundColor: '#38BDF8' },
    onClick: function () {
      var url = encodeViewportToGeoJSON(Map.getBounds());
      exportInfo.setValue('Opening GeoJSON footprint…');
      ui.url.open(url);
    },
  })
);
exportPanel.add(exportInfo);
controlPanel.add(exportPanel);

// --- Map actions -----------------------------------------------------------
var actionsPanel = ui.Panel({ style: { padding: '12px', margin: '12px 0', backgroundColor: '#0B1220', borderRadius: '12px', border: '1px solid #1E293B' } });
actionsPanel.add(ui.Label({ value: 'Map controls', style: { fontWeight: 'bold', fontSize: '14px', margin: '0 0 8px 0', color: '#E2E8F0' } }));
actionsPanel.add(
  ui.Button({
    label: 'Reset to Sri Lanka',
    style: { color: '#0F172A', backgroundColor: '#4ADE80', margin: '0 0 8px 0' },
    onClick: function () {
      clampToBounds(Map);
    },
  })
);

var basemapSelect = ui.Select({
  items: [
    { label: 'Satellite', value: 'SATELLITE' },
    { label: 'Terrain', value: 'TERRAIN' },
    { label: 'Road', value: 'ROADMAP' },
  ],
  value: 'SATELLITE',
  style: { stretch: 'horizontal' },
  onChange: function (value) {
    Map.setOptions(value);
  },
});
actionsPanel.add(ui.Label({ value: 'Basemap', style: { margin: '4px 0', color: '#CBD5F5' } }));
actionsPanel.add(basemapSelect);

controlPanel.add(actionsPanel);

clampToBounds(Map);
