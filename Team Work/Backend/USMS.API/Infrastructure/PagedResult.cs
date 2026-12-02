namespace USMS.API.Infrastructure;

// The list envelope of section 1: { items, page, pageSize, totalCount }.
public class PagedResult<T>
{
    public IReadOnlyList<T> Items { get; set; } = Array.Empty<T>();
    public int Page { get; set; }
    public int PageSize { get; set; }
    public int TotalCount { get; set; }
}

public static class Paging
{
    public const int DefaultPageSize = 10;
    public const int MaxPageSize = 200; // admin lists send pageSize=200 (9n)

    public static (int Page, int PageSize) Normalize(int? page, int? pageSize)
    {
        var p = page is null or < 1 ? 1 : page.Value;
        var s = pageSize is null or < 1 ? DefaultPageSize : Math.Min(pageSize.Value, MaxPageSize);
        return (p, s);
    }
}
