import React from 'react';
import { StoreSubCategories } from '@/features/vendors/StoreCatalogue';

export default function Screen() {
  return <StoreSubCategories kind="pharmacy" basePath="/pharmacy-stores" />;
}
