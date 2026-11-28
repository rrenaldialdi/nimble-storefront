import type { Locale } from './config';

/**
 * UI strings.
 *
 * Typed against the Indonesian dictionary, so adding a key without an English
 * translation is a compile error rather than a `undefined` rendered to a
 * customer. Product content comes from Shopify, not from here.
 *
 * Register note: Indonesian copy keeps the English terms the Jakarta running
 * community actually uses — race, singlet, inseam, split. Translating those
 * into formal Indonesian would read as a brand that does not run.
 */

const id = {
  nav: {
    shop: 'Belanja',
    all: 'Semua Produk',
    about: 'Tentang',
    track: 'Lacak Pesanan',
    cart: 'Keranjang',
    menu: 'Menu',
    close: 'Tutup',
    skipToContent: 'Lewati ke konten',
  },
  home: {
    indexHeading: 'Indeks Produk',
    indexNote: 'Pilih berdasarkan panjang kaki dan jenis lari.',
    viewProduct: 'Lihat produk',
  },
  product: {
    size: 'Ukuran',
    colour: 'Warna',
    selectSize: 'Pilih ukuran',
    sizeGuide: 'Panduan Ukuran',
    addToCart: 'Masukkan Keranjang',
    adding: 'Memasukkan…',
    soldOut: 'Stok Habis',
    outOfStockSize: 'Ukuran ini habis',
    lowStock: 'Sisa {count}',
    specifications: 'Spesifikasi',
    inseam: 'Panjang kaki',
    use: 'Jenis',
    gender: 'Gender',
    sku: 'SKU',
    description: 'Deskripsi',
    noImage: 'Foto belum tersedia',
  },
  cart: {
    title: 'Keranjang',
    empty: 'Keranjang kamu masih kosong.',
    emptyAction: 'Mulai belanja',
    subtotal: 'Subtotal',
    shippingNote: 'Ongkir dihitung saat checkout.',
    checkout: 'Checkout',
    checkoutNote: 'Pembayaran diproses di halaman checkout Shopify.',
    remove: 'Hapus',
    quantity: 'Jumlah',
    increase: 'Tambah',
    decrease: 'Kurangi',
    updating: 'Memperbarui…',
    error: 'Ada yang gagal. Coba lagi ya.',
  },
  track: {
    title: 'Lacak Pesanan',
    intro: 'Masukkan nomor resi dan pilih kurirnya.',
    courier: 'Kurir',
    trackingNumber: 'Nomor Resi',
    submit: 'Lacak',
    searching: 'Mencari…',
    notFound: 'Resi tidak ditemukan. Cek lagi nomornya ya.',
    unavailable: 'Pelacakan belum aktif. Hubungi kami lewat WhatsApp untuk sementara.',
    history: 'Riwayat',
    estimatedDelivery: 'Perkiraan Sampai',
    openCourierPage: 'Buka halaman kurir',
    error: 'Gagal mengambil status. Coba lagi sebentar lagi.',
  },
  filters: {
    title: 'Filter',
    category: 'Kategori',
    inseam: 'Panjang kaki',
    use: 'Jenis',
    gender: 'Gender',
    clear: 'Hapus filter',
    results: '{count} produk',
    noResults: 'Belum ada produk yang cocok dengan filter ini.',
  },
  use: {
    race: 'Race',
    training: 'Training',
    recovery: 'Recovery',
  },
  gender: {
    unisex: 'Unisex',
    mens: 'Pria',
    womens: 'Wanita',
  },
  common: {
    loading: 'Memuat…',
    retry: 'Coba lagi',
    notFoundTitle: 'Halaman tidak ditemukan',
    notFoundBody: 'Halaman yang kamu cari sudah tidak ada.',
    backHome: 'Kembali ke beranda',
    errorTitle: 'Ada yang bermasalah',
    errorBody: 'Kami sudah mencatat masalahnya. Coba muat ulang halaman.',
    language: 'Bahasa',
  },
};

type Dictionary = typeof id;

const en: Dictionary = {
  nav: {
    shop: 'Shop',
    all: 'All Products',
    about: 'About',
    track: 'Track Order',
    cart: 'Cart',
    menu: 'Menu',
    close: 'Close',
    skipToContent: 'Skip to content',
  },
  home: {
    indexHeading: 'Product Index',
    indexNote: 'Choose by inseam and effort.',
    viewProduct: 'View product',
  },
  product: {
    size: 'Size',
    colour: 'Colour',
    selectSize: 'Select a size',
    sizeGuide: 'Size Guide',
    addToCart: 'Add to Cart',
    adding: 'Adding…',
    soldOut: 'Sold Out',
    outOfStockSize: 'This size is sold out',
    lowStock: '{count} left',
    specifications: 'Specifications',
    inseam: 'Inseam',
    use: 'Use',
    gender: 'Gender',
    sku: 'SKU',
    description: 'Description',
    noImage: 'No photograph yet',
  },
  cart: {
    title: 'Cart',
    empty: 'Your cart is empty.',
    emptyAction: 'Start shopping',
    subtotal: 'Subtotal',
    shippingNote: 'Shipping is calculated at checkout.',
    checkout: 'Checkout',
    checkoutNote: 'Payment is handled on Shopify’s checkout page.',
    remove: 'Remove',
    quantity: 'Quantity',
    increase: 'Increase',
    decrease: 'Decrease',
    updating: 'Updating…',
    error: 'Something went wrong. Try again.',
  },
  track: {
    title: 'Track Order',
    intro: 'Enter your tracking number and pick the courier.',
    courier: 'Courier',
    trackingNumber: 'Tracking Number',
    submit: 'Track',
    searching: 'Searching…',
    notFound: 'No shipment found for that number. Check it and try again.',
    unavailable: 'Tracking is not live yet. Message us on WhatsApp in the meantime.',
    history: 'History',
    estimatedDelivery: 'Estimated Delivery',
    openCourierPage: 'Open courier page',
    error: 'Could not fetch status. Try again shortly.',
  },
  filters: {
    title: 'Filter',
    category: 'Category',
    inseam: 'Inseam',
    use: 'Use',
    gender: 'Gender',
    clear: 'Clear filters',
    results: '{count} product{s}',
    noResults: 'Nothing matches these filters yet.',
  },
  use: {
    race: 'Race',
    training: 'Training',
    recovery: 'Recovery',
  },
  gender: {
    unisex: 'Unisex',
    mens: 'Men’s',
    womens: 'Women’s',
  },
  common: {
    loading: 'Loading…',
    retry: 'Try again',
    notFoundTitle: 'Page not found',
    notFoundBody: 'The page you were looking for is gone.',
    backHome: 'Back to home',
    errorTitle: 'Something broke',
    errorBody: 'We have logged it. Try reloading the page.',
    language: 'Language',
  },
};

const DICTIONARIES: Record<Locale, Dictionary> = { id, en };

export function getDictionary(locale: Locale): Dictionary {
  return DICTIONARIES[locale];
}

export type { Dictionary };

/** Replaces `{name}` placeholders. Keeps interpolation out of components. */
export function interpolate(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in values ? String(values[key]) : match,
  );
}
