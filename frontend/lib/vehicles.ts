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
