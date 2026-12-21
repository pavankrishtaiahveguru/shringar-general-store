const GROUPS = [
  { id: "air", title: "Air Services", icon: "✈️", services: ["DELHIVERY_AIR", "DTDC_AIR"] },
  {
    id: "standard",
    title: "Standard & Surface Services",
    icon: "🚚",
    services: ["DELHIVERY_STANDARD", "DELHIVERY_SURFACE", "DTDC_STANDARD", "DTDC_SURFACE"],
  },
  { id: "bus", title: "Bus Cargo", icon: "🚌", services: ["TSRTC_CARGO"] },
  { id: "local", title: "Local Delivery", icon: "🛵", services: ["RAPIDO_LOCAL"] },
];

export function groupDeliveryServices(services) {
  const byId = new Map(services.map((service) => [service.service, service]));
  return GROUPS.map((group) => ({
    ...group,
    items: group.services.map((id) => byId.get(id)).filter(Boolean),
  })).filter((group) => group.items.length > 0);
}

