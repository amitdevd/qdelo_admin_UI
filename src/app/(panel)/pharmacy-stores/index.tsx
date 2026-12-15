import React from 'react';
import { VendorList } from '@/features/vendors/VendorList';

/** Pages 88–106 — Pharmacy Store Management. */
export default function Screen() {
  return <VendorList kind="pharmacy" title="Pharmacy Store Management" noun="Pharmacy" basePath="/pharmacy-stores" />;
}
