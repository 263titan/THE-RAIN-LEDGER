"""Download and validate an OpenStreetMap extract for the Harare CBD.

The importer deliberately keeps source geometry in WGS84. Projection into the
local metre grid is performed by the Rust world-math runtime at scene load.
"""
from __future__ import annotations

import argparse
import json
import sys
import time
from datetime import UTC, datetime
from pathlib import Path
from typing import Any
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import Request, urlopen

OVERPASS_URL = "https://overpass-api.de/api/interpreter"
DEFAULT_BBOX = (-17.84, 31.03, -17.81, 31.07)
USER_AGENT = "THE-RAIN-LEDGER-WorldStudio/1.0 (geospatial research import)"
LICENSE = "Open Database License (ODbL) 1.0"
ATTRIBUTION = "© OpenStreetMap contributors"


def build_query(bbox: tuple[float, float, float, float]) -> str:
    south, west, north, east = bbox
    bounds = f"{south},{west},{north},{east}"
    return (
        "[out:json][timeout:60];"
        f"(way[\"highway\"]({bounds});way[\"building\"]({bounds}););"
        "out geom;"
    )


def _valid_lon_lat(point: dict[str, Any], bbox: tuple[float, float, float, float]) -> bool:
    south, west, north, east = bbox
    lat = point.get("lat")
    lon = point.get("lon")
    return (
        isinstance(lat, (int, float))
        and isinstance(lon, (int, float))
        and south <= lat <= north
        and west <= lon <= east
        and -90 <= lat <= 90
        and -180 <= lon <= 180
    )


def element_to_feature(
    element: dict[str, Any], bbox: tuple[float, float, float, float]
) -> dict[str, Any] | None:
    tags = element.get("tags", {})
    is_road = "highway" in tags
    is_building = "building" in tags
    if not (is_road or is_building):
        return None

    geometry = element.get("geometry", [])
    if len(geometry) < (2 if is_road else 4):
        return None
    if not all(_valid_lon_lat(point, bbox) for point in geometry):
        return None

    coordinates = [[point["lon"], point["lat"]] for point in geometry]
    if is_road:
        geometry_object = {"type": "LineString", "coordinates": coordinates}
        feature_kind = "road_centreline"
    else:
        if coordinates[0] != coordinates[-1]:
            return None
        geometry_object = {"type": "Polygon", "coordinates": [coordinates]}
        feature_kind = "building_footprint"

    return {
        "type": "Feature",
        "id": f"osm-way-{element['id']}",
        "geometry": geometry_object,
        "properties": {
            "source": "OpenStreetMap",
            "source_element_type": "way",
            "source_id": element["id"],
            "feature_kind": feature_kind,
            "tags": tags,
            "osm_version": element.get("version"),
            "osm_timestamp": element.get("timestamp"),
            "license": LICENSE,
        },
    }


def convert_osm(
    payload: dict[str, Any], bbox: tuple[float, float, float, float]
) -> tuple[dict[str, Any], dict[str, int]]:
    features = []
    counts = {"road_centrelines": 0, "building_footprints": 0, "rejected": 0}
    for element in payload.get("elements", []):
        feature = element_to_feature(element, bbox)
        if feature is None:
            counts["rejected"] += 1
            continue
        features.append(feature)
        key = (
            "road_centrelines"
            if feature["properties"]["feature_kind"] == "road_centreline"
            else "building_footprints"
        )
        counts[key] += 1

    if not features:
        raise ValueError("The extract contained no valid road or building geometry.")
    collection = {
        "type": "FeatureCollection",
        "name": "Harare CBD OpenStreetMap extract",
        "crs": {"type": "name", "properties": {"name": "urn:ogc:def:crs:OGC:1.3:CRS84"}},
        "bbox": [bbox[1], bbox[0], bbox[3], bbox[2]],
        "features": features,
    }
    return collection, counts


def fetch_extract(query: str, retries: int = 3) -> dict[str, Any]:
    body = urlencode({"data": query}).encode()
    request = Request(
        OVERPASS_URL,
        data=body,
        headers={
            "Content-Type": "application/x-www-form-urlencoded",
            "User-Agent": USER_AGENT,
        },
        method="POST",
    )
    for attempt in range(retries):
        try:
            with urlopen(request, timeout=90) as response:
                result = json.loads(response.read())
            if "elements" not in result:
                raise ValueError("Overpass response is missing its elements array.")
            return result
        except (HTTPError, URLError, TimeoutError, json.JSONDecodeError) as error:
            if attempt + 1 == retries:
                raise RuntimeError(f"OpenStreetMap extract download failed: {error}") from error
            time.sleep(2**attempt)
    raise RuntimeError("OpenStreetMap extract download failed after retries.")


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--output",
        type=Path,
        default=Path("apps/studio/public/data/harare-cbd-osm.geojson"),
    )
    parser.add_argument("--south", type=float, default=DEFAULT_BBOX[0])
    parser.add_argument("--west", type=float, default=DEFAULT_BBOX[1])
    parser.add_argument("--north", type=float, default=DEFAULT_BBOX[2])
    parser.add_argument("--east", type=float, default=DEFAULT_BBOX[3])
    parser.add_argument("--input", type=Path, help="Validate/convert a saved Overpass JSON response.")
    return parser.parse_args()


def main() -> int:
    args = parse_args()
    bbox = (args.south, args.west, args.north, args.east)
    if not (-90 <= bbox[0] < bbox[2] <= 90 and -180 <= bbox[1] < bbox[3] <= 180):
        print("Invalid WGS84 bounding box.", file=sys.stderr)
        return 2

    try:
        raw = json.loads(args.input.read_text(encoding="utf-8")) if args.input else fetch_extract(
            build_query(bbox)
        )
        collection, counts = convert_osm(raw, bbox)
        args.output.parent.mkdir(parents=True, exist_ok=True)
        args.output.write_text(
            json.dumps(collection, ensure_ascii=False, separators=(",", ":")) + "\n",
            encoding="utf-8",
        )
        manifest = {
            "dataset": args.output.name,
            "source": "OpenStreetMap contributors",
            "source_url": "https://www.openstreetmap.org/",
            "license": LICENSE,
            "attribution": ATTRIBUTION,
            "retrieved_at": datetime.now(UTC).isoformat(),
            "coordinate_reference_system": "EPSG:4326",
            "bbox_south_west_north_east": list(bbox),
            "counts": counts,
            "geometry_policy": (
                "Road ways are LineStrings; closed building ways are Polygon footprints. "
                "Incomplete or out-of-bounds ways are rejected, never approximated."
            ),
        }
        args.output.with_suffix(".manifest.json").write_text(
            json.dumps(manifest, indent=2) + "\n", encoding="utf-8"
        )
        print(json.dumps({"output": str(args.output), **counts}, indent=2))
    except (OSError, ValueError, RuntimeError, json.JSONDecodeError) as error:
        print(str(error), file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
