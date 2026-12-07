import React from 'react';
import BasePagination from './BasePagination';

export default function SmartPagination({ meta, currentPage, lastPage, onChange, onPageChange }) {
  const cur = Number(meta?.current_page ?? meta?.page ?? currentPage ?? 1);
  const last = Number(meta?.last_page ?? meta?.total_pages ?? lastPage ?? 1);
  return <BasePagination currentPage={cur} lastPage={last} onPageChange={onPageChange || onChange} />;
}
