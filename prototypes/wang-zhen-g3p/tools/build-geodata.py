#!/usr/bin/env python3
"""Build the small offline WGS84 map payload used by the chapter prototype.

The source GeoJSON files stay in F:\\codex_resources\\shanhe-zhi.  The
repository receives only a filtered and simplified runtime subset.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import math
from pathlib import Path
from typing import Any, Iterable


EXPECTED_HASHES = {
    "admin0": "a13bf5f310fde87bc0a5f994f8ce9bd706cc198d8ee37d221e61c2546b945372",
    "admin1": "22d0e3ad85eb3e27f17cabf8ba2d50e554fbc27a87796ff891d958185da62fb5",
    "rivers": "bb854a900ecbd3b408df46d5e16e3e0f974ba55993f9d8b5c26e855273c0905a",
    "wikidata": "22bc9b0424899ee19d54ae9ef5497c39d7b2c58955d618040c5dffedf45e2d98",
}

CHINA_BOUNDS = (72.0, 16.0, 136.0, 55.0)
RIVER_MAX_SCALE_RANK = 7


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as source:
        for chunk in iter(lambda: source.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def load_verified(path: Path, expected_hash: str) -> dict[str, Any]:
    actual = sha256(path)
    if actual != expected_hash:
        raise ValueError(f"source hash mismatch for {path}: {actual}")
    with path.open(encoding="utf-8") as source:
        return json.load(source)


def point_segment_distance_sq(point: list[float], start: list[float], end: list[float]) -> float:
    x, y = point
    x1, y1 = start
    x2, y2 = end
    dx = x2 - x1
    dy = y2 - y1
    denominator = dx * dx + dy * dy
    if denominator == 0:
        return (x - x1) ** 2 + (y - y1) ** 2
    ratio = max(0.0, min(1.0, ((x - x1) * dx + (y - y1) * dy) / denominator))
    projected_x = x1 + ratio * dx
    projected_y = y1 + ratio * dy
    return (x - projected_x) ** 2 + (y - projected_y) ** 2


def douglas_peucker(points: list[list[float]], tolerance: float) -> list[list[float]]:
    if len(points) <= 2:
        return points
    largest_distance = -1.0
    largest_index = 0
    for index, point in enumerate(points[1:-1], start=1):
        distance = point_segment_distance_sq(point, points[0], points[-1])
        if distance > largest_distance:
            largest_distance = distance
            largest_index = index
    if largest_distance > tolerance * tolerance:
        left = douglas_peucker(points[: largest_index + 1], tolerance)
        right = douglas_peucker(points[largest_index:], tolerance)
        return left[:-1] + right
    return [points[0], points[-1]]


def simplify_line(line: list[list[float]], tolerance: float, *, ring: bool = False) -> list[list[float]]:
    source = line[:-1] if ring and line and line[0] == line[-1] else line
    if len(source) < (4 if ring else 3):
        return [[round(x, 5), round(y, 5)] for x, y in line]
    work = source + [source[0]] if ring else source
    simplified = douglas_peucker(work, tolerance)
    if ring and simplified[0] != simplified[-1]:
        simplified.append(simplified[0])
    if ring and len(simplified) < 4:
        simplified = work
    return [[round(x, 5), round(y, 5)] for x, y in simplified]


def simplify_geometry(geometry: dict[str, Any], tolerance: float) -> dict[str, Any]:
    geometry_type = geometry["type"]
    coordinates = geometry["coordinates"]
    if geometry_type == "Polygon":
        output = [simplify_line(ring, tolerance, ring=True) for ring in coordinates]
    elif geometry_type == "MultiPolygon":
        output = [
            [simplify_line(ring, tolerance, ring=True) for ring in polygon]
            for polygon in coordinates
        ]
    elif geometry_type == "LineString":
        output = simplify_line(coordinates, tolerance)
    elif geometry_type == "MultiLineString":
        output = [simplify_line(line, tolerance) for line in coordinates]
    else:
        raise ValueError(f"unsupported geometry: {geometry_type}")
    return {"type": geometry_type, "coordinates": output}


def iter_points(value: Any) -> Iterable[list[float]]:
    if (
        isinstance(value, list)
        and len(value) >= 2
        and isinstance(value[0], (int, float))
        and isinstance(value[1], (int, float))
    ):
        yield value
        return
    if isinstance(value, list):
        for child in value:
            yield from iter_points(child)


def intersects_bbox(geometry: dict[str, Any], bbox: tuple[float, float, float, float]) -> bool:
    minimum_lon, minimum_lat, maximum_lon, maximum_lat = bbox
    return any(
        minimum_lon <= lon <= maximum_lon and minimum_lat <= lat <= maximum_lat
        for lon, lat, *_ in iter_points(geometry["coordinates"])
    )


def validate_geometry(geometry: dict[str, Any]) -> None:
    for lon, lat, *_ in iter_points(geometry["coordinates"]):
        if not (-180 <= lon <= 180 and -90 <= lat <= 90):
            raise ValueError(f"invalid coordinate: {lon}, {lat}")
    if geometry["type"] == "Polygon":
        rings = geometry["coordinates"]
    elif geometry["type"] == "MultiPolygon":
        rings = [ring for polygon in geometry["coordinates"] for ring in polygon]
    else:
        rings = []
    if any(len(ring) < 4 or ring[0] != ring[-1] for ring in rings):
        raise ValueError("polygon ring is not closed")


def build_payload(admin0: dict[str, Any], admin1: dict[str, Any], rivers: dict[str, Any], wikidata: dict[str, Any]) -> dict[str, Any]:
    china = next(
        feature for feature in admin0["features"] if feature["properties"].get("ADM0_A3") == "CHN"
    )
    province_features = [
        feature
        for feature in admin1["features"]
        if feature["properties"].get("adm0_a3") == "CHN"
    ]
    river_features = [
        feature
        for feature in rivers["features"]
        if feature["properties"].get("scalerank", 99) <= RIVER_MAX_SCALE_RANK
        and intersects_bbox(feature["geometry"], CHINA_BOUNDS)
    ]

    coordinate = wikidata["entities"]["Q1198008"]["claims"]["P625"][0]["mainsnak"]["datavalue"]["value"]
    jingde_lon = round(float(coordinate["longitude"]), 7)
    jingde_lat = round(float(coordinate["latitude"]), 7)

    payload: dict[str, Any] = {
        "schemaVersion": "1.0",
        "datasetId": "WZ-GEO-CHINA-WGS84-01",
        "dataCrs": "EPSG:4326",
        "displayProjection": "WebMercator",
        "bounds": list(CHINA_BOUNDS),
        "sources": {
            "naturalEarth": {
                "version": "5.1.1",
                "riverThemeVersion": "5.0.0",
                "license": "Public Domain",
                "sourceUrl": "https://www.naturalearthdata.com/",
                "sourceHashes": {
                    "admin0ChinaPov": EXPECTED_HASHES["admin0"],
                    "admin1": EXPECTED_HASHES["admin1"],
                    "rivers": EXPECTED_HASHES["rivers"],
                },
            },
            "jingdePoint": {
                "entity": "Q1198008",
                "revision": 2439098613,
                "license": "CC0 1.0",
                "sourceUrl": "https://www.wikidata.org/wiki/Q1198008",
                "sourceHash": EXPECTED_HASHES["wikidata"],
                "referenceCount": 0,
            },
        },
        "historicalBoundary": {
            "year": 1298,
            "geometryAvailable": False,
            "reason": "No verified commercially redistributable Yuan boundary GIS is approved.",
        },
        "chinaLand": simplify_geometry(china["geometry"], 0.035),
        "modernProvinces": [
            {
                "id": feature["properties"].get("adm1_code"),
                "name": feature["properties"].get("name_zh") or feature["properties"].get("name"),
                "label": [
                    round(float(feature["properties"].get("longitude")), 5),
                    round(float(feature["properties"].get("latitude")), 5),
                ],
                "geometry": simplify_geometry(feature["geometry"], 0.025),
            }
            for feature in province_features
        ],
        "rivers": [
            {
                "name": feature["properties"].get("name_zh") or feature["properties"].get("name") or "",
                "rank": feature["properties"].get("scalerank"),
                "geometry": simplify_geometry(feature["geometry"], 0.025),
            }
            for feature in river_features
        ],
        "places": [
            {
                "id": "WZ-GEO-PLACE-JINGDE-MODERN-01",
                "name": "现代旌德县代表点",
                "coordinates": [jingde_lon, jingde_lat],
                "sourceId": "Wikidata Q1198008/P625",
                "historicalClaim": False,
                "historicalSite": False,
            }
        ],
    }

    validate_geometry(payload["chinaLand"])
    for province in payload["modernProvinces"]:
        validate_geometry(province["geometry"])
    for river in payload["rivers"]:
        validate_geometry(river["geometry"])
    if len(payload["modernProvinces"]) != 32:
        raise ValueError(f"unexpected China province count: {len(payload['modernProvinces'])}")
    return payload


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--source-root", type=Path, required=True)
    parser.add_argument("--wikidata", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    arguments = parser.parse_args()

    admin0 = load_verified(arguments.source_root / "ne_10m_admin_0_countries_chn.geojson", EXPECTED_HASHES["admin0"])
    admin1 = load_verified(arguments.source_root / "ne_10m_admin_1_states_provinces.geojson", EXPECTED_HASHES["admin1"])
    rivers = load_verified(arguments.source_root / "ne_10m_rivers_lake_centerlines.geojson", EXPECTED_HASHES["rivers"])
    wikidata = load_verified(arguments.wikidata, EXPECTED_HASHES["wikidata"])
    payload = build_payload(admin0, admin1, rivers, wikidata)

    arguments.output.parent.mkdir(parents=True, exist_ok=True)
    encoded = json.dumps(payload, ensure_ascii=False, separators=(",", ":"))
    wrapper = (
        "/* Generated by tools/build-geodata.py; do not edit by hand. */\n"
        "(function(root){\"use strict\";root.ShanheGeoData=Object.freeze("
        + encoded
        + ");})(typeof globalThis!==\"undefined\"?globalThis:this);\n"
    )
    arguments.output.write_text(wrapper, encoding="utf-8", newline="\n")
    print(
        json.dumps(
            {
                "output": str(arguments.output),
                "bytes": arguments.output.stat().st_size,
                "sha256": sha256(arguments.output),
                "provinces": len(payload["modernProvinces"]),
                "rivers": len(payload["rivers"]),
                "jingde": payload["places"][0]["coordinates"],
            },
            ensure_ascii=False,
        )
    )


if __name__ == "__main__":
    main()
