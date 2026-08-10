#!/usr/bin/env python3
"""Build the evidence-labelled Yuan administrative relation runtime layer.

The output contains historical relationships backed by Yuan shi, plus modern
Wikidata points used only as geographic anchors. It deliberately contains no
historical boundary geometry or route geometry.
"""

from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path


EXPECTED = {
    "Q4970": "41aaf1aa17b510161d7c08059f3f49e0b7cb91c2f59a3c83c87a2bdfd6e22e33",
    "Q360942": "63ec59551daaa904bab6a2f14423998fa80c3b0e6e07367ea9f97be6d0e38e92",
    "Q1198008": "22bc9b0424899ee19d54ae9ef5497c39d7b2c58955d618040c5dffedf45e2d98",
}

YUAN_SHI_URL = (
    "https://zh.wikisource.org/wiki/"
    "%E5%85%83%E5%8F%B2_%28%E5%9B%9B%E5%BA%AB%E5%85%A8%E6%9B%B8%E6%9C%AC%29/"
    "%E5%8D%B7062"
)


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as source:
        for chunk in iter(lambda: source.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def read_entity(path: Path, expected_qid: str) -> dict:
    actual_hash = sha256(path)
    if actual_hash != EXPECTED[expected_qid]:
        raise ValueError(f"hash mismatch for {expected_qid}: {actual_hash}")
    payload = json.loads(path.read_text(encoding="utf-8"))
    entity = payload["entities"][expected_qid]
    coordinate = entity["claims"]["P625"][0]["mainsnak"]["datavalue"]["value"]
    if coordinate["globe"].rsplit("/", 1)[-1] != "Q2":
        raise ValueError(f"unexpected coordinate globe for {expected_qid}")
    return {
        "qid": expected_qid,
        "label": entity.get("labels", {}).get("zh", {}).get("value", expected_qid),
        "revision": entity["lastrevid"],
        "coordinates": [round(coordinate["longitude"], 5), round(coordinate["latitude"], 5)],
        "sourceSha256": actual_hash,
        "coordinateReferences": len(entity["claims"]["P625"][0].get("references", [])),
    }


def modern_anchor(entity: dict, historical_label: str, note: str) -> dict:
    return {
        "qid": entity["qid"],
        "label": entity["label"],
        "coordinates": entity["coordinates"],
        "wikidataRevision": entity["revision"],
        "coordinateReferences": entity["coordinateReferences"],
        "historicalLabel": historical_label,
        "scope": "modern representative point",
        "notHistoricalCoordinate": True,
        "note": note,
    }


def build_payload(hangzhou: dict, xuancheng: dict, jingde: dict) -> dict:
    source = {
        "id": "WZ-SRC-YUANSHI-062",
        "title": "《元史》卷六十二·地理五",
        "url": YUAN_SHI_URL,
        "claimMode": "primary historical text via public-domain transcription",
        "locators": {
            "jiangzhe": "卷62地理五：江浙等处行中书省；杭州路条记行省治于杭州",
            "ningguo": "卷62地理五：宁国路条",
            "jingde": "卷62地理五：宁国路领县六，列旌德",
        },
    }
    return {
        "schemaVersion": "1.0",
        "datasetId": "WZ-HIST-YUAN-1298-REL-01",
        "chapterYear": 1298,
        "source": source,
        "historicalBoundaryGeometry": None,
        "spatialRelationsAreRoutes": False,
        "nodes": [
            {
                "id": "WZ-HIST-NODE-JIANGZHE",
                "label": "江浙行省",
                "formalLabel": "江浙等处行中书省",
                "parentId": None,
                "claim": "《元史·地理五》列江浙等处行中书省，并记行省治于杭州。",
                "sourceId": source["id"],
                "locatorKey": "jiangzhe",
                "modernAnchor": modern_anchor(
                    hangzhou,
                    "江浙行省治所关系",
                    "锚点只表示现代杭州市代表点，不是元代行省治所的精确坐标或范围。",
                ),
            },
            {
                "id": "WZ-HIST-NODE-NINGGUO",
                "label": "宁国路",
                "formalLabel": "宁国路",
                "parentId": "WZ-HIST-NODE-JIANGZHE",
                "claim": "《元史·地理五》把宁国路列在江浙行省地理条目中，并列宣城为倚郭县。",
                "sourceId": source["id"],
                "locatorKey": "ningguo",
                "modernAnchor": modern_anchor(
                    xuancheng,
                    "宁国路—宣城倚郭关系",
                    "锚点只表示现代宣城市代表点，不是宁国路治所的精确历史坐标或辖界。",
                ),
            },
            {
                "id": "WZ-HIST-NODE-JINGDE",
                "label": "旌德县",
                "formalLabel": "旌德县",
                "parentId": "WZ-HIST-NODE-NINGGUO",
                "claim": "《元史·地理五》把旌德列为宁国路所领六县之一。",
                "sourceId": source["id"],
                "locatorKey": "jingde",
                "modernAnchor": modern_anchor(
                    jingde,
                    "元代旌德县名关系",
                    "锚点只表示现代旌德县代表点，不是1298年县治、王祯活动地点或作坊坐标。",
                ),
            },
        ],
        "relations": [
            {
                "id": "WZ-HIST-REL-01",
                "from": "WZ-HIST-NODE-JIANGZHE",
                "to": "WZ-HIST-NODE-NINGGUO",
                "kind": "administrative containment",
                "nonSpatial": True,
                "notBoundary": True,
                "notRoute": True,
                "notDistance": True,
            },
            {
                "id": "WZ-HIST-REL-02",
                "from": "WZ-HIST-NODE-NINGGUO",
                "to": "WZ-HIST-NODE-JINGDE",
                "kind": "administrative containment",
                "nonSpatial": True,
                "notBoundary": True,
                "notRoute": True,
                "notDistance": True,
            },
        ],
        "warnings": [
            "历史关系线不是道路、行程或边界。",
            "所有地图锚点都是现代实体代表点，不是1298年精确坐标。",
            "本数据不提供元代行政边界几何。",
        ],
    }


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--hangzhou", type=Path, required=True)
    parser.add_argument("--xuancheng", type=Path, required=True)
    parser.add_argument("--jingde", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    arguments = parser.parse_args()

    payload = build_payload(
        read_entity(arguments.hangzhou, "Q4970"),
        read_entity(arguments.xuancheng, "Q360942"),
        read_entity(arguments.jingde, "Q1198008"),
    )
    arguments.output.parent.mkdir(parents=True, exist_ok=True)
    encoded = json.dumps(payload, ensure_ascii=False, separators=(",", ":"))
    wrapper = (
        "/* Generated by tools/build-yuan-admin-relations.py; do not edit by hand. */\n"
        "(function(root){\"use strict\";root.ShanheYuanAdminRelations=Object.freeze("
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
                "nodes": len(payload["nodes"]),
                "relations": len(payload["relations"]),
            },
            ensure_ascii=False,
        )
    )


if __name__ == "__main__":
    main()
