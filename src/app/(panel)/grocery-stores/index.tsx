import React from 'react';
import { VendorList } from '@/features/vendors/VendorList';

/** Pages 65–87 — Grocery Store Management. */
export default function Screen() {
  return <VendorList kind="grocery" title="Grocery Store Management" noun="Store" basePath="/grocery-stores" />;
}
