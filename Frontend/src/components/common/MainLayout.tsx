import React, { useEffect, useState } from 'react';
import {
  Box,
  Drawer,
  AppBar,
  Toolbar,
  List,
  Typography,
  Divider,
  IconButton,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Avatar,
  Menu,
  MenuItem,
  useTheme,
  Badge,
  Popover,
  Button,
} from '@mui/material';
import {
  Menu as MenuIcon,
  Dashboard,
  People,
  Book,
  Assessment,
  Psychology,
  Logout,
  Language,
  Settings,
  Grade,
  AssignmentInd,
  School,
  Description,
  Notifications as NotificationsIcon,
} from '@mui/icons-material';
import { useTranslation } from 'react-i18next';
import { useNavigate, Outlet, useLocation } from 'react-router-dom';
import { logout, getCurrentUser } from '../../api/authService';
import { getNotifications, markNotificationRead, NotificationItem } from '../../api/notificationService';
import { getRole } from '../../utils/roles';

const drawerWidth = 272;

const MainLayout: React.FC = () => {
  const theme = useTheme();
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const user = getCurrentUser();
  const role = getRole();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [notifAnchor, setNotifAnchor] = useState<null | HTMLElement>(null);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  const isRtl = i18n.language === 'ar';
  const drawerAnchor = isRtl ? 'right' : 'left';

  const staff = role === 'Admin' || role === 'Teacher';

  useEffect(() => {
    getNotifications()
      .then(setNotifications)
      .catch(() => setNotifications([]));
  }, []);

  const unread = notifications.filter((n) => !n.isRead).length;

  const handleDrawerToggle = () => setMobileOpen(!mobileOpen);
  const handleMenu = (event: React.MouseEvent<HTMLElement>) => setAnchorEl(event.currentTarget);
  const handleClose = () => setAnchorEl(null);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const toggleLanguage = () => {
    i18n.changeLanguage(i18n.language === 'ar' ? 'en' : 'ar');
  };

  const menuItems: { text: string; icon: React.ReactNode; path: string; show: boolean }[] = [
    { text: t('dashboard'), icon: <Dashboard />, path: '/dashboard', show: true },
    { text: isRtl ? 'الطلاب' : 'Students', icon: <People />, path: '/students', show: staff },
    { text: isRtl ? 'المواد' : 'Courses', icon: <Book />, path: '/courses', show: true },
    { text: isRtl ? 'الدرجات' : 'Grades', icon: <Grade />, path: '/grades', show: staff },
    { text: isRtl ? 'التسجيل' : 'Enrollments', icon: <AssignmentInd />, path: '/enrollments', show: staff },
    { text: isRtl ? 'المعلمون' : 'Teachers', icon: <School />, path: '/teachers', show: staff },
    { text: isRtl ? 'التقارير' : 'Reports', icon: <Description />, path: '/reports', show: staff },
    { text: isRtl ? 'التحليلات' : 'Analytics', icon: <Assessment />, path: '/analytics', show: staff },
    {
      text: isRtl ? 'التوصيات الذكية' : 'AI Insights',
      icon: <Psychology />,
      path: '/ai-insights',
      show: staff || role === 'Student',
    },
    { text: isRtl ? 'الملف الشخصي' : 'Profile', icon: <Settings />, path: '/profile', show: true },
  ];

  const drawer = (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <Toolbar>
        <Typography variant="h6" noWrap component="div" color="primary" sx={{ fontWeight: 800 }}>
          {t('app_name')}
        </Typography>
      </Toolbar>
      <Divider />
      <List sx={{ flexGrow: 1, pt: 2 }}>
        {menuItems
          .filter((x) => x.show)
          .map((item) => (
            <ListItem key={item.path} disablePadding>
              <ListItemButton
                onClick={() => navigate(item.path)}
                selected={location.pathname === item.path || location.pathname.startsWith(item.path + '/')}
              >
                <ListItemIcon sx={{ color: 'primary.main', minWidth: 40 }}>{item.icon}</ListItemIcon>
                <ListItemText primary={item.text} slotProps={{ primary: { sx: { fontWeight: 500 } } }} />
              </ListItemButton>
            </ListItem>
          ))}
      </List>
      <Divider />
      <List>
        <ListItem disablePadding>
          <ListItemButton onClick={handleLogout} sx={{ color: 'error.main' }}>
            <ListItemIcon>
              <Logout color="error" />
            </ListItemIcon>
            <ListItemText primary={t('logout')} />
          </ListItemButton>
        </ListItem>
      </List>
    </Box>
  );

  return (
    <Box
      sx={{
        display: 'flex',
        width: '100%',
        maxWidth: '100vw',
        minHeight: '100vh',
        overflowX: 'hidden',
        bgcolor: 'background.default',
      }}
    >
      <Box
        component="nav"
        sx={{
          width: { xs: 0, sm: drawerWidth },
          flexShrink: 0,
          [theme.breakpoints.up('sm')]: {
            width: drawerWidth,
          },
        }}
      >
        <Drawer
          variant="temporary"
          anchor={drawerAnchor}
          open={mobileOpen}
          onClose={handleDrawerToggle}
          ModalProps={{ keepMounted: true }}
          sx={{
            display: { xs: 'block', sm: 'none' },
            '& .MuiDrawer-paper': {
              boxSizing: 'border-box',
              width: drawerWidth,
            },
          }}
        >
          {drawer}
        </Drawer>
        <Drawer
          variant="permanent"
          anchor={drawerAnchor}
          sx={{
            display: { xs: 'none', sm: 'block' },
            '& .MuiDrawer-paper': {
              boxSizing: 'border-box',
              width: drawerWidth,
              border: 'none',
            },
          }}
          open
        >
          {drawer}
        </Drawer>
      </Box>

      <Box
        sx={{
          flex: '1 1 0%',
          minWidth: 0,
          display: 'flex',
          flexDirection: 'column',
          minHeight: '100vh',
        }}
      >
        <AppBar
          position="fixed"
          elevation={0}
          sx={{
            zIndex: theme.zIndex.drawer + 1,
            width: {
              xs: '100%',
              sm: `calc(100% - ${drawerWidth}px)`,
            },
            ...(isRtl
              ? {
                  right: { xs: 0, sm: drawerWidth },
                  left: { xs: 0, sm: 0 },
                }
              : {
                  left: { xs: 0, sm: drawerWidth },
                  right: { xs: 0, sm: 0 },
                }),
            bgcolor: 'background.paper',
            color: 'text.primary',
            borderBottom: 1,
            borderColor: 'divider',
          }}
        >
          <Toolbar>
            <IconButton
              color="inherit"
              edge="start"
              onClick={handleDrawerToggle}
              sx={{ mr: 2, display: { sm: 'none' } }}
            >
              <MenuIcon />
            </IconButton>
            <Typography variant="body2" color="text.secondary" sx={{ display: { xs: 'none', md: 'block' } }}>
              {role ? `${isRtl ? 'الدور' : 'Role'}: ${role}` : ''}
            </Typography>
            <Box sx={{ flexGrow: 1 }} />
            <IconButton onClick={toggleLanguage} color="inherit" size="small">
              <Language />
            </IconButton>
            <IconButton
              color="inherit"
              size="small"
              sx={{ ml: 0.5 }}
              onClick={(e) => setNotifAnchor(e.currentTarget)}
            >
              <Badge badgeContent={unread} color="error" max={9}>
                <NotificationsIcon />
              </Badge>
            </IconButton>
            <IconButton onClick={handleMenu} color="inherit" size="small" sx={{ ml: 0.5 }}>
              <Avatar sx={{ width: 32, height: 32, bgcolor: 'primary.main', fontSize: '0.875rem' }}>
                {user?.fullName?.[0] || 'U'}
              </Avatar>
            </IconButton>
            <Popover
              open={Boolean(notifAnchor)}
              anchorEl={notifAnchor}
              onClose={() => setNotifAnchor(null)}
              anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
            >
              <Box sx={{ p: 2, width: 320, maxHeight: 360, overflow: 'auto' }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1 }}>
                  {isRtl ? 'الإشعارات' : 'Notifications'}
                </Typography>
                {notifications.length === 0 && (
                  <Typography variant="body2" color="text.secondary">
                    {isRtl ? 'لا يوجد' : 'None'}
                  </Typography>
                )}
                {notifications.map((n) => (
                  <Box
                    key={n.id}
                    sx={{
                      py: 1,
                      borderBottom: 1,
                      borderColor: 'divider',
                      opacity: n.isRead ? 0.7 : 1,
                    }}
                  >
                    <Typography variant="subtitle2">{n.title}</Typography>
                    <Typography variant="body2" color="text.secondary">
                      {n.message}
                    </Typography>
                    {!n.isRead && (
                      <Button
                        size="small"
                        onClick={async () => {
                          await markNotificationRead(n.id);
                          setNotifications((prev) => prev.map((x) => (x.id === n.id ? { ...x, isRead: true } : x)));
                        }}
                      >
                        {isRtl ? 'تعليم كمقروء' : 'Mark read'}
                      </Button>
                    )}
                  </Box>
                ))}
              </Box>
            </Popover>
            <Menu
              anchorEl={anchorEl}
              open={Boolean(anchorEl)}
              onClose={handleClose}
              transformOrigin={{ horizontal: 'right', vertical: 'top' }}
              anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
            >
              <MenuItem
                onClick={() => {
                  handleClose();
                  navigate('/profile');
                }}
              >
                <ListItemIcon>
                  <Settings fontSize="small" />
                </ListItemIcon>
                {isRtl ? 'الملف الشخصي' : 'Profile'}
              </MenuItem>
              <MenuItem onClick={handleLogout}>
                <ListItemIcon>
                  <Logout fontSize="small" color="error" />
                </ListItemIcon>
                <Typography color="error">{t('logout')}</Typography>
              </MenuItem>
            </Menu>
          </Toolbar>
        </AppBar>

        <Toolbar />

        <Box
          component="main"
          sx={{
            flex: '1 1 auto',
            width: '100%',
            maxWidth: '100%',
            p: { xs: 2, sm: 3 },
            overflow: 'auto',
          }}
        >
          <Outlet />
        </Box>
      </Box>
    </Box>
  );
};

export default MainLayout;
