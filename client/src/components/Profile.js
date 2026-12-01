import React, { useContext } from "react";
import {
  Box,
  Card,
  Avatar,
  Grid,
  Typography,
  Chip,
  Divider,
  Button,
} from "@mui/material";
import PersonIcon from "@mui/icons-material/Person";
import EmailIcon from "@mui/icons-material/Email";
import ApartmentIcon from "@mui/icons-material/Apartment";
import SupervisorAccountIcon from "@mui/icons-material/SupervisorAccount";
import BadgeIcon from "@mui/icons-material/Badge";
import HomeIcon from "@mui/icons-material/Home";
import WcIcon from "@mui/icons-material/Wc";
import EditIcon from "@mui/icons-material/Edit";
import { useNavigate } from "react-router-dom";
import AuthContext from "../Context";

const Profile = ({ data }) => {
  const navigate = useNavigate();
  const { user } = useContext(AuthContext);

  if (!data) {
    return (
      <Card sx={{ p: 4, textAlign: "center", borderRadius: 3 }}>
        <Typography color="text.secondary">No profile data available.</Typography>
      </Card>
    );
  }

  const firstName = data.FIRST_NAME || data.firstName || "";
  const lastName = data.LAST_NAME || data.lastName || "";
  const fullName = `${firstName} ${lastName}`.trim() || "User Profile";
  const email = data.EMAIL || data.email || "—";
  const department = data.DEPARTMENT_NAME || data.departmentName || "Not Assigned";
  const manager = data.MANAGER_NAME || data.managerName || "None";
  const designation = data.DESIGNATION || data.designation || "Team Member";
  const gender = data.GENDER || data.gender || "—";
  const address = data.ADDRESS || data.address || "—";
  const role = data.ROLE || data.role || user?.role || "EMPLOYEE";

  const firstLetter = firstName ? firstName.charAt(0).toUpperCase() : "U";

  const isAdmin =
    user?.role === "ADMIN" ||
    user?.role === "ORG_ADMIN" ||
    user?.IS_ADMIN === true ||
    user?.IS_ADMIN === 1 ||
    user?.ROLE === 1;

  const currentUserId = user?.id || user?.EMPLOYEE_ID;

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 3 }}>
      {/* HEADER CARD */}
      <Card
        sx={{
          p: 3.5,
          borderRadius: 3,
          boxShadow: "0 2px 8px rgba(0,0,0,0.06)",
          border: "1px solid #e2e8f0",
          backgroundColor: "#ffffff",
        }}
      >
        <Box
          sx={{
            display: "flex",
            flexDirection: { xs: "column", sm: "row" },
            alignItems: { xs: "center", sm: "center" },
            justifyContent: "space-between",
            gap: 2.5,
          }}
        >
          <Box sx={{ display: "flex", alignItems: "center", gap: 2.5 }}>
            <Avatar
              sx={{
                width: 72,
                height: 72,
                fontSize: "1.75rem",
                fontWeight: 800,
                background: "linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)",
                color: "#ffffff",
                boxShadow: "0 4px 12px rgba(37, 99, 235, 0.3)",
              }}
            >
              {firstLetter}
            </Avatar>
            <Box sx={{ textAlign: { xs: "center", sm: "left" } }}>
              <Box sx={{ display: "flex", alignItems: "center", gap: 1, flexWrap: "wrap" }}>
                <Typography variant="h5" fontWeight={800} color="#0f172a">
                  {fullName}
                </Typography>
                <Chip
                  label={isAdmin ? "Admin" : role === "MANAGER" ? "Manager" : "Employee"}
                  size="small"
                  color={isAdmin ? "primary" : "default"}
                  sx={{ height: 22, fontSize: "11px", fontWeight: 700 }}
                />
              </Box>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.3 }}>
                {email}
              </Typography>
            </Box>
          </Box>

          {isAdmin && currentUserId && (
            <Button
              variant="outlined"
              size="small"
              startIcon={<EditIcon />}
              onClick={() => navigate(`/edit-employee/${currentUserId}`)}
              sx={{ fontWeight: 600, textTransform: "none", borderRadius: 2 }}
            >
              Edit Details
            </Button>
          )}
        </Box>
      </Card>

      {/* DETAILS GRID */}
      <Grid container spacing={3}>
        {/* PERSONAL DETAILS */}
        <Grid item xs={12} md={6}>
          <Card
            sx={{
              p: 3,
              borderRadius: 3,
              height: "100%",
              boxShadow: "0 2px 8px rgba(0,0,0,0.06)",
              border: "1px solid #e2e8f0",
            }}
          >
            <Typography variant="subtitle1" fontWeight={700} color="#0f172a" sx={{ mb: 2 }}>
              Personal Details
            </Typography>
            <Divider sx={{ mb: 2.5 }} />

            <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
              <Box sx={{ display: "flex", alignItems: "flex-start", gap: 1.5 }}>
                <PersonIcon sx={{ color: "#64748b", fontSize: 20, mt: 0.3 }} />
                <Box>
                  <Typography variant="caption" color="text.secondary" display="block">
                    Full Name
                  </Typography>
                  <Typography variant="body2" fontWeight={600} color="#1e293b">
                    {fullName}
                  </Typography>
                </Box>
              </Box>

              <Box sx={{ display: "flex", alignItems: "flex-start", gap: 1.5 }}>
                <EmailIcon sx={{ color: "#64748b", fontSize: 20, mt: 0.3 }} />
                <Box>
                  <Typography variant="caption" color="text.secondary" display="block">
                    Email Address
                  </Typography>
                  <Typography variant="body2" fontWeight={600} color="#1e293b">
                    {email}
                  </Typography>
                </Box>
              </Box>

              <Box sx={{ display: "flex", alignItems: "flex-start", gap: 1.5 }}>
                <WcIcon sx={{ color: "#64748b", fontSize: 20, mt: 0.3 }} />
                <Box>
                  <Typography variant="caption" color="text.secondary" display="block">
                    Gender
                  </Typography>
                  <Typography variant="body2" fontWeight={600} color="#1e293b">
                    {gender}
                  </Typography>
                </Box>
              </Box>

              <Box sx={{ display: "flex", alignItems: "flex-start", gap: 1.5 }}>
                <HomeIcon sx={{ color: "#64748b", fontSize: 20, mt: 0.3 }} />
                <Box>
                  <Typography variant="caption" color="text.secondary" display="block">
                    Address
                  </Typography>
                  <Typography variant="body2" fontWeight={600} color="#1e293b">
                    {address}
                  </Typography>
                </Box>
              </Box>
            </Box>
          </Card>
        </Grid>

        {/* WORK & ORGANIZATION */}
        <Grid item xs={12} md={6}>
          <Card
            sx={{
              p: 3,
              borderRadius: 3,
              height: "100%",
              boxShadow: "0 2px 8px rgba(0,0,0,0.06)",
              border: "1px solid #e2e8f0",
            }}
          >
            <Typography variant="subtitle1" fontWeight={700} color="#0f172a" sx={{ mb: 2 }}>
              Organization & Role
            </Typography>
            <Divider sx={{ mb: 2.5 }} />

            <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
              <Box sx={{ display: "flex", alignItems: "flex-start", gap: 1.5 }}>
                <ApartmentIcon sx={{ color: "#64748b", fontSize: 20, mt: 0.3 }} />
                <Box>
                  <Typography variant="caption" color="text.secondary" display="block">
                    Department
                  </Typography>
                  <Typography variant="body2" fontWeight={600} color="#1e293b">
                    {department}
                  </Typography>
                </Box>
              </Box>

              <Box sx={{ display: "flex", alignItems: "flex-start", gap: 1.5 }}>
                <BadgeIcon sx={{ color: "#64748b", fontSize: 20, mt: 0.3 }} />
                <Box>
                  <Typography variant="caption" color="text.secondary" display="block">
                    Designation
                  </Typography>
                  <Typography variant="body2" fontWeight={600} color="#1e293b">
                    {designation}
                  </Typography>
                </Box>
              </Box>

              <Box sx={{ display: "flex", alignItems: "flex-start", gap: 1.5 }}>
                <SupervisorAccountIcon sx={{ color: "#64748b", fontSize: 20, mt: 0.3 }} />
                <Box>
                  <Typography variant="caption" color="text.secondary" display="block">
                    Reporting Manager
                  </Typography>
                  <Typography variant="body2" fontWeight={600} color="#1e293b">
                    {manager}
                  </Typography>
                </Box>
              </Box>

              <Box sx={{ display: "flex", alignItems: "flex-start", gap: 1.5 }}>
                <PersonIcon sx={{ color: "#64748b", fontSize: 20, mt: 0.3 }} />
                <Box>
                  <Typography variant="caption" color="text.secondary" display="block">
                    Access Level
                  </Typography>
                  <Typography variant="body2" fontWeight={600} color="#1e293b">
                    {isAdmin ? "Full Administrator Access" : "Standard Employee"}
                  </Typography>
                </Box>
              </Box>
            </Box>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
};

export default Profile;
