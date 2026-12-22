# Shivamogga Taluk Boundaries (`taluks.geojson`)

**Note:** The current `taluks.geojson` file contains **simplified placeholder polygons** positioned in the general geographic area of each of Shivamogga's 7 taluks (`shivamogga`, `bhadravathi`, `thirthahalli`, `hosanagara`, `sagara`, `sorab`, `shikaripura`).

## How to Replace with Real Taluk Boundaries

1. Obtain a GeoJSON file of Karnataka taluk/sub-district boundaries (for example, from DataMeet India Maps or Karnataka State GIS / OpenStreetMap).
2. Filter the features to the 7 taluks of Shivamogga district.
3. Ensure each feature's `properties` object includes a `"key"` property matching the `geojson_key` column in the `taluks` database table:
   - `"shivamogga"`
   - `"bhadravathi"`
   - `"thirthahalli"`
   - `"hosanagara"`
   - `"sagara"`
   - `"sorab"`
   - `"shikaripura"`
4. Save the resulting `FeatureCollection` as `client/data/taluks.geojson`. No code changes are required.
