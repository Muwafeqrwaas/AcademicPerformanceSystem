namespace APS.Infrastructure.Services;

/// <summary>
/// Generates deterministic, human-like names per CSV row (UCI has no name column).
/// Names are Arabic; the same row index + sex always yields the same name.
/// </summary>
public static class RealisticStudentNameGenerator
{
    private static readonly string[] MaleFirst =
    {
        "محمد", "أحمد", "علي", "خالد", "يوسف", "عمر", "سعد", "طارق", "باسم", "رامي",
        "كريم", "نادر", "فادي", "وليد", "هشام", "زياد", "مروان", "سامر", "لؤي", "عادل",
        "حسام", "إياد", "معن", "ياسر", "بدر", "جمال", "صهيب", "تيم", "أنس", "مالك"
    };

    private static readonly string[] FemaleFirst =
    {
        "فاطمة", "مريم", "سارة", "نور", "لينا", "رنا", "ليان", "تالا", "ميس", "هبة",
        "دانة", "سلمى", "ريم", "غادة", "لمى", "رشا", "سمر", "نادين", "يارا", "لارا",
        "تقى", "شهد", "آية", "جنى", "ميرا", "ليلى", "كارمن", "روان", "ديمة", "هند"
    };

    private static readonly string[] LastNames =
    {
        "العلي", "الحسن", "إبراهيم", "محمود", "الخطيب", "النجار", "الأسعد", "الخالدي",
        "العمري", "السيد", "الحمصي", "الدمشقي", "الحلبي", "الرفاعي", "القاسم", "الزين",
        "العابد", "المنصور", "الفاروق", "الهادي", "الكردي", "الشامي", "العطار", "الحكيم",
        "النجم", "البرغوثي", "السعدي", "المرعي", "الغنام", "الطويل"
    };

    public static (string FirstName, string LastName, string FullName) ForRow(int csvRowIndex, string sex)
    {
        var male = sex.Equals("M", StringComparison.OrdinalIgnoreCase);
        var firstPool = male ? MaleFirst : FemaleFirst;
        var seed = unchecked(csvRowIndex * 486187739 + (male ? 1009 : 3001));
        if (seed == int.MinValue) seed = 1;
        var a = Math.Abs(seed);
        var first = firstPool[a % firstPool.Length];
        var last = LastNames[(a / firstPool.Length) % LastNames.Length];
        return (first, last, $"{first} {last}");
    }
}
