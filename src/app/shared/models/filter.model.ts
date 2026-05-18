export interface FilterOption {
  label: string;
  value: string | number;
}

export interface ActiveFilter {
  field: string;
  value: string | number | null;
}

export interface FilterDefinition {
  field: string;
  label: string;
  type: 'select' | 'date' | 'text';
  options?: FilterOption[];
}
