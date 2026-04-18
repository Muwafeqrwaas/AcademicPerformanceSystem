import { createTheme } from '@mui/material/styles';

export const getTheme = (mode: 'light' | 'dark', direction: 'rtl' | 'ltr') => 
  createTheme({
    direction: direction,
    palette: {
      mode: mode,
      primary: {
        main: '#00695c', // Teal 800
        light: '#439889',
        dark: '#003d33',
      },
      secondary: {
        main: '#2e7d32', // Green 800
        light: '#60ad5e',
        dark: '#005005',
      },
      background: {
        default: mode === 'light' ? '#f5f7fa' : '#0a1929',
        paper: mode === 'light' ? '#ffffff' : '#132f4c',
      },
    },
    typography: {
      fontFamily: direction === 'rtl' 
        ? '"Cairo", "Roboto", "Helvetica", "Arial", sans-serif'
        : '"Inter", "Roboto", "Helvetica", "Arial", sans-serif',
      h1: { fontWeight: 700 },
      h2: { fontWeight: 700 },
      h3: { fontWeight: 600 },
    },
    shape: {
      borderRadius: 12,
    },
    components: {
      MuiButton: {
        styleOverrides: {
          root: {
            textTransform: 'none',
            borderRadius: 8,
            fontWeight: 600,
          },
        },
      },
      MuiCard: {
        styleOverrides: {
          root: {
            boxShadow: '0 4px 12px 0 rgba(0,0,0,0.05)',
          },
        },
      },
    },
  });
