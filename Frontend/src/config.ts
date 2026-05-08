/** Base URL for ASP.NET Web API (matches common local `dotnet run` profile). */
export const API_BASE =
  import.meta.env.VITE_API_BASE?.toString().replace(/\/$/, '') ?? 'http://localhost:5217';
