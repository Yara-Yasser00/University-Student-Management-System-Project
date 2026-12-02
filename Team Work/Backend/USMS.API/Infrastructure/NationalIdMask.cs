namespace USMS.API.Infrastructure;

// The API never sends the real National ID (API file 9c): nine dots and the last four digits.
public static class NationalIdMask
{
    public static string Mask(string nationalId)
    {
        var last4 = nationalId.Length <= 4 ? nationalId : nationalId[^4..];
        return new string('•', 9) + last4;
    }
}
