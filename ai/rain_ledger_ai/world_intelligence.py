"""Grounded, read-only world context for the Rain Ledger Studio."""

from __future__ import annotations

from typing import Any

WORLD_LOCATIONS: dict[str, dict[str, str]] = {
    "great-zimbabwe": {
        "name": "Great Zimbabwe",
        "environment": "great-zimbabwe",
        "geography_status": "research_anchor",
        "visual_accuracy": "requires conservation and site-specific reference review",
    },
    "victoria-falls": {
        "name": "Victoria Falls / Mosi-oa-Tunya",
        "environment": "victoria-falls",
        "geography_status": "research_anchor",
        "visual_accuracy": "seasonal water and spray; viewpoint-specific references required",
    },
    "harare-cbd": {
        "name": "Harare CBD",
        "environment": "harare-cbd",
        "geography_status": "needs_local_photo_verification",
        "visual_accuracy": "named streets, buildings and signage are not yet verified",
    },
    "masvingo-cbd": {
        "name": "Masvingo CBD",
        "environment": "masvingo-cbd",
        "geography_status": "needs_local_photo_verification",
        "visual_accuracy": "regional city references and exact viewpoints are still required",
    },
    "mutare-cbd": {
        "name": "Mutare CBD",
        "environment": "mutare-cbd",
        "geography_status": "needs_local_photo_verification",
        "visual_accuracy": "Eastern Highlands sightlines require viewpoint verification",
    },
    "gweru": {
        "name": "Gweru",
        "environment": "gweru",
        "geography_status": "needs_local_photo_verification",
        "visual_accuracy": "street-level references are still required",
    },
    "bulawayo": {
        "name": "Bulawayo",
        "environment": "bulawayo",
        "geography_status": "needs_local_photo_verification",
        "visual_accuracy": "avenue widths, facades and public transport require verification",
    },
    "chivhu": {
        "name": "Chivhu",
        "environment": "chivhu",
        "geography_status": "fictional_or_unspecified",
        "visual_accuracy": "story location; exact route and viewpoint are not established",
    },
    "kariba": {
        "name": "Lake Kariba basin",
        "environment": "kariba",
        "geography_status": "fictional_or_unspecified",
        "visual_accuracy": "exact shore access and scene viewpoint are not established",
    },
    "gokwe": {
        "name": "Gokwe region",
        "environment": "gokwe",
        "geography_status": "fictional_or_unspecified",
        "visual_accuracy": "settlement remains unnamed in approved story material",
    },
    "floodplain": {
        "name": "The Floodplain",
        "environment": "floodplain",
        "geography_status": "fictional",
        "visual_accuracy": "fictional story-world location; not georeferenced",
    },
}


def build_world_context(location_id: str, snapshot: dict[str, Any]) -> dict[str, Any]:
    """Return source-grounded events and accuracy constraints for one location."""
    if location_id not in WORLD_LOCATIONS:
        raise ValueError("unknown world location")
    location = WORLD_LOCATIONS[location_id]
    events = snapshot.get("events", [])
    if not isinstance(events, list):
        events = []
    relevant = [
        event
        for event in events
        if isinstance(event, dict) and event.get("location_id") == location_id
    ]
    relevant.sort(
        key=lambda event: (
            str(event.get("occurred_at") or ""),
            str(event.get("event_id") or ""),
        )
    )
    approved = [event for event in relevant if event.get("canon_status") == "canon"]
    proposed = [
        event
        for event in relevant
        if event.get("canon_status") in {"proposed", "non_canon"}
    ]
    return {
        "location": dict(location),
        "events": relevant,
        "approved_event_count": len(approved),
        "proposed_event_count": len(proposed),
        "canon_is_read_only": True,
        "visual_accuracy_warning": location["visual_accuracy"],
    }
