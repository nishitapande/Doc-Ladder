import React from "react";
import { Card, CardActionArea, CardContent, Typography, Box } from "@mui/material";
import FolderSharedOutlinedIcon from "@mui/icons-material/FolderSharedOutlined";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";

const CardComp = ({ children }) => {
  return (
    <Card
      sx={{
        borderRadius: 3,
        border: "1px solid #e2e8f0",
        backgroundColor: "#ffffff",
        transition: "all 0.2s ease-in-out",
        boxShadow: "0 1px 3px rgba(0, 0, 0, 0.04), 0 1px 2px rgba(0, 0, 0, 0.02)",
        "&:hover": {
          transform: "translateY(-4px)",
          boxShadow: "0 10px 20px rgba(0, 0, 0, 0.08)",
          borderColor: "#2563eb",
          "& .arrow-icon": {
            transform: "translateX(4px)",
            color: "#2563eb",
          },
        },
      }}
    >
      <CardActionArea sx={{ p: 2.5 }}>
        <CardContent sx={{ p: 0, "&:last-child": { pb: 0 } }}>
          <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 2 }}>
            <Box
              sx={{
                width: 44,
                height: 44,
                borderRadius: "10px",
                backgroundColor: "#eff6ff",
                color: "#2563eb",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <FolderSharedOutlinedIcon sx={{ fontSize: 24 }} />
            </Box>
            <ArrowForwardIcon
              className="arrow-icon"
              sx={{
                fontSize: 18,
                color: "#94a3b8",
                transition: "transform 0.2s ease, color 0.2s ease",
              }}
            />
          </Box>

          <Typography
            variant="h6"
            component="div"
            sx={{ fontWeight: 700, fontSize: "1.125rem", color: "#0f172a", mb: 0.5 }}
          >
            {children}
          </Typography>

          <Typography variant="body2" color="text.secondary" sx={{ fontSize: "0.8125rem" }}>
            Explore department records & workflows
          </Typography>
        </CardContent>
      </CardActionArea>
    </Card>
  );
};

export default CardComp;
