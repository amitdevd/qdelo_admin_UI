import React from 'react';
import { StoreItems } from '@/features/vendors/StoreCatalogue';

export default function Screen() {
  return <StoreItems kind="pharmacy" basePath="/pharmacy-stores" />;
}
