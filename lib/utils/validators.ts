// lib/utils/validators.ts
export interface ValidationError {
  field: string;
  message: string;
}

export function validateProduct(data: any): ValidationError[] {
  const errors: ValidationError[] = [];

  // Name validation
  if (!data.name || data.name.trim() === '') {
    errors.push({ field: 'name', message: 'Product name is required' });
  } else if (data.name.length > 255) {
    errors.push({ field: 'name', message: 'Product name must be less than 255 characters' });
  }

  // SKU validation
  if (data.sku && data.sku.length > 100) {
    errors.push({ field: 'sku', message: 'SKU must be less than 100 characters' });
  }

  // Barcode validation
  if (data.barcode && data.barcode.length > 100) {
    errors.push({ field: 'barcode', message: 'Barcode must be less than 100 characters' });
  }

  // Quantity validation
  if (data.quantity === undefined || data.quantity === null) {
    errors.push({ field: 'quantity', message: 'Quantity is required' });
  } else if (typeof data.quantity !== 'number' || data.quantity < 0) {
    errors.push({ field: 'quantity', message: 'Quantity must be a positive number' });
  } else if (!Number.isInteger(data.quantity)) {
    errors.push({ field: 'quantity', message: 'Quantity must be a whole number' });
  }

  // Price validation
  if (data.price === undefined || data.price === null) {
    errors.push({ field: 'price', message: 'Price is required' });
  } else if (typeof data.price !== 'number' || data.price < 0) {
    errors.push({ field: 'price', message: 'Price must be a positive number' });
  }

  // Description validation
  if (data.description && data.description.length > 5000) {
    errors.push({ field: 'description', message: 'Description must be less than 5000 characters' });
  }

  return errors;
}

export function validateBarcode(barcode: string): boolean {
  // Basic barcode validation - alphanumeric and common barcode symbols
  const barcodeRegex = /^[A-Za-z0-9\-]+$/;
  return barcodeRegex.test(barcode) && barcode.length > 0 && barcode.length <= 100;
}

export function validateSKU(sku: string): boolean {
  // SKU validation - alphanumeric, hyphens, underscores
  const skuRegex = /^[A-Za-z0-9\-_]+$/;
  return skuRegex.test(sku) && sku.length > 0 && sku.length <= 100;
}

export function validateEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'PHP',
  }).format(amount);
}

export function formatDate(dateString: string): string {
  const date = new Date(dateString);
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatQuantity(quantity: number): string {
  return new Intl.NumberFormat('en-US').format(quantity);
}

export function getStockStatus(quantity: number): {
  label: string;
  color: string;
} {
  if (quantity === 0) {
    return { label: 'Out of Stock', color: 'red' };
  } else if (quantity < 10) {
    return { label: 'Low Stock', color: 'yellow' };
  } else {
    return { label: 'In Stock', color: 'green' };
  }
}

export function sanitizeInput(input: string): string {
  // Remove any potentially dangerous characters
  return input.trim().replace(/[<>]/g, '');
}