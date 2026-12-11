type GroupableService = { category: string; professionalKey: string; sortOrder: number; isActive?: boolean };
const preferredCategories = ["Manicura y uñas", "Pedicura", "Faciales", "Cejas y pestañas", "Micropigmentación"];

/** Preserve the familiar order while also displaying categories created by Nurme. */
export function groupBookingServices<T extends GroupableService>(items: T[]) {
  const available = items.filter(service => service.professionalKey === "nurme" && service.isActive !== false);
  const names = [...new Set([...preferredCategories, ...available.map(service => service.category)])];
  return names.map(name => ({ name, price: "Ver precios", items: available.filter(service => service.category === name).sort((a, b) => a.sortOrder - b.sortOrder) }))
    .filter(category => category.items.length > 0);
}
