export class PagedResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  last: boolean;

  static of<T>(data: T[], total: number, page: number, size: number): PagedResponse<T> {
    const res = new PagedResponse<T>();
    res.content = data;
    res.page = page;
    res.size = size;
    res.totalElements = total;
    res.totalPages = Math.ceil(total / size);
    res.last = page >= Math.ceil(total / size) - 1;
    return res;
  }
}
