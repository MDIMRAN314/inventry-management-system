export const productStatusOptions = [
  { value: "all", label: "All" },
  { value: "in_stock", label: "In stock" },
  { value: "low_stock", label: "Low stock" },
  { value: "out_of_stock", label: "Out of stock" },
];

export function getProductStatus(product) {
  if (product.quantity_in_stock <= 0) {
    return "out_of_stock";
  }

  if (product.quantity_in_stock <= (product.reorder_level ?? 5)) {
    return "low_stock";
  }

  return "in_stock";
}

export function getProductStatusLabel(status) {
  if (status === "out_of_stock") {
    return "Out of stock";
  }

  if (status === "low_stock") {
    return "Low stock";
  }

  return "In stock";
}
