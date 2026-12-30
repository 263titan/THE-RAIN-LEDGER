# Harare CBD geodata ingestion

## Source and scope

The Studio geodata import uses OpenStreetMap (OSM) ways for road centre-lines and closed building footprints. The initial selection window is WGS84: south -17.84, west 31.03, north -17.81, east 31.07. This is a focused CBD import window, not a complete Harare municipal dataset.

OSM data is © OpenStreetMap contributors and is made available under the Open Database License (ODbL) 1.0. Keep the generated manifest beside every extract and retain attribution when redistributing derived data. Review ODbL obligations before combining or publishing a substantial derivative database.

## Run the importer

From the repository root, with Python 3.15:

```bash
PYTHONPATH=ai python -m rain_ledger_ai.osm_import
```

To use a previously downloaded Overpass JSON response instead of making a network request:

```bash
PYTHONPATH=ai python -m rain_ledger_ai.osm_import --input /path/to/overpass-response.json
```

The importer writes `apps/studio/public/data/harare-cbd-osm.geojson` and its adjacent
`harare-cbd-osm.manifest.json`. It preserves OSM way IDs, tags, versions and timestamps.
Coordinates remain longitude/latitude in WGS84; the Rust spatial layer is responsible for
local-metre conversion.

## Validation rules

- Roads must have at least two valid WGS84 points and become GeoJSON LineStrings.
- Building ways must have at least four valid WGS84 points and a closed ring; they become GeoJSON Polygons.
- The selection bounding box selects ways, but complete OSM ways are retained even when some vertices extend beyond the box. This avoids cutting roads or building rings at tile edges.
- Invalid coordinates, incomplete ways and features with no vertices in the selection window are rejected, not guessed or repaired.
- The manifest records source, licence, attribution, retrieval time, selection bounds and accepted/rejected feature counts.
- OSM geometry describes mapped features, not surveyed truth. Verify critical roads, building outlines, heights and named landmarks against independent municipal or survey sources before treating them as production-accurate.

## Building asset replacement

Footprints provide plot/building placement only. They do not provide facades, floor counts, interiors, materials or photogrammetry. The existing GLB asset streamer remains gated on explicit production approval and licence evidence.

Do not substitute a generated box for a missing building model and label it as an accurate building. The next asset pass must match each selected GLB to a footprint/building identifier and include source, author, licence, evidence URL, location verification, LODs and PBR texture metadata.
