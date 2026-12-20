#!/usr/bin/env python3
"""Build a compressed, full-fidelity browser index from the supplied GTFS archive."""
import csv
import gzip
import json
import os
import sys
import zipfile
from collections import defaultdict

ZIP_PATH = sys.argv[1] if len(sys.argv) > 1 else os.path.expanduser("~/Downloads/bb-bus-f27be7.zip")
OUT_PATH = os.path.join(os.path.dirname(__file__), "..", "public", "data", "transit.json.gz")
PREFIX = "bb-bus-f27be7/"

def table(archive, filename):
    with archive.open(PREFIX + filename) as stream:
        yield from csv.DictReader((line.decode("utf-8-sig") for line in stream))

def main():
    if not os.path.exists(ZIP_PATH):
        raise SystemExit(f"Dataset zip not found at {ZIP_PATH}. Pass its path as an argument.")
    with zipfile.ZipFile(ZIP_PATH) as archive:
        files = {os.path.basename(name) for name in archive.namelist() if name.startswith(PREFIX) and name.endswith(".csv")}
        tables = {name[:-4]: list(table(archive, name)) for name in sorted(files) if name not in {"stops.csv", "routes.csv", "trips.csv", "stop_times.csv"}}
        stops = {r["stop_id"]: {"id": r["stop_id"], "name": r["stop_name"], "system": r.get("system") or "Transit", "lat": r.get("stop_lat") or None, "lon": r.get("stop_lon") or None, "zone": r.get("zone_id") or None, "parent": r.get("parent_station") or None, "platform": r.get("platform_code") or None} for r in table(archive, "stops.csv") if r.get("stop_id") and r.get("stop_name")}
        routes = {r["route_id"]: {"id": r["route_id"], "short": r.get("route_short_name") or "", "name": r.get("route_long_name") or "", "system": r.get("system") or "Transit", "type": r.get("route_type") or "", "agency": r.get("agency_id") or "", "desc": r.get("route_desc") or ""} for r in table(archive, "routes.csv") if r.get("route_id")}
        trips = {r["trip_id"]: (r["route_id"], r.get("direction_id") or "0", r.get("service_id") or "", r.get("trip_headsign") or "", r.get("shape_id") or "") for r in table(archive, "trips.csv") if r.get("trip_id") and r.get("route_id") in routes}
        trip_stops = defaultdict(list)
        for r in table(archive, "stop_times.csv"):
            if r.get("trip_id") in trips and r.get("stop_id") in stops:
                trip_stops[r["trip_id"]].append((int(r.get("stop_sequence") or 0), r["stop_id"], r.get("arrival_time") or "", r.get("departure_time") or ""))
        patterns = {}
        for trip_id, items in trip_stops.items():
            route_id, direction, service_id, headsign, shape_id = trips[trip_id]
            items.sort(key=lambda x: x[0])
            if len(items) < 2: continue
            ids = [x[1] for x in items]
            signature = (route_id, direction, tuple(ids))
            pattern = patterns.get(signature)
            if pattern is None:
                pattern = {"routeId": route_id, "direction": direction, "headsign": headsign, "shapeId": shape_id, "stops": [{"id": x[1], "arrival": x[2], "departure": x[3]} for x in items], "trips": []}
                patterns[signature] = pattern
            # Keep every trip and every stop time, not a representative sample.
            pattern["trips"].append({"id": trip_id, "serviceId": service_id, "times": [[x[2], x[3]] for x in items]})
    payload = {"stops": list(stops.values()), "routes": list(routes.values()), "patterns": list(patterns.values()), "tables": tables, "source": "Complete supplied Chennai GTFS and CMRL public ridership tables. Timetables may be indicative; not live."}
    os.makedirs(os.path.dirname(OUT_PATH), exist_ok=True)
    with gzip.open(OUT_PATH, "wt", encoding="utf-8", compresslevel=9) as out:
        json.dump(payload, out, ensure_ascii=False, separators=(",", ":"))
    trip_count = sum(len(p["trips"]) for p in patterns.values())
    print(f"Wrote {len(stops):,} stops, {len(routes):,} routes, {len(patterns):,} patterns, {trip_count:,} complete trip schedules and {len(tables):,} supporting tables to {OUT_PATH}")

if __name__ == "__main__": main()
