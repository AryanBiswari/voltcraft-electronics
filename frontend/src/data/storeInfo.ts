export const STORE_INFO = {
  name: 'VoltCraft Electronics',
  legalName: 'VoltCraft Electronics',
  tagline:
    'Your trusted neighborhood store for genuine electronics, laptop & PC upgrades, fast local delivery, and certified repair diagnostics.',
  email: 'support@voltcraftelectronics.in',
  phone: '+91 98765 00000',
  phoneHref: '+919876500000',
  address: 'Shop 12, Central Market Road, New Delhi 110001, India',
  shortAddress: 'Shop 12, Central Market Road, New Delhi 110001',
  hours: 'Mon–Sat: 10:00 AM – 8:30 PM',
  closedDay: 'Sunday: Closed',
  freeDeliveryThreshold: 999,
  lastUpdated: 'December 25, 2026',
  cityState: 'New Delhi, India',
} as const;

export const POLICY_LINKS = [
  { to: '/about', label: 'About Us & Contact' },
  { to: '/privacy-policy', label: 'Privacy Policy' },
  { to: '/terms-and-conditions', label: 'Terms & Conditions' },
  { to: '/refund-policy', label: 'Refund & Return Policy' },
  { to: '/shipping-policy', label: 'Shipping & Delivery Policy' },
] as const;
