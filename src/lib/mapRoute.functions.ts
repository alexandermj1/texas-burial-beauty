// Drive time between two map points for the staff map. Runs on the app's own
// server (moved from the map-route backend function).
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const GATEWAY = "https://connector-gateway.lovable.dev/google_maps";

const Point = z.object({ lat: z.number(), lng: z.number() });
const InputSchema = z.object({ origin: Point, destination: Point });

export type MapRouteResult =
  | { durationSeconds: number; distanceMeters: number | undefined; polyline: string | null; error?: undefined }
  | { error: string };

export const mapRoute = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => InputSchema.parse(input))
  .handler(async ({ data }): Promise<MapRouteResult> => {
    const lovableKey = process.env["LOVABLE_API_KEY"];
    const mapsKey = process.env["GOOGLE_MAPS_API_KEY"];
    if (!lovableKey || !mapsKey) return { error: "Missing Google Maps credentials" };

    const res = await fetch(`${GATEWAY}/routes/directions/v2:computeRoutes`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${lovableKey}`,
        "X-Connection-Api-Key": mapsKey,
        "Content-Type": "application/json",
        "X-Goog-FieldMask": "routes.duration,routes.distanceMeters,routes.polyline.encodedPolyline",
      },
      body: JSON.stringify({
        origin: { location: { latLng: { latitude: data.origin.lat, longitude: data.origin.lng } } },
        destination: { location: { latLng: { latitude: data.destination.lat, longitude: data.destination.lng } } },
        travelMode: "DRIVE",
        routingPreference: "TRAFFIC_AWARE",
      }),
    });
    if (!res.ok) {
      console.error("routes error", res.status, await res.text());
      return { error: "Routes API failed" };
    }
    const body = (await res.json()) as {
      routes?: Array<{ duration?: string; distanceMeters?: number; polyline?: { encodedPolyline?: string } }>;
    };
    const route = body.routes?.[0];
    if (!route) return { error: "no route" };
    return {
      durationSeconds: parseInt(String(route.duration || "0").replace("s", ""), 10),
      distanceMeters: route.distanceMeters,
      polyline: route.polyline?.encodedPolyline || null,
    };
  });
