// A simulated fashion catalogue. Everything the stylist can see lives here:
// prices in rupees, per-size stock, and a delivery estimate in days.
// Delivery is computed from the day the demo runs, so dates never go stale.

export const CATALOG = [
  // ---- Indian festive / evening ----
  { id: 'an-101', name: 'Kanjeevaram Silk Saree', category: 'saree', gender: 'women', brand: 'Rasa', price: 4200, colour: 'Deep maroon', fabric: 'silk', sizes: { free: 6 }, styles: ['festive', 'traditional', 'diwali', 'wedding', 'evening'], formality: 5, care: 'dry clean', deliveryDays: 3, rating: 4.4, blurb: 'Pure zari border, unstitched blouse piece.' },
  { id: 'an-102', name: 'Handloom Cotton Saree', category: 'saree', gender: 'women', brand: 'Rasa', price: 1450, colour: 'Indigo', fabric: 'cotton', sizes: { free: 9 }, styles: ['traditional', 'festive', 'daytime'], formality: 4, care: 'hand wash', deliveryDays: 2, rating: 4.3, blurb: 'Light enough for a long function.' },
  { id: 'an-103', name: 'Anarkali Kurta Set', category: 'kurta-set', gender: 'women', brand: 'Aachho', price: 2350, colour: 'Emerald', fabric: 'georgette', sizes: { XS: 2, S: 5, M: 7, L: 4, XL: 1 }, styles: ['festive', 'diwali', 'wedding', 'evening', 'traditional'], formality: 4, care: 'dry clean', deliveryDays: 3, rating: 4.5, blurb: 'Flared Anarkali with churidar and dupatta.' },
  { id: 'an-104', name: 'Chikankari Kurta', category: 'kurta', gender: 'women', brand: 'Lucknowi Co.', price: 1290, colour: 'Ivory', fabric: 'cotton', sizes: { XS: 3, S: 8, M: 6, L: 5, XL: 3 }, styles: ['daytime', 'office', 'festive'], formality: 3, care: 'hand wash', deliveryDays: 2, rating: 4.2, blurb: 'Hand-embroidered, breathable.' },
  { id: 'an-105', name: 'Embroidered Nehru Jacket', category: 'jacket', gender: 'men', brand: 'Kora', price: 1990, colour: 'Bottle green', fabric: 'silk blend', sizes: { S: 4, M: 6, L: 5, XL: 2 }, styles: ['festive', 'diwali', 'wedding', 'evening'], formality: 4, care: 'dry clean', deliveryDays: 3, rating: 4.4, blurb: 'Layers over any plain kurta.' },
  { id: 'an-106', name: 'Silk Blend Kurta Pyjama', category: 'kurta-set', gender: 'men', brand: 'Kora', price: 2450, colour: 'Off white', fabric: 'silk blend', sizes: { S: 5, M: 7, L: 6, XL: 3, XXL: 1 }, styles: ['festive', 'diwali', 'wedding', 'traditional'], formality: 4, care: 'dry clean', deliveryDays: 2, rating: 4.3, blurb: 'Straight-cut set with a mandarin collar.' },
  // ---- Western / evening ----
  { id: 'an-201', name: 'Satin Slip Dress', category: 'dress', gender: 'women', brand: 'Norah', price: 2600, colour: 'Champagne', fabric: 'satin', sizes: { XS: 2, S: 4, M: 5, L: 2 }, styles: ['evening', 'party', 'date-night'], formality: 4, care: 'dry clean', deliveryDays: 2, rating: 4.1, blurb: 'Bias cut, midi length.' },
  { id: 'an-202', name: 'Linen Blazer Dress', category: 'dress', gender: 'women', brand: 'Norah', price: 3100, colour: 'Black', fabric: 'linen', sizes: { S: 3, M: 4, L: 3 }, styles: ['evening', 'office', 'party'], formality: 4, care: 'dry clean', deliveryDays: 4, rating: 4.3, blurb: 'Structured shoulders, single button.' },
  { id: 'an-203', name: 'Cotton Shirt Dress', category: 'dress', gender: 'women', brand: 'Plain Form', price: 1690, colour: 'Sand', fabric: 'cotton', sizes: { XS: 4, S: 6, M: 6, L: 4, XL: 2 }, styles: ['daytime', 'brunch', 'office'], formality: 2, care: 'machine wash', deliveryDays: 2, rating: 4.0, blurb: 'Relaxed fit with a belt.' },
  { id: 'an-204', name: 'Merino Crew Sweater', category: 'top', gender: 'men', brand: 'Plain Form', price: 2200, colour: 'Charcoal', fabric: 'merino', sizes: { S: 5, M: 8, L: 6, XL: 4 }, styles: ['daytime', 'office', 'party'], formality: 2, care: 'hand wash', deliveryDays: 3, rating: 4.5, blurb: 'Fine gauge, wears under a jacket.' },
  { id: 'an-205', name: 'Oxford Shirt', category: 'shirt', gender: 'men', brand: 'Plain Form', price: 1290, colour: 'White', fabric: 'cotton', sizes: { S: 8, M: 10, L: 8, XL: 5, XXL: 3 }, styles: ['office', 'daytime', 'party'], formality: 3, care: 'machine wash', deliveryDays: 2, rating: 4.2, blurb: 'Regular fit, button-down collar.' },
  { id: 'an-206', name: 'Pleated Midi Skirt', category: 'bottom', gender: 'women', brand: 'Norah', price: 1590, colour: 'Olive', fabric: 'poly blend', sizes: { XS: 3, S: 5, M: 5, L: 3 }, styles: ['daytime', 'office', 'party'], formality: 3, care: 'machine wash', deliveryDays: 2, rating: 4.1, blurb: 'Elastic waist, knife pleats.' },
  { id: 'an-207', name: 'Tailored Trousers', category: 'bottom', gender: 'men', brand: 'Plain Form', price: 1790, colour: 'Navy', fabric: 'poly wool', sizes: { 30: 4, 32: 6, 34: 6, 36: 4, 38: 2 }, styles: ['office', 'evening', 'wedding'], formality: 4, care: 'dry clean', deliveryDays: 3, rating: 4.3, blurb: 'Slim straight, unfinished hem.' },
  // ---- Footwear ----
  { id: 'an-301', name: 'Block Heel Sandals', category: 'footwear', gender: 'women', brand: 'Sole Story', price: 1890, colour: 'Gold', fabric: 'faux leather', sizes: { 36: 3, 37: 5, 38: 6, 39: 4, 40: 2 }, styles: ['festive', 'evening', 'party', 'wedding', 'diwali'], formality: 4, care: 'wipe clean', deliveryDays: 2, rating: 4.2, blurb: 'Three-inch block heel, cushioned footbed.' },
  { id: 'an-302', name: 'Kolhapuri Flats', category: 'footwear', gender: 'women', brand: 'Sole Story', price: 990, colour: 'Tan', fabric: 'leather', sizes: { 36: 4, 37: 6, 38: 5, 39: 3 }, styles: ['traditional', 'daytime', 'festive'], formality: 3, care: 'wipe clean', deliveryDays: 3, rating: 4.4, blurb: 'Hand-stitched, breaks in fast.' },
  { id: 'an-303', name: 'Mojari Shoes', category: 'footwear', gender: 'men', brand: 'Sole Story', price: 1490, colour: 'Cream', fabric: 'leather', sizes: { 40: 3, 41: 5, 42: 6, 43: 4, 44: 2 }, styles: ['festive', 'traditional', 'wedding', 'diwali'], formality: 4, care: 'wipe clean', deliveryDays: 3, rating: 4.3, blurb: 'Embroidered vamp, leather sole.' },
  { id: 'an-304', name: 'Leather Loafers', category: 'footwear', gender: 'men', brand: 'Sole Story', price: 2790, colour: 'Dark brown', fabric: 'leather', sizes: { 40: 4, 41: 6, 42: 7, 43: 5, 44: 3 }, styles: ['office', 'evening', 'party', 'wedding'], formality: 4, care: 'polish', deliveryDays: 3, rating: 4.5, blurb: 'Penny strap, all-day sole.' },
  // ---- Accessories ----
  { id: 'an-401', name: 'Kundan Jewellery Set', category: 'jewellery', gender: 'women', brand: 'Aabhushan', price: 1290, colour: 'Gold tone', fabric: 'brass', sizes: { free: 12 }, styles: ['festive', 'wedding', 'traditional', 'diwali'], formality: 5, care: 'keep dry', deliveryDays: 2, rating: 4.3, blurb: 'Necklace, earrings and maang tikka.' },
  { id: 'an-402', name: 'Oxidised Silver Earrings', category: 'jewellery', gender: 'women', brand: 'Aabhushan', price: 590, colour: 'Silver', fabric: 'silver plated', sizes: { free: 18 }, styles: ['traditional', 'daytime', 'festive', 'office'], formality: 3, care: 'keep dry', deliveryDays: 2, rating: 4.2, blurb: 'Jhumka style, lightweight.' },
  { id: 'an-403', name: 'Silk Pocket Square', category: 'accessory', gender: 'men', brand: 'Kora', price: 490, colour: 'Maroon', fabric: 'silk', sizes: { free: 15 }, styles: ['wedding', 'evening', 'festive'], formality: 4, care: 'dry clean', deliveryDays: 2, rating: 4.0, blurb: 'Hand-rolled edges.' },
  { id: 'an-404', name: 'Embroidered Potli Bag', category: 'accessory', gender: 'women', brand: 'Aabhushan', price: 790, colour: 'Gold', fabric: 'silk', sizes: { free: 10 }, styles: ['festive', 'wedding', 'diwali', 'traditional'], formality: 4, care: 'keep dry', deliveryDays: 2, rating: 4.1, blurb: 'Drawstring, fits a phone and keys.' },
  { id: 'an-405', name: 'Structured Tote', category: 'accessory', gender: 'women', brand: 'Norah', price: 2190, colour: 'Tan', fabric: 'vegan leather', sizes: { free: 7 }, styles: ['office', 'daytime', 'party'], formality: 3, care: 'wipe clean', deliveryDays: 3, rating: 4.2, blurb: 'Fits a 13-inch laptop.' },
  { id: 'an-406', name: 'Woven Leather Belt', category: 'accessory', gender: 'men', brand: 'Plain Form', price: 690, colour: 'Tan', fabric: 'leather', sizes: { 32: 6, 34: 6, 36: 4 }, styles: ['office', 'daytime', 'party'], formality: 2, care: 'polish', deliveryDays: 2, rating: 4.0, blurb: 'Braided, brass buckle.' },
  { id: 'an-407', name: 'Dupatta with Zari Border', category: 'accessory', gender: 'women', brand: 'Rasa', price: 850, colour: 'Fuchsia', fabric: 'silk', sizes: { free: 14 }, styles: ['festive', 'wedding', 'diwali', 'traditional'], formality: 4, care: 'dry clean', deliveryDays: 2, rating: 4.1, blurb: 'Two and a half metres, hand-finished.' },
];

// Which categories can stand in for which slot, in preference order.
export const SLOTS = [
  { key: 'bottom', label: 'Main piece', categories: ['saree', 'kurta-set', 'dress', 'kurta', 'shirt', 'top'] },
  { key: 'layer', label: 'Layer', categories: ['jacket'] },
  { key: 'shoes', label: 'Footwear', categories: ['footwear'] },
  { key: 'accent', label: 'Accent', categories: ['jewellery', 'accessory'] },
];

export const STYLE_WORDS = {
  diwali: ['diwali', 'festive'], wedding: ['wedding', 'festive'], puja: ['traditional', 'festive'],
  party: ['party', 'evening'], office: ['office'], brunch: ['daytime', 'brunch'],
  date: ['date-night', 'evening'], dinner: ['evening', 'party'], casual: ['daytime'],
  traditional: ['traditional'], evening: ['evening'],
};

export function deliveryDate(fromDate, days) {
  const d = new Date(fromDate.getTime());
  d.setDate(d.getDate() + days);
  return d;
}
