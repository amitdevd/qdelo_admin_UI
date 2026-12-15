import React from 'react';
import { StoreSubCategories } from '@/features/vendors/StoreCatalogue';

export default function Screen() {
  return <StoreSubCategories kind="grocery" basePath="/grocery-stores" />;
}
