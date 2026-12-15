import React from 'react';
import { StoreCategories } from '@/features/vendors/StoreCatalogue';

export default function Screen() {
  return <StoreCategories kind="grocery" basePath="/grocery-stores" />;
}
