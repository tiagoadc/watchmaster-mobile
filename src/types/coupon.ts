export type Coupon = {
  id: string;
  partner_name: string;
  discount_code: string;
  banner_url: string | null;
  is_carousel: boolean;
  partner_id: string | null;
};

export type PartnerGroup = {
  key: string;
  label: string;
  coupons: Coupon[];
};

export function groupCouponsByPartner(coupons: Coupon[]): PartnerGroup[] {
  const map = new Map<string, PartnerGroup>();

  for (const coupon of coupons) {
    const key = coupon.partner_id ?? `name:${coupon.partner_name}`;
    if (!map.has(key)) {
      map.set(key, { key, label: coupon.partner_name, coupons: [] });
    }
    const group = map.get(key)!;
    if (group.coupons.length < 5) {
      group.coupons.push(coupon);
    }
  }

  return Array.from(map.values());
}
