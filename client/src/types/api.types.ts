export interface ApiResponse<T = unknown> {
  success: boolean;
  message: string;
  data:    T;
  meta?:   PageMeta;
}

export interface ApiError {
  success: false;
  error: {
    code:     string;
    message:  string;
    details?: unknown;
  };
}

export interface PageMeta {
  total:      number;
  page:       number;
  limit:      number;
  totalPages: number;
}
