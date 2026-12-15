import type { ComponentProps } from 'react';
import type { Ionicons } from '@expo/vector-icons';

export type IconName = ComponentProps<typeof Ionicons>['name'];

export type Milestone = 'M1' | 'M2' | 'M3' | 'M4' | 'M5' | 'M6' | 'M7' | 'M8' | 'M9' | 'M10';

/** One side-menu entry. `pages` are page ranges in the wireframe PDF that belong to this module. */
export interface MenuItem {
  label: string;
  slug: string;
  icon: IconName;
  milestone: Milestone;
  pages: [number, number][];
}

/** Same order as the wireframe side menu (PDF page 7). */
export const MENU: MenuItem[] = [
  { label: 'Dashboard', slug: 'dashboard', icon: 'grid-outline', milestone: 'M1', pages: [[6, 6]] },
  { label: 'Geofence area Management', slug: 'geofence', icon: 'map-outline', milestone: 'M2', pages: [[340, 344]] },
  { label: 'Sub-admin management', slug: 'sub-admins', icon: 'people-circle-outline', milestone: 'M2', pages: [[9, 15]] },
  { label: 'Sub-admin log Management', slug: 'sub-admin-logs', icon: 'time-outline', milestone: 'M2', pages: [[381, 382]] },
  { label: 'Customer management', slug: 'customers', icon: 'people-outline', milestone: 'M3', pages: [[16, 36]] },
  { label: 'Restaurant management', slug: 'restaurants', icon: 'restaurant-outline', milestone: 'M4', pages: [[37, 64]] },
  { label: 'Grocery Store Management', slug: 'grocery-stores', icon: 'basket-outline', milestone: 'M5', pages: [[65, 87]] },
  { label: 'Pharmacy Store Management', slug: 'pharmacy-stores', icon: 'medkit-outline', milestone: 'M5', pages: [[88, 106]] },
  { label: 'Delivery boy Management', slug: 'delivery-boys', icon: 'bicycle-outline', milestone: 'M6', pages: [[107, 129]] },
  { label: 'Category & Sub-category Management', slug: 'categories', icon: 'albums-outline', milestone: 'M7', pages: [[130, 141]] },
  { label: 'Delivery vehicle & Parcel type Management', slug: 'vehicle-types', icon: 'car-outline', milestone: 'M7', pages: [[142, 149]] },
  { label: 'Delivery team Management', slug: 'delivery-teams', icon: 'people-outline', milestone: 'M6', pages: [[150, 154]] },
  { label: 'Delivery boy shift Management', slug: 'shifts', icon: 'calendar-outline', milestone: 'M6', pages: [[155, 157]] },
  { label: 'Allocation Management', slug: 'allocation', icon: 'git-network-outline', milestone: 'M6', pages: [[391, 391]] },
  { label: 'Driver Safety material management', slug: 'driver-safety', icon: 'shield-checkmark-outline', milestone: 'M6', pages: [[158, 163]] },
  { label: 'Driver incentive/bonus Management', slug: 'driver-bonus', icon: 'trophy-outline', milestone: 'M6', pages: [[301, 302], [309, 311]] },
  { label: 'Driver Perks Management', slug: 'driver-perks', icon: 'gift-outline', milestone: 'M6', pages: [[303, 308]] },
  { label: 'Fare Management', slug: 'fare', icon: 'cash-outline', milestone: 'M7', pages: [[164, 171]] },
  { label: 'Product Management', slug: 'products', icon: 'cube-outline', milestone: 'M7', pages: [[172, 179]] },
  { label: 'Delete Product request', slug: 'delete-product-requests', icon: 'trash-bin-outline', milestone: 'M7', pages: [[180, 182]] },
  { label: 'Orders Management', slug: 'orders', icon: 'receipt-outline', milestone: 'M8', pages: [[236, 265], [353, 373]] },
  { label: 'Schedule orders Management', slug: 'schedule-orders', icon: 'alarm-outline', milestone: 'M8', pages: [[266, 282]] },
  { label: 'Coupon Management', slug: 'coupons', icon: 'pricetag-outline', milestone: 'M9', pages: [[183, 193]] },
  { label: 'Orders Voucher Management', slug: 'vouchers', icon: 'ticket-outline', milestone: 'M9', pages: [[333, 338]] },
  { label: 'Offers Management', slug: 'offers', icon: 'sparkles-outline', milestone: 'M9', pages: [[194, 202]] },
  { label: 'Banner Management', slug: 'banners', icon: 'image-outline', milestone: 'M9', pages: [[377, 380]] },
  { label: 'Pop-up Banner Management', slug: 'popup-banners', icon: 'browsers-outline', milestone: 'M9', pages: [[392, 393]] },
  { label: 'Flash sale Management', slug: 'flash-sales', icon: 'flash-outline', milestone: 'M9', pages: [[203, 214]] },
  { label: 'Commission Management', slug: 'commission', icon: 'pie-chart-outline', milestone: 'M7', pages: [[215, 215]] },
  { label: 'Newsletter Management', slug: 'newsletter', icon: 'mail-open-outline', milestone: 'M9', pages: [[389, 390]] },
  { label: 'Payment Management', slug: 'payments', icon: 'card-outline', milestone: 'M10', pages: [[230, 230]] },
  { label: 'Refund Management', slug: 'refunds', icon: 'return-down-back-outline', milestone: 'M10', pages: [[231, 232]] },
  { label: 'Vendor Payout Management', slug: 'payouts', icon: 'wallet-outline', milestone: 'M10', pages: [[383, 388]] },
  { label: 'Withdrawal Management', slug: 'withdrawals', icon: 'arrow-up-circle-outline', milestone: 'M10', pages: [[225, 229]] },
  { label: 'Heat Map', slug: 'heat-map', icon: 'flame-outline', milestone: 'M8', pages: [[339, 339]] },
  { label: 'Ticket Management', slug: 'tickets', icon: 'chatbox-ellipses-outline', milestone: 'M10', pages: [[284, 292]] },
  { label: 'Reports Management', slug: 'reports', icon: 'bar-chart-outline', milestone: 'M10', pages: [[345, 352]] },
  { label: 'Membership & Visibility boost Management', slug: 'membership', icon: 'ribbon-outline', milestone: 'M9', pages: [[216, 224]] },
  { label: 'Reason Management', slug: 'reasons', icon: 'list-outline', milestone: 'M10', pages: [[294, 296]] },
  { label: 'Delete Request Management', slug: 'delete-requests', icon: 'person-remove-outline', milestone: 'M10', pages: [[233, 235]] },
  { label: 'Loyalty points Management', slug: 'loyalty', icon: 'star-outline', milestone: 'M9', pages: [[297, 297]] },
  { label: 'Refer Management', slug: 'refer', icon: 'share-social-outline', milestone: 'M9', pages: [[283, 283]] },
  { label: 'Spin & win Management', slug: 'spin-win', icon: 'sync-circle-outline', milestone: 'M9', pages: [[320, 323]] },
  { label: 'Ratings & Review Management', slug: 'ratings', icon: 'star-half-outline', milestone: 'M10', pages: [[313, 319]] },
  { label: 'Feedback form Management', slug: 'feedback', icon: 'clipboard-outline', milestone: 'M10', pages: [[293, 293]] },
  { label: 'Pharmacy drug type Management', slug: 'drug-types', icon: 'flask-outline', milestone: 'M5', pages: [[374, 376]] },
  { label: 'Notification', slug: 'notifications', icon: 'notifications-outline', milestone: 'M9', pages: [[298, 300]] },
  { label: 'Support chat', slug: 'support-chat', icon: 'chatbubbles-outline', milestone: 'M10', pages: [[312, 312]] },
  { label: 'Account setting', slug: 'account', icon: 'settings-outline', milestone: 'M2', pages: [[324, 325]] },
  { label: 'CMS', slug: 'cms', icon: 'document-text-outline', milestone: 'M2', pages: [[326, 332]] },
];

/**
 * Milestones that have been delivered. Only modules from these milestones appear in the app.
 * When a milestone is finished, add it here (e.g. ['M1', 'M2']) and its modules show up.
 */
export const RELEASED: Milestone[] = ['M1', 'M2', 'M3', 'M4', 'M5', 'M6', 'M7', 'M8', 'M9', 'M10'];

export const isReleased = (item: MenuItem) => RELEASED.includes(item.milestone);

/** Side-menu entries that are live right now. */
export const VISIBLE_MENU = MENU.filter(isReleased);

export const hrefOf = (slug: string) => `/${slug}`;

/** True when the route belongs to a released module, so links to unbuilt modules can be hidden. */
export const isLiveHref = (href: string) => VISIBLE_MENU.some((m) => hrefOf(m.slug) === href);

export const findItem = (pathname: string) => MENU.find((m) => pathname === hrefOf(m.slug) || pathname.startsWith(hrefOf(m.slug) + '/'));


export function findTitle(pathname: string) {
  return { title: findItem(pathname)?.label ?? 'AD_UI' };
}
