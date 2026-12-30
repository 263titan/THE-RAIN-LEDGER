"""Tests for the OpenStreetMap geometry conversion boundary."""

from rain_ledger_ai.osm_import import convert_osm, element_to_feature

BBOX = (-17.84, 31.03, -17.81, 31.07)


def test_road_way_becomes_wgs84_linestring() -> None:
    way = {
        "id": 101,
        "tags": {"highway": "primary", "name": "Samora Machel Avenue"},
        "geometry": [
            {"lat": -17.83, "lon": 31.04},
            {"lat": -17.82, "lon": 31.05},
        ],
    }
    feature = element_to_feature(way, BBOX)
    assert feature is not None
    assert feature["geometry"]["type"] == "LineString"
    assert feature["geometry"]["coordinates"] == [[31.04, -17.83], [31.05, -17.82]]
    assert feature["properties"]["feature_kind"] == "road_centreline"


def test_complete_way_preserves_vertices_beyond_selection_bbox() -> None:
    way = {
        "id": 102,
        "tags": {"highway": "primary"},
        "geometry": [
            {"lat": -17.85, "lon": 31.02},
            {"lat": -17.83, "lon": 31.04},
            {"lat": -17.80, "lon": 31.08},
        ],
    }
    feature = element_to_feature(way, BBOX)
    assert feature is not None
    assert feature["geometry"]["coordinates"][0] == [31.02, -17.85]
    assert feature["geometry"]["coordinates"][-1] == [31.08, -17.80]


def test_closed_building_way_becomes_polygon() -> None:
    ring = [
        {"lat": -17.83, "lon": 31.04},
        {"lat": -17.83, "lon": 31.041},
        {"lat": -17.831, "lon": 31.041},
        {"lat": -17.83, "lon": 31.04},
    ]
    feature = element_to_feature(
        {"id": 202, "tags": {"building": "yes"}, "geometry": ring},
        BBOX,
    )
    assert feature is not None
    assert feature["geometry"]["type"] == "Polygon"
    assert feature["properties"]["feature_kind"] == "building_footprint"


def test_open_building_ring_is_rejected() -> None:
    ring = [
        {"lat": -17.83, "lon": 31.04},
        {"lat": -17.83, "lon": 31.041},
        {"lat": -17.831, "lon": 31.041},
        {"lat": -17.831, "lon": 31.04},
    ]
    feature = element_to_feature(
        {"id": 303, "tags": {"building": "yes"}, "geometry": ring},
        BBOX,
    )
    assert feature is None


def test_geometry_outside_selection_bbox_is_rejected() -> None:
    way = {
        "id": 404,
        "tags": {"highway": "residential"},
        "geometry": [{"lat": -17.90, "lon": 31.04}, {"lat": -17.89, "lon": 31.05}],
    }
    assert element_to_feature(way, BBOX) is None


def test_collection_counts_roads_buildings_and_rejections() -> None:
    road = {
        "id": 1,
        "tags": {"highway": "secondary"},
        "geometry": [{"lat": -17.83, "lon": 31.04}, {"lat": -17.82, "lon": 31.05}],
    }
    building = {
        "id": 2,
        "tags": {"building": "commercial"},
        "geometry": [
            {"lat": -17.83, "lon": 31.04},
            {"lat": -17.83, "lon": 31.041},
            {"lat": -17.831, "lon": 31.041},
            {"lat": -17.83, "lon": 31.04},
        ],
    }
    collection, counts = convert_osm({"elements": [road, building]}, BBOX)
    assert collection["type"] == "FeatureCollection"
    assert counts == {"road_centrelines": 1, "building_footprints": 1, "rejected": 0}
