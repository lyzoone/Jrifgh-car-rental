export type VehiclePhoto = {
  id: string;
  vehicle_id: string;
  image_url: string;
  alt_text: string | null;
  display_order: number;
  is_primary: boolean;
  created_at: string;
};

export type Vehicle = {
  id: string;
  name: string;
  brand: string;
  model: string;
  category: string;
  year: number | null;
  doors: number;
  daily_rate: string | number;
  transmission: string;
  fuel_type: string;
  seats: number;
  luggage_capacity: number;
  description: string | null;
  availability_status: "Available" | "Rented" | "Maintenance";
  created_at: string;
  updated_at: string;
  photos: VehiclePhoto[];
};

/**
 * Local image fallbacks used until vehicle photos are managed through the API.
 * Database photos always take priority over these files.
 */
export function getPrimaryVehiclePhoto(vehicle: Pick<Vehicle, "photos">): VehiclePhoto | undefined {
  const primary = vehicle.photos?.find((photo) => photo.is_primary);
  if (primary) return primary;

  // When no photo is explicitly primary, show the newest uploaded photo.
  // This prevents an older, broken URL from hiding a newly uploaded S3 image.
  return [...(vehicle.photos ?? [])].sort(
    (a, b) => Date.parse(b.created_at) - Date.parse(a.created_at),
  )[0];
}

export function getVehicleFallbackImages(
  vehicle: Pick<Vehicle, "name" | "brand" | "model">,
): string[] {
  const identity = `${vehicle.brand} ${vehicle.model} ${vehicle.name}`.toLowerCase();

  if (identity.includes("duster")) {
    return ["/vehicles/dacia-duster-front.webp"];
  }

  if (identity.includes("hyundai")) {
    return ["/vehicles/hyundai-suv-front.webp"];
  }

  if (identity.includes("peugeot") && identity.includes("208")) {
    return ["/vehicles/peugeot-208-front.webp"];
  }

  if (identity.includes("renault")) {
    return ["/vehicles/renault-front.webp", "/vehicles/renault-side.webp"];
  }

  return [];
}

function getApiBaseUrl() {
  return (process.env.JRIFGH_API_URL || "http://127.0.0.1:8000").replace(/\/$/, "");
}

export async function getVehicles(): Promise<Vehicle[]> {
  const response = await fetch(`${getApiBaseUrl()}/api/v1/vehicles/`, {
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`Vehicle request failed: ${response.status}`);
  }

  return response.json();
}

export async function getVehicle(id: string): Promise<Vehicle | null> {
  const response = await fetch(
    `${getApiBaseUrl()}/api/v1/vehicles/${encodeURIComponent(id)}`,
    { cache: "no-store" },
  );

  if (response.status === 404) {
    return null;
  }

  if (!response.ok) {
    throw new Error(`Vehicle request failed: ${response.status}`);
  }

  return response.json();
}
