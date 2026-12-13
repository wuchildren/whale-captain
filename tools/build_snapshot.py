"""Save the current 7-day forecast as data/snapshot.js, used when the live API cannot be reached (offline demo)."""
import json, urllib.request, pathlib, datetime
from forecast_urls import marine_url, weather_url
OUT = pathlib.Path(__file__).resolve().parent.parent / "data" / "snapshot.js"
get = lambda u: json.load(urllib.request.urlopen(u, timeout=60))
snap = {"fetched": datetime.datetime.now().strftime("%Y-%m-%d %H:%M"), "marine": get(marine_url()), "weather": get(weather_url())}
OUT.write_text("// Saved forecast for offline use. Regenerate with tools/build_snapshot.py\nwindow.SNAPSHOT = " + json.dumps(snap, separators=(",", ":")) + ";\n", encoding="utf-8")
print("saved", snap["fetched"], OUT.stat().st_size, "bytes")
