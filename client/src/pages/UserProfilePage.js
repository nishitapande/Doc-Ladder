import React, { useEffect, useState, useContext } from "react";
import { useNavigate } from "react-router-dom";
import { Container, Box, Typography, CircularProgress } from "@mui/material";
import axios from "axios";

import AuthContext from "../Context";
import Profile from "../components/Profile";
import DisplaySignature from "../components/DisplaySignature";
import { baseURL } from "../baseURL";
import Tabs from "../components/Tabs";

const UserProfilePage = () => {
  const { isAuthenticated } = useContext(AuthContext);
  const navigate = useNavigate();
  const [activeComponent, setActiveComponent] = useState("Profile");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isAuthenticated) {
      navigate("/login");
      return;
    }

    let isMounted = true;
    const fetchUserProfile = async () => {
      try {
        setLoading(true);
        const response = await axios.get(`${baseURL}/users/getuserprofile`, {
          withCredentials: true,
        });
        const profileData =
          response.data?.data || response.data?.recordset?.[0] || response.data;
        if (isMounted) {
          setData(profileData);
        }
      } catch (error) {
        console.error("Error fetching user info:", error);
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchUserProfile();
    return () => {
      isMounted = false;
    };
  }, [isAuthenticated, navigate]);

  const renderComponent = () => {
    switch (activeComponent) {
      case "DigitalSignature":
        return <DisplaySignature />;
      case "Profile":
      default:
        return <Profile data={data} />;
    }
  };

  return (
    <Container maxWidth="md" sx={{ py: 4 }}>
      <Box sx={{ textAlign: "center", mb: 3 }}>
        <Typography
          variant="h4"
          fontWeight={800}
          sx={{ letterSpacing: "-0.02em", mb: 0.5 }}
        >
          Account Settings
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Manage your personal profile, credentials, and digital signing authorizations
        </Typography>
      </Box>

      <Tabs
        setActiveComponent={setActiveComponent}
        activeComponent={activeComponent}
      />

      {loading ? (
        <Box sx={{ display: "flex", justifyContent: "center", py: 8 }}>
          <CircularProgress size={32} />
        </Box>
      ) : (
        <Box sx={{ mt: 2 }}>{renderComponent()}</Box>
      )}
    </Container>
  );
};

export default UserProfilePage;
