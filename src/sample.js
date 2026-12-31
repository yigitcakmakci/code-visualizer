/* İlk açılışta gösterilen örnek proje: küçük bir sipariş uygulaması. */
const SAMPLE = [
  ['src/index.ts', `import { createCart, addItem } from './cart/cart';
import { placeOrder } from './order/order';
import { findProduct } from './data/products';

// Örnek bir alışverişi baştan sona çalıştırır
async function main() {
  const cart = createCart('ayse@example.com');

  // Sepeti doldur
  for (const code of ['KLV-01', 'FRE-02', 'FRE-02']) {
    const product = findProduct(code);
    if (!product) continue;
    addItem(cart, product);
  }

  const result = await placeOrder(cart, { type: 'kart', number: '4242' });
  console.log('Sonuç:', result.status);
}

main();
`],
  ['src/cart/cart.ts', `// Sepet: ürün ekleme ve toplam hesabı
import { Product } from '../data/products';
import { discountFor } from './discount';

export interface Cart {
  email: string;
  items: Product[];
  coupon?: string;
}

export function createCart(email: string): Cart {
  return { email, items: [] };
}

// Stokta varsa ürünü sepete koyar
export function addItem(cart: Cart, product: Product) {
  if (product.stock === 0) {
    throw new Error('Ürün stokta yok');
  }
  product.stock -= 1;
  cart.items.push(product);
}

// Ürünleri toplar, indirimi düşer
export function calculateTotal(cart: Cart): number {
  let total = 0;
  for (const item of cart.items) {
    total += item.price;
  }

  const discount = discountFor(cart, total);
  return total - discount;
}
`],
  ['src/cart/discount.ts', `// İndirim kuralları
import { Cart } from './cart';
import rules from './rules.json';

export function discountFor(cart: Cart, total: number): number {
  switch (cart.coupon) {
    case 'HOSGELDIN':
      return total * rules.welcomeRate;
    case 'KARGO':
      return rules.shippingFee;
    default:
      return total > rules.bigOrder ? rules.bigOrderDiscount : 0;
  }
}
`],
  ['src/cart/rules.json', `{
  "welcomeRate": 0.1,
  "shippingFee": 40,
  "bigOrder": 1000,
  "bigOrderDiscount": 50
}
`],
  ['src/order/order.ts', `// Siparişin kalbi: kontrol et, ödemeyi al, kaydet, haber ver
import { Cart, calculateTotal } from '../cart/cart';
import { charge, refund, Card } from '../payment/payment';
import { sendReceipt } from '../notify/email';
import { save } from '../data/db';

export interface Order {
  id: string;
  email: string;
  total: number;
  status: string;
}

// Sepeti siparişe çevirir
export async function placeOrder(cart: Cart, card: Card) {
  if (cart.items.length === 0) {
    return { status: 'sepet boş' };
  }

  const total = calculateTotal(cart);
  const payment = await charge(card, total);
  if (!payment.ok) {
    return { status: 'ödeme alınamadı' };
  }

  // Siparişi kaydet, olmazsa parayı geri ver
  const order: Order = buildOrder(cart, total);
  try {
    await save('orders', order);
    await sendReceipt(order);
  } catch (error) {
    await refund(payment.id);
    return { status: 'sipariş kaydedilemedi' };
  }

  return { status: 'tamam', order };
}

function buildOrder(cart: Cart, total: number): Order {
  const id = 'S-' + Date.now();
  return { id, email: cart.email, total, status: 'hazırlanıyor' };
}
`],
  ['src/payment/payment.ts', `// Ödeme: karttan çekme ve iade
import { save } from '../data/db';

export interface Card { type: string; number: string; }

const MAX_TRIES = 3;

// Karttan para çeker, bağlantı koparsa birkaç kez dener
export async function charge(card: Card, amount: number) {
  if (!isValid(card)) {
    return { ok: false, id: '' };
  }

  let tries = 0;
  while (tries < MAX_TRIES) {
    tries++;
    const answer = await askBank(card, amount);
    if (answer.ok) {
      await save('payments', answer);
      return answer;
    }
  }
  return { ok: false, id: '' };
}

export async function refund(paymentId: string) {
  await save('refunds', { paymentId });
}

function isValid(card: Card) {
  return card.number.length >= 4;
}

async function askBank(card: Card, amount: number) {
  return { ok: amount > 0, id: 'P-' + amount };
}
`],
  ['src/notify/email.ts', `// Müşteriye e-posta gönderir
import { Order } from '../order/order';

export async function sendReceipt(order: Order) {
  const text = receiptText(order);
  console.log(order.email, text);
}

function receiptText(order: Order) {
  if (order.total > 1000) {
    return 'Büyük siparişin için teşekkürler!';
  } else {
    return 'Siparişin alındı: ' + order.id;
  }
}
`],
  ['src/data/products.ts', `// Ürün listesi
export interface Product {
  code: string;
  name: string;
  price: number;
  stock: number;
}

const products: Product[] = [
  { code: 'KLV-01', name: 'Klavye', price: 850, stock: 4 },
  { code: 'FRE-02', name: 'Fare', price: 320, stock: 9 },
];

export function findProduct(code: string) {
  return products.find(p => p.code === code);
}
`],
  ['src/data/db.ts', `// Kayıtların tutulduğu yer
const tables: Record<string, object[]> = {};

export async function save(table: string, row: object) {
  if (!tables[table]) {
    tables[table] = [];
  }
  tables[table].push(row);
}
`]
];
