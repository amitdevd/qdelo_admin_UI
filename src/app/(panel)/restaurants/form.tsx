import React from 'react';
import { VendorForm } from '@/features/vendors/VendorForm';

/** Pages 54–55 — Add / Edit restaurant. */
export default function RestaurantForm() {
  return <VendorForm kind="restaurant" noun="Restaurant" basePath="/restaurants" />;
}
