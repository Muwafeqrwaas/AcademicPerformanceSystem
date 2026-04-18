/** Base URL for ASP.NET Web API (see Backend launchSettings https profile). */
export const API_BASE =
  import.meta.env.VITE_API_BASE?.toString().replace(/\/$/, '') ?? 'https://localhost:7058';
