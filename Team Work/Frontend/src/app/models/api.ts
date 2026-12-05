export interface PagedResult<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalCount: number;
}

export interface ScheduleConflict {
  type: string;
  first: string;
  second: string;
  day: string;
  from: string;
  to: string;
  message?: string;
}

export interface ApiError {
  status: number;
  code: string;
  message: string;
  fieldErrors?: Record<string, string>;
  conflicts?: ScheduleConflict[];
  details?: Record<string, string | number | boolean>;
}
