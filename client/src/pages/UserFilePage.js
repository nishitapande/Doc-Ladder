import React, { useContext, useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Container, Box, Typography, Tabs, Tab } from "@mui/material";
import BookmarkBorderIcon from "@mui/icons-material/BookmarkBorder";
import SendOutlinedIcon from "@mui/icons-material/SendOutlined";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import HighlightOffIcon from "@mui/icons-material/HighlightOff";

import AuthContext from "../Context";
import SavedFiles from "../components/SavedFiles";
import ApprovedFiles from "../components/ApprovedFiles";
import DeclinedFiles from "../components/DeclinedFiles";
import ViewFileSentByUser from "../components/ViewFileSentByUser";

const UserFilePage = () => {
  const { isAuthenticated } = useContext(AuthContext);
  const navigate = useNavigate();
  const [activeComponent, setActiveComponent] = useState("Saved Files");

  useEffect(() => {
    if (!isAuthenticated) {
      navigate("/login");
    }
  }, [isAuthenticated, navigate]);

  const renderComponent = () => {
    switch (activeComponent) {
      case "Saved Files":
        return <SavedFiles />;
      case "Send":
        return <ViewFileSentByUser />;
      case "Approved":
        return <ApprovedFiles />;
      case "Declined":
        return <DeclinedFiles />;
      default:
        return <SavedFiles />;
    }
  };

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      {/* PAGE HEADER */}
      <Box sx={{ mb: 3 }}>
        <Typography variant="h4" fontWeight={800} sx={{ letterSpacing: "-0.02em", mb: 0.5 }}>
          My Documents
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Manage your saved drafts, track documents sent for approval, and review audit history.
        </Typography>
      </Box>

      {/* MODERN TABS */}
      <Box sx={{ borderBottom: 1, borderColor: "divider", mb: 3 }}>
        <Tabs
          value={activeComponent}
          onChange={(e, val) => setActiveComponent(val)}
          sx={{
            "& .MuiTab-root": {
              textTransform: "none",
              fontWeight: 600,
              fontSize: "0.875rem",
              minHeight: 48,
              mr: 2,
            },
          }}
        >
          <Tab
            value="Saved Files"
            icon={<BookmarkBorderIcon sx={{ fontSize: 18 }} />}
            label="Saved Files"
            iconPosition="start"
          />
          <Tab
            value="Send"
            icon={<SendOutlinedIcon sx={{ fontSize: 18 }} />}
            label="Sent for Approval"
            iconPosition="start"
          />
          <Tab
            value="Approved"
            icon={<CheckCircleOutlineIcon sx={{ fontSize: 18 }} />}
            label="Approved Files"
            iconPosition="start"
          />
          <Tab
            value="Declined"
            icon={<HighlightOffIcon sx={{ fontSize: 18 }} />}
            label="Declined Files"
            iconPosition="start"
          />
        </Tabs>
      </Box>

      {/* TAB CONTENT */}
      <Box>{renderComponent()}</Box>
    </Container>
  );
};

export default UserFilePage;
