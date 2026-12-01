import React, { useContext, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Container, Box, Typography } from "@mui/material";

import AuthContext from "../Context";
import UploadFile from "../components/UploadFile";

const UploadFilePage = () => {
  const { isAuthenticated } = useContext(AuthContext);
  const navigate = useNavigate();

  useEffect(() => {
    if (!isAuthenticated) {
      navigate("/login");
    }
  }, [isAuthenticated, navigate]);

  return (
    <Container maxWidth="md" sx={{ py: 4 }}>
      <Box sx={{ mb: 3 }}>
        <Typography variant="h4" fontWeight={800} sx={{ letterSpacing: "-0.02em", mb: 0.5 }}>
          Upload Document
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Upload PDF files, assign voucher types, and initiate the multi-step approval ladder.
        </Typography>
      </Box>
      <UploadFile />
    </Container>
  );
};

export default UploadFilePage;
