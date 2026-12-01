import React from "react";
import { Box, Tabs as MuiTabs, Tab, Paper } from "@mui/material";
import PersonOutlineIcon from "@mui/icons-material/PersonOutline";
import DrawIcon from "@mui/icons-material/Draw";

const Tabs = ({ setActiveComponent, activeComponent }) => {
  const handleChange = (event, newValue) => {
    setActiveComponent(newValue);
  };

  return (
    <Box sx={{ width: "100%", display: "flex", justifyContent: "center", mb: 3 }}>
      <Paper
        elevation={0}
        sx={{
          p: 0.5,
          borderRadius: "10px",
          backgroundColor: "#f1f5f9",
          border: "1px solid #e2e8f0",
          display: "inline-flex",
        }}
      >
        <MuiTabs
          value={activeComponent}
          onChange={handleChange}
          TabIndicatorProps={{ style: { display: "none" } }}
          sx={{
            minHeight: "unset",
            "& .MuiTabs-flexContainer": {
              gap: 0.8,
            },
          }}
        >
          <Tab
            value="Profile"
            icon={<PersonOutlineIcon sx={{ fontSize: 18 }} />}
            iconPosition="start"
            label="My Profile"
            sx={{
              minHeight: 38,
              px: 2.5,
              py: 0.8,
              borderRadius: "8px",
              fontWeight: 600,
              fontSize: "0.875rem",
              textTransform: "none",
              color: "#64748b",
              transition: "all 0.15s ease",
              "&.Mui-selected": {
                color: "#1e293b",
                backgroundColor: "#ffffff",
                boxShadow: "0 1px 3px rgba(0,0,0,0.08)",
              },
            }}
          />
          <Tab
            value="DigitalSignature"
            icon={<DrawIcon sx={{ fontSize: 18 }} />}
            iconPosition="start"
            label="Digital Signature"
            sx={{
              minHeight: 38,
              px: 2.5,
              py: 0.8,
              borderRadius: "8px",
              fontWeight: 600,
              fontSize: "0.875rem",
              textTransform: "none",
              color: "#64748b",
              transition: "all 0.15s ease",
              "&.Mui-selected": {
                color: "#1e293b",
                backgroundColor: "#ffffff",
                boxShadow: "0 1px 3px rgba(0,0,0,0.08)",
              },
            }}
          />
        </MuiTabs>
      </Paper>
    </Box>
  );
};

export default Tabs;
