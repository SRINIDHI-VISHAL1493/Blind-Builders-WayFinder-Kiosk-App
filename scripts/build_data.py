#!/usr/bin/env python3
"""Build a small browser-friendly route index from the provided GTFS zip."""
import csv
import json
import os
import sys
import zipfile
from collections import defaultdict

ZIP_PATH = sys.argv[1] if len(sys.argv) > 1 else os.path.expanduser("~/Downloads/bb-bus-f27be7.zip")
OUT_PATH = os.path.join(os.path.dirname(__file__), "..", "public", "data", "transit.json")

def rows(archive, filename):
    with archive.open(f"bb-bus-f27be7/{filename}") as stream:
        yield from csv.DictReader(line.decode("utf-8-sig") for line in stream)

def main():
    if not os.path.exists(ZIP_PATH):
        raise SystemExit(f"Dataset zip not found at {ZIP_PATH}. Pass its path as an argument.")

    with zipfile.ZipFile(ZIP_PATH) as archive:
        stops = {}
        for row in rows(archive, "stops.csv"):
            if row.get("stop_id") and row.get("stop_name"):
                stops[row["stop_id"]] = {
                    "id": row["stop_id"], "name": row["stop_name"],
                    "system": row.get("system") or "Transit",
                    "lat": row.get("stop_lat") or None, "lon": row.get("stop_lon") or None,
                }

        routes = {}
        for row in rows(archive, "routes.csv"):
            if row.get("route_id"):
                routes[row["route_id"]] = {
                    "id": row["route_id"], "short": row.get("route_short_name") or "",
                    "name": row.get("route_long_name") or "",
                    "system": row.get("system") or "Transit", "type": row.get("route_type") or "",
                }

        trips = {}
        for row in rows(archive, "trips.csv"):
            if row.get("trip_id") and row.get("route_id") in routes:
                trips[row["trip_id"]] = (row["route_id"], row.get("direction_id") or "0")

        # Keep one representative timetable per distinct route/direction/stop pattern.
        patterns = {}
        trip_stops = defaultdict(list)
        for row in rows(archive, "stop_times.csv"):
            trip_id = row.get("trip_id")
            if trip_id in trips and row.get("stop_id") in stops:
                trip_stops[trip_id].append((int(row.get("stop_sequence") or 0), row["stop_id"], row.get("arrival_time") or "", row.get("departure_time") or ""))

        for trip_id, sequence in trip_stops.items():
            route_id, direction = trips[trip_id]
            sequence.sort(key=lambda item: item[0])
            if len(sequence) < 2:
                continue
            signature = (route_id, direction, tuple(item[1] for item in sequence))
            if signature not in patterns:
                patterns[signature] = {"routeId": route_id, "stops": [
                    {"id": stop_id, "arrival": arrival, "departure": departure}
                    for _, stop_id, arrival, departure in sequence
                ]}

    payload = {"stops": list(stops.values()), "routes": list(routes.values()), "patterns": list(patterns.values()), "source": "ChennaiGTFS v0.2.0 and CMRL public ridership data. Metro timetable dates from 2021 are indicative."}
    os.makedirs(os.path.dirname(OUT_PATH), exist_ok=True)
    with open(OUT_PATH, "w", encoding="utf-8") as output:
        json.dump(payload, output, ensure_ascii=False, separators=(",", ":"))
    print(f"Wrote {len(stops):,} stops, {len(routes):,} routes and {len(patterns):,} patterns to {OUT_PATH}")

if __name__ == "__main__":
    main()
