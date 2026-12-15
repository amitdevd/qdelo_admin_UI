import React from 'react';
import { VendorForm } from '@/features/vendors/VendorForm';

/** Add / Edit store store. */
export default function Screen() {
  return <VendorForm kind="grocery" noun="Store" basePath="/grocery-stores" />;
}
