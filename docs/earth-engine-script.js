// Nighttime lights trend focused on Sri Lanka
// Dataset: NOAA/DMSP-OLS/NIGHTTIME_LIGHTS

// Add year band (years since 1991)
function addYear(img) {
  var year = ee.Date(img.get('system:time_start')).get('year').subtract(1991);
  return ee.Image(year).byte().rename('year').addBands(img.select('stable_lights'));
}

// Sri Lanka boundary
var sriLanka = ee
  .FeatureCollection('FAO/GAUL_SIMPLIFIED_500m/2015/level0')
  .filter(ee.Filter.eq('ADM0_NAME', 'Sri Lanka'));

// Collection with year band, clipped to Sri Lanka
var col = ee
  .ImageCollection('NOAA/DMSP-OLS/NIGHTTIME_LIGHTS')
  .map(addYear)
  .map(function (img) {
    return img.clip(sriLanka);
  });

// Linear regression over time
// scale = slope (change per year), offset = intercept
var trend = col.select(['year', 'stable_lights']).reduce(ee.Reducer.linearFit());

// Viz: positive slope red, negative blue, intercept green
var viz = {
  min: [ -0.18, 0, -0.18 ],
  max: [ 0.18, 20, 0.18 ],
  bands: ['scale', 'offset', 'scale'],
};

Map.setOptions('SATELLITE');
Map.centerObject(sriLanka, 7);
Map.addLayer(trend, viz, 'Nighttime Lights Trend');
Map.addLayer(sriLanka, { color: 'white' }, 'Sri Lanka Boundary');

// Optional: annotate summary statistics in the console
var stats = trend.select('scale').reduceRegion({
  reducer: ee.Reducer.percentile([10, 50, 90]),
  geometry: sriLanka,
  scale: 1000,
  maxPixels: 1e9,
});
print('Slope percentiles', stats);
