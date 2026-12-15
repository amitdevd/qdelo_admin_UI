import React from 'react';
import { VendorList } from '@/features/vendors/VendorList';

/** Pages 37, 57–64 — Restaurant Management. */
export default function Restaurants() {
  return <VendorList kind="restaurant" title="Restaurant Management" noun="Restaurant" basePath="/restaurants" />;
}
