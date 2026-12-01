import React, { useContext, useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import Cookies from "js-cookie";
import axios from "axios";
import {
  AppBar,
  Toolbar,
  Box,
  Typography,
  Button,
  IconButton,
  Avatar,
  Menu,
  MenuItem,
  Popover,
  Chip,
  Badge,
  Divider,
  ListItemIcon,
  ListItemText,
  Tooltip,
} from "@mui/material";
import DescriptionIcon from "@mui/icons-material/Description";
import TaskAltIcon from "@mui/icons-material/TaskAlt";
import FolderSharedIcon from "@mui/icons-material/FolderShared";
import CloudUploadIcon from "@mui/icons-material/CloudUpload";
import AdminPanelSettingsIcon from "@mui/icons-material/AdminPanelSettings";
import PeopleIcon from "@mui/icons-material/People";
import ApartmentIcon from "@mui/icons-material/Apartment";
import ReceiptLongIcon from "@mui/icons-material/ReceiptLong";
import KeyboardArrowDownIcon from "@mui/icons-material/KeyboardArrowDown";
import PersonOutlineIcon from "@mui/icons-material/PersonOutline";
import LogoutIcon from "@mui/icons-material/Logout";
import LayersIcon from "@mui/icons-material/Layers";
import NotificationsIcon from "@mui/icons-material/Notifications";
import AlternateEmailIcon from "@mui/icons-material/AlternateEmail";
import AssignmentIndIcon from "@mui/icons-material/AssignmentInd";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import CancelOutlinedIcon from "@mui/icons-material/CancelOutlined";
import StickyNote2OutlinedIcon from "@mui/icons-material/StickyNote2Outlined";
import DoneAllIcon from "@mui/icons-material/DoneAll";

import AuthContext from "../Context";
import { baseURL } from "../baseURL";

const NavBar = () => {
  const { isAuthenticated, user } = useContext(AuthContext);
  const location = useLocation();
  const navigate = useNavigate();

  const [anchorUser, setAnchorUser] = useState(null);
  const [anchorAdmin, setAnchorAdmin] = useState(null);
  const [pendingApprovalCount, setPendingApprovalCount] = useState(0);

  // In-App Notification Center State
  const [anchorNotifications, setAnchorNotifications] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [unreadNotificationCount, setUnreadNotificationCount] = useState(0);

  const isAdmin =
    user?.role === "ADMIN" ||
    user?.role === "ORG_ADMIN" ||
    user?.IS_ADMIN === 1 ||
    user?.IS_ADMIN === true ||
    user?.ROLE === 1;

  // Fetch in-app notifications
  const fetchNotifications = async () => {
    if (!isAuthenticated) return;
    try {
      const res = await axios.get(`${baseURL}/notifications?limit=30`, {
        withCredentials: true,
      });
      const data = res.data?.data;
      if (data) {
        setNotifications(data.notifications || []);
        setUnreadNotificationCount(data.unreadCount || 0);
      }
    } catch (err) {
      // Silently handle if unauthenticated or network error
    }
  };

  // Poll notifications periodically (every 15 seconds) & on route change
  useEffect(() => {
    let isCancelled = false;
    if (!isAuthenticated) return;

    fetchNotifications();

    const interval = setInterval(() => {
      if (!isCancelled) {
        fetchNotifications();
      }
    }, 15000);

    return () => {
      isCancelled = true;
      clearInterval(interval);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, location.pathname]);

  const handleOpenNotifications = (event) => {
    setAnchorNotifications(event.currentTarget);
    fetchNotifications();
  };

  const handleCloseNotifications = () => {
    setAnchorNotifications(null);
  };

  const handleMarkAllNotificationsAsRead = async () => {
    try {
      await axios.patch(
        `${baseURL}/notifications/read-all`,
        {},
        { withCredentials: true }
      );
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadNotificationCount(0);
    } catch (err) {
      console.error("Failed to mark all notifications as read:", err);
    }
  };

  const handleNotificationClick = async (notif) => {
    if (!notif.isRead) {
      try {
        await axios.patch(
          `${baseURL}/notifications/${notif.id}/read`,
          {},
          { withCredentials: true }
        );
        setNotifications((prev) =>
          prev.map((n) => (n.id === notif.id ? { ...n, isRead: true } : n))
        );
        setUnreadNotificationCount((prev) => Math.max(0, prev - 1));
      } catch (err) {
        console.error("Failed to mark notification as read:", err);
      }
    }
    handleCloseNotifications();
    if (notif.fileId) {
      navigate(`/viewpdf/${notif.fileId}`);
    }
  };

  const formatRelativeTime = (dateString) => {
    if (!dateString) return "";
    const now = new Date();
    const past = new Date(dateString);
    const diffMs = now - past;
    const diffSecs = Math.floor(diffMs / 1000);
    const diffMins = Math.floor(diffSecs / 60);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffSecs < 45) return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays === 1) return "Yesterday";
    if (diffDays < 7) return `${diffDays}d ago`;
    return past.toLocaleDateString(undefined, { month: "short", day: "numeric" });
  };

  const getNotificationIconConfig = (type) => {
    switch (type) {
      case "MENTION":
        return {
          icon: <AlternateEmailIcon sx={{ fontSize: 17 }} />,
          bg: "#eff6ff",
          color: "#2563eb",
          border: "#bfdbfe",
        };
      case "SIGNED":
        return {
          icon: <CheckCircleOutlineIcon sx={{ fontSize: 17 }} />,
          bg: "#f0fdf4",
          color: "#16a34a",
          border: "#bbf7d0",
        };
      case "NOTE_ADDED":
        return {
          icon: <StickyNote2OutlinedIcon sx={{ fontSize: 17 }} />,
          bg: "#fffbeb",
          color: "#d97706",
          border: "#fde68a",
        };
      case "DECLINED":
        return {
          icon: <CancelOutlinedIcon sx={{ fontSize: 17 }} />,
          bg: "#fef2f2",
          color: "#dc2626",
          border: "#fecaca",
        };
      case "ASSIGNED":
        return {
          icon: <AssignmentIndIcon sx={{ fontSize: 17 }} />,
          bg: "#f5f3ff",
          color: "#7c3aed",
          border: "#ddd6fe",
        };
      default:
        return {
          icon: <NotificationsIcon sx={{ fontSize: 17 }} />,
          bg: "#f1f5f9",
          color: "#475569",
          border: "#cbd5e1",
        };
    }
  };

  // Fetch pending signature count for the current user
  useEffect(() => {
    let isCancelled = false;
    const fetchPendingCount = async () => {
      if (!isAuthenticated) return;
      try {
        const res = await axios.get(`${baseURL}/files/unsignedfiles`, {
          withCredentials: true,
        });
        const items = res.data?.data || res.data?.recordsets?.[0] || res.data || [];
        if (!isCancelled && Array.isArray(items)) {
          setPendingApprovalCount(items.length);
        }
      } catch (err) {
        // Silently handle if not logged in or endpoint fails
      }
    };

    fetchPendingCount();
    return () => {
      isCancelled = true;
    };
  }, [isAuthenticated, location.pathname]);

  const handleOpenUserMenu = (event) => setAnchorUser(event.currentTarget);
  const handleCloseUserMenu = () => setAnchorUser(null);

  const handleOpenAdminMenu = (event) => setAnchorAdmin(event.currentTarget);
  const handleCloseAdminMenu = () => setAnchorAdmin(null);

  const handleLogout = async () => {
    try {
      await axios.post(`${baseURL}/users/logout`, {}, { withCredentials: true });
    } catch (err) {
      console.error("Logout request failed:", err);
    }
    Cookies.remove("token");
    localStorage.removeItem("isAuthenticated");
    localStorage.removeItem("user");
    handleCloseUserMenu();
    window.location.href = "/login";
  };

  const isActive = (path) => location.pathname === path;

  const getUserInitials = () => {
    if (user?.firstName) {
      return `${user.firstName[0]}${user?.lastName?.[0] || ""}`.toUpperCase();
    }
    if (user?.FIRST_NAME) {
      return `${user.FIRST_NAME[0]}${user?.LAST_NAME?.[0] || ""}`.toUpperCase();
    }
    return "U";
  };

  const getUserFullName = () => {
    if (user?.firstName) {
      return `${user.firstName} ${user?.lastName || ""}`.trim();
    }
    if (user?.FIRST_NAME) {
      return `${user.FIRST_NAME} ${user?.LAST_NAME || ""}`.trim();
    }
    return user?.email || "User";
  };

  const getUserRole = () => {
    if (isAdmin) return "Admin";
    if (user?.role === "MANAGER" || user?.ROLE === 2) return "Manager";
    return "Member";
  };

  return (
    <AppBar
      position="sticky"
      sx={{
        backgroundColor: "#0f172a", // Deep slate
        borderBottom: "1px solid rgba(255, 255, 255, 0.08)",
        boxShadow: "0 2px 8px rgba(0, 0, 0, 0.2)",
        zIndex: (theme) => theme.zIndex.drawer + 1,
      }}
    >
      <Toolbar sx={{ height: 64, px: { xs: 2, md: 3 }, justifyContent: "space-between" }}>
        {/* BRAND LOGO */}
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
          <Box
            component={Link}
            to="/"
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 1.2,
              textDecoration: "none",
            }}
          >
            <Box
              sx={{
                width: 34,
                height: 34,
                borderRadius: "8px",
                background: "linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#ffffff",
                boxShadow: "0 2px 6px rgba(37, 99, 235, 0.4)",
              }}
            >
              <LayersIcon sx={{ fontSize: 20 }} />
            </Box>
            <Box>
              <Typography
                variant="h6"
                sx={{
                  fontWeight: 800,
                  fontSize: "1.125rem",
                  letterSpacing: "-0.02em",
                  color: "#ffffff",
                  lineHeight: 1.1,
                }}
              >
                Doc-Ladder
              </Typography>
              <Typography
                variant="caption"
                sx={{
                  fontSize: "10px",
                  fontWeight: 600,
                  color: "#94a3b8",
                  letterSpacing: "0.04em",
                  textTransform: "uppercase",
                }}
              >
                Enterprise DMS
              </Typography>
            </Box>
          </Box>
        </Box>

        {/* CENTER NAVIGATION LINKS (AUTHENTICATED) */}
        {isAuthenticated && (
          <Box sx={{ display: { xs: "none", md: "flex" }, alignItems: "center", gap: 0.8 }}>
            <Button
              component={Link}
              to="/files"
              startIcon={<DescriptionIcon sx={{ fontSize: 18 }} />}
              sx={{
                color: isActive("/files") ? "#ffffff" : "#94a3b8",
                backgroundColor: isActive("/files") ? "rgba(255, 255, 255, 0.1)" : "transparent",
                fontWeight: 600,
                fontSize: "0.875rem",
                px: 1.5,
                borderRadius: "6px",
                "&:hover": {
                  color: "#ffffff",
                  backgroundColor: "rgba(255, 255, 255, 0.08)",
                },
              }}
            >
              My Files
            </Button>

            <Button
              component={Link}
              to="/signfiles"
              startIcon={
                <Badge
                  badgeContent={pendingApprovalCount}
                  color="warning"
                  sx={{ "& .MuiBadge-badge": { fontSize: "10px", height: 16, minWidth: 16 } }}
                >
                  <TaskAltIcon sx={{ fontSize: 18 }} />
                </Badge>
              }
              sx={{
                color: isActive("/signfiles") ? "#ffffff" : "#94a3b8",
                backgroundColor: isActive("/signfiles") ? "rgba(255, 255, 255, 0.1)" : "transparent",
                fontWeight: 600,
                fontSize: "0.875rem",
                px: 1.5,
                borderRadius: "6px",
                "&:hover": {
                  color: "#ffffff",
                  backgroundColor: "rgba(255, 255, 255, 0.08)",
                },
              }}
            >
              Approvals
            </Button>

            <Button
              component={Link}
              to="/allfiles"
              startIcon={<FolderSharedIcon sx={{ fontSize: 18 }} />}
              sx={{
                color: isActive("/allfiles") ? "#ffffff" : "#94a3b8",
                backgroundColor: isActive("/allfiles") ? "rgba(255, 255, 255, 0.1)" : "transparent",
                fontWeight: 600,
                fontSize: "0.875rem",
                px: 1.5,
                borderRadius: "6px",
                "&:hover": {
                  color: "#ffffff",
                  backgroundColor: "rgba(255, 255, 255, 0.08)",
                },
              }}
            >
              Departments
            </Button>

            {/* ADMIN HUB DROPDOWN */}
            {isAdmin && (
              <>
                <Button
                  onClick={handleOpenAdminMenu}
                  startIcon={<AdminPanelSettingsIcon sx={{ fontSize: 18 }} />}
                  endIcon={<KeyboardArrowDownIcon sx={{ fontSize: 16 }} />}
                  sx={{
                    color: Boolean(anchorAdmin) ? "#ffffff" : "#94a3b8",
                    backgroundColor: Boolean(anchorAdmin) ? "rgba(255, 255, 255, 0.1)" : "transparent",
                    fontWeight: 600,
                    fontSize: "0.875rem",
                    px: 1.5,
                    borderRadius: "6px",
                    "&:hover": {
                      color: "#ffffff",
                      backgroundColor: "rgba(255, 255, 255, 0.08)",
                    },
                  }}
                >
                  Admin Center
                </Button>
                <Menu
                  anchorEl={anchorAdmin}
                  open={Boolean(anchorAdmin)}
                  onClose={handleCloseAdminMenu}
                  PaperProps={{
                    sx: {
                      width: 200,
                      mt: 1,
                      borderRadius: 2,
                      boxShadow: "0 8px 24px rgba(0,0,0,0.18)",
                      border: "1px solid #e2e8f0",
                    },
                  }}
                >
                  <MenuItem
                    component={Link}
                    to="/allemployees"
                    onClick={handleCloseAdminMenu}
                  >
                    <ListItemIcon>
                      <PeopleIcon fontSize="small" />
                    </ListItemIcon>
                    <ListItemText primary="All Employees" />
                  </MenuItem>
                  <MenuItem
                    component={Link}
                    to="/departments"
                    onClick={handleCloseAdminMenu}
                  >
                    <ListItemIcon>
                      <ApartmentIcon fontSize="small" />
                    </ListItemIcon>
                    <ListItemText primary="Departments" />
                  </MenuItem>
                  <MenuItem
                    component={Link}
                    to="/vouchers"
                    onClick={handleCloseAdminMenu}
                  >
                    <ListItemIcon>
                      <ReceiptLongIcon fontSize="small" />
                    </ListItemIcon>
                    <ListItemText primary="Voucher Types" />
                  </MenuItem>
                </Menu>
              </>
            )}

            <Button
              component={Link}
              to="/upload"
              variant="contained"
              size="small"
              startIcon={<CloudUploadIcon sx={{ fontSize: 18 }} />}
              sx={{
                ml: 1,
                backgroundColor: "#2563eb",
                fontWeight: 600,
                fontSize: "0.875rem",
                px: 2,
                borderRadius: "6px",
                "&:hover": {
                  backgroundColor: "#1d4ed8",
                },
              }}
            >
              Upload
            </Button>
          </Box>
        )}

        {/* RIGHT AREA: USER PROFILE OR LOGIN */}
        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          {isAuthenticated ? (
            <>
              {/* NOTIFICATION BELL ICON */}
              <Tooltip title="Notifications">
                <IconButton
                  onClick={handleOpenNotifications}
                  sx={{
                    color: Boolean(anchorNotifications) || unreadNotificationCount > 0 ? "#ffffff" : "#94a3b8",
                    backgroundColor: Boolean(anchorNotifications)
                      ? "rgba(255, 255, 255, 0.15)"
                      : "rgba(255, 255, 255, 0.05)",
                    p: 0.9,
                    borderRadius: "10px",
                    transition: "all 0.15s ease",
                    "&:hover": {
                      backgroundColor: "rgba(255, 255, 255, 0.12)",
                      color: "#ffffff",
                    },
                  }}
                >
                  <Badge
                    badgeContent={unreadNotificationCount}
                    color="error"
                    max={99}
                    sx={{
                      "& .MuiBadge-badge": {
                        fontSize: "10px",
                        height: 18,
                        minWidth: 18,
                        fontWeight: 700,
                      },
                    }}
                  >
                    <NotificationsIcon sx={{ fontSize: 20 }} />
                  </Badge>
                </IconButton>
              </Tooltip>

              {/* NOTIFICATIONS POPOVER */}
              <Popover
                anchorEl={anchorNotifications}
                open={Boolean(anchorNotifications)}
                onClose={handleCloseNotifications}
                anchorOrigin={{
                  vertical: "bottom",
                  horizontal: "right",
                }}
                transformOrigin={{
                  vertical: "top",
                  horizontal: "right",
                }}
                PaperProps={{
                  sx: {
                    width: 380,
                    maxWidth: "92vw",
                    maxHeight: 480,
                    mt: 1.2,
                    borderRadius: 2.5,
                    boxShadow: "0 10px 30px rgba(0,0,0,0.18)",
                    border: "1px solid #e2e8f0",
                    display: "flex",
                    flexDirection: "column",
                  },
                }}
              >
                {/* Header */}
                <Box
                  sx={{
                    p: 1.8,
                    pb: 1.4,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    borderBottom: "1px solid #f1f5f9",
                  }}
                >
                  <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                    <Typography variant="subtitle2" sx={{ fontWeight: 700, fontSize: "0.95rem" }}>
                      Notifications
                    </Typography>
                    {unreadNotificationCount > 0 && (
                      <Chip
                        label={`${unreadNotificationCount} new`}
                        size="small"
                        color="primary"
                        sx={{ height: 20, fontSize: "11px", fontWeight: 700 }}
                      />
                    )}
                  </Box>
                  {unreadNotificationCount > 0 && (
                    <Button
                      size="small"
                      startIcon={<DoneAllIcon sx={{ fontSize: 14 }} />}
                      onClick={handleMarkAllNotificationsAsRead}
                      sx={{
                        fontSize: "11px",
                        textTransform: "none",
                        fontWeight: 600,
                        color: "#2563eb",
                        p: 0.5,
                      }}
                    >
                      Mark all as read
                    </Button>
                  )}
                </Box>

                {/* Notification Items List */}
                <Box sx={{ flex: 1, overflowY: "auto", p: 0.8 }}>
                  {notifications.length === 0 ? (
                    <Box sx={{ py: 5, textAlign: "center", px: 2 }}>
                      <NotificationsIcon sx={{ fontSize: 36, color: "#cbd5e1", mb: 1 }} />
                      <Typography variant="body2" fontWeight={600} color="#64748b">
                        No notifications yet
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        You're all caught up! New document actions and mentions will appear here.
                      </Typography>
                    </Box>
                  ) : (
                    notifications.map((item) => {
                      const cfg = getNotificationIconConfig(item.type);
                      return (
                        <Box
                          key={item.id}
                          onClick={() => handleNotificationClick(item)}
                          sx={{
                            display: "flex",
                            alignItems: "flex-start",
                            gap: 1.5,
                            p: 1.2,
                            borderRadius: 1.5,
                            cursor: "pointer",
                            backgroundColor: item.isRead ? "transparent" : "#f8fafc",
                            border: item.isRead ? "1px solid transparent" : "1px solid #e2e8f0",
                            mb: 0.5,
                            transition: "all 0.15s ease",
                            "&:hover": {
                              backgroundColor: item.isRead ? "#f8fafc" : "#f1f5f9",
                            },
                          }}
                        >
                          {/* Type Icon Badge */}
                          <Box
                            sx={{
                              width: 32,
                              height: 32,
                              borderRadius: "8px",
                              backgroundColor: cfg.bg,
                              color: cfg.color,
                              border: `1px solid ${cfg.border}`,
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              flexShrink: 0,
                              mt: 0.2,
                            }}
                          >
                            {cfg.icon}
                          </Box>

                          {/* Content */}
                          <Box sx={{ flex: 1, minWidth: 0 }}>
                            <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 0.5 }}>
                              <Typography
                                variant="caption"
                                sx={{
                                  fontWeight: item.isRead ? 600 : 700,
                                  color: item.isRead ? "#334155" : "#0f172a",
                                  lineHeight: 1.2,
                                  display: "-webkit-box",
                                  WebkitLineClamp: 1,
                                  WebkitBoxOrient: "vertical",
                                  overflow: "hidden",
                                }}
                              >
                                {item.title}
                              </Typography>
                              <Typography variant="caption" sx={{ color: "#94a3b8", fontSize: "10px", flexShrink: 0 }}>
                                {formatRelativeTime(item.createdAt)}
                              </Typography>
                            </Box>

                            <Typography
                              variant="body2"
                              sx={{
                                fontSize: "12px",
                                color: item.isRead ? "#64748b" : "#1e293b",
                                mt: 0.3,
                                display: "-webkit-box",
                                WebkitLineClamp: 2,
                                WebkitBoxOrient: "vertical",
                                overflow: "hidden",
                                wordBreak: "break-word",
                              }}
                            >
                              {item.message}
                            </Typography>
                          </Box>

                          {/* Unread Indicator Dot */}
                          {!item.isRead && (
                            <Box
                              sx={{
                                width: 8,
                                height: 8,
                                borderRadius: "50%",
                                backgroundColor: "#2563eb",
                                flexShrink: 0,
                                mt: 1,
                              }}
                            />
                          )}
                        </Box>
                      );
                    })
                  )}
                </Box>
              </Popover>

              <Box
                onClick={handleOpenUserMenu}
                sx={{
                  display: "flex",
                  alignItems: "center",
                  gap: 1.2,
                  p: 0.6,
                  pr: 1.2,
                  borderRadius: "20px",
                  cursor: "pointer",
                  backgroundColor: Boolean(anchorUser) ? "rgba(255, 255, 255, 0.1)" : "rgba(255, 255, 255, 0.05)",
                  transition: "all 0.15s ease",
                  "&:hover": {
                    backgroundColor: "rgba(255, 255, 255, 0.12)",
                  },
                }}
              >
                <Avatar
                  sx={{
                    width: 32,
                    height: 32,
                    fontSize: "0.875rem",
                    fontWeight: 700,
                    backgroundColor: "#3b82f6",
                    color: "#ffffff",
                  }}
                >
                  {getUserInitials()}
                </Avatar>
                <Box sx={{ display: { xs: "none", sm: "block" }, textAlign: "left" }}>
                  <Typography variant="body2" sx={{ color: "#ffffff", fontWeight: 600, lineHeight: 1.1 }}>
                    {getUserFullName()}
                  </Typography>
                  <Typography variant="caption" sx={{ color: "#94a3b8", fontSize: "11px" }}>
                    {getUserRole()}
                  </Typography>
                </Box>
                <KeyboardArrowDownIcon sx={{ color: "#94a3b8", fontSize: 18 }} />
              </Box>

              {/* USER PROFILE DROPDOWN */}
              <Menu
                anchorEl={anchorUser}
                open={Boolean(anchorUser)}
                onClose={handleCloseUserMenu}
                PaperProps={{
                  sx: {
                    width: 220,
                    mt: 1.2,
                    borderRadius: 2,
                    boxShadow: "0 8px 24px rgba(0,0,0,0.18)",
                    border: "1px solid #e2e8f0",
                  },
                }}
              >
                <Box sx={{ px: 2, py: 1.5 }}>
                  <Typography variant="subtitle2" fontWeight={700}>
                    {getUserFullName()}
                  </Typography>
                  <Typography variant="caption" color="text.secondary" display="block">
                    {user?.email}
                  </Typography>
                  <Chip
                    label={getUserRole()}
                    size="small"
                    color={isAdmin ? "primary" : "default"}
                    sx={{ height: 18, fontSize: "10px", fontWeight: 700, mt: 0.8 }}
                  />
                </Box>
                <Divider />
                <MenuItem component={Link} to="/profile" onClick={handleCloseUserMenu}>
                  <ListItemIcon>
                    <PersonOutlineIcon fontSize="small" />
                  </ListItemIcon>
                  <ListItemText primary="My Profile" />
                </MenuItem>
                <MenuItem component={Link} to="/files" onClick={handleCloseUserMenu}>
                  <ListItemIcon>
                    <DescriptionIcon fontSize="small" />
                  </ListItemIcon>
                  <ListItemText primary="My Documents" />
                </MenuItem>
                <Divider />
                <MenuItem onClick={handleLogout} sx={{ color: "error.main" }}>
                  <ListItemIcon sx={{ color: "error.main" }}>
                    <LogoutIcon fontSize="small" />
                  </ListItemIcon>
                  <ListItemText primary="Sign Out" />
                </MenuItem>
              </Menu>
            </>
          ) : (
            <Box sx={{ display: "flex", gap: 1 }}>
              <Button
                component={Link}
                to="/login"
                sx={{ color: "#ffffff", fontWeight: 600, textTransform: "none" }}
              >
                Sign In
              </Button>
              <Button
                component={Link}
                to="/signup"
                variant="contained"
                sx={{
                  backgroundColor: "#2563eb",
                  fontWeight: 600,
                  textTransform: "none",
                  "&:hover": { backgroundColor: "#1d4ed8" },
                }}
              >
                Sign Up
              </Button>
            </Box>
          )}
        </Box>
      </Toolbar>
    </AppBar>
  );
};

export default NavBar;
