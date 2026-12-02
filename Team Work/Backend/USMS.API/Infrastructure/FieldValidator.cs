namespace USMS.API.Infrastructure;

// Collects field errors and throws one 400 validation_error with all of them.
// Text values are trimmed; a blank optional value becomes null.
public class FieldValidator
{
    public Dictionary<string, string> Errors { get; } = new();

    public bool HasErrors => Errors.Count > 0;

    public void Add(string field, string message) => Errors.TryAdd(field, message);

    public string? Required(string? value, string field, string requiredMessage, int maxLength)
    {
        var v = value?.Trim();
        if (string.IsNullOrEmpty(v))
        {
            Add(field, requiredMessage);
            return null;
        }
        if (v.Length > maxLength) Add(field, $"At most {maxLength} characters.");
        return v;
    }

    public string? Optional(string? value, string field, int maxLength)
    {
        var v = value?.Trim();
        if (string.IsNullOrEmpty(v)) return null;
        if (v.Length > maxLength) Add(field, $"At most {maxLength} characters.");
        return v;
    }

    public void ThrowIfAny()
    {
        if (HasErrors) throw ApiException.Validation(Errors);
    }
}
