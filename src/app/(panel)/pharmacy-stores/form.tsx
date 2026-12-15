import React from 'react';
import { VendorForm } from '@/features/vendors/VendorForm';

/** Add / Edit pharmacy store. */
export default function Screen() {
  return <VendorForm kind="pharmacy" noun="Pharmacy" basePath="/pharmacy-stores" />;
}
