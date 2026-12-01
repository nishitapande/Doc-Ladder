import React, { useContext, useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import {
  Container,
  Card,
  Box,
  Typography,
  TextField,
  Button,
  Alert,
  IconButton,
  Tooltip,
} from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import AddCardIcon from "@mui/icons-material/AddCard";

import AuthContext from "../Context";
import { baseURL } from "../baseURL";

const CreateVoucher = () => {
  const { user, isAuthenticated } = useContext(AuthContext);
  const navigate = useNavigate();
  const [voucherName, setVoucherName] = useState("");
  const [signaturesRequired, setSignaturesRequired] = useState(1);
  const [errors, setErrors] = useState({});
  const [errorMessage, setErrorMessage] = useState("");

  const isAdmin =
    user?.role === "ADMIN" ||
    user?.role === "ORG_ADMIN" ||
    user?.IS_ADMIN === true ||
    user?.IS_ADMIN === 1 ||
    user?.ROLE === 1;

  useEffect(() => {
    if (!isAuthenticated || !isAdmin) {
      navigate("/login");
    }
  }, [user, navigate, isAuthenticated, isAdmin]);

  const validateForm = () => {
    let errs = {};
    if (!voucherName.trim()) {
      errs.voucherName = "Voucher name is required";
    }

    const signaturesNum = parseInt(signaturesRequired, 10);
    if (!signaturesNum || signaturesNum < 1 || signaturesNum > 10) {
      errs.signaturesRequired = "Number of signatures must be between 1 and 10";
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage("");
    if (!validateForm()) return;

    try {
      const result = await axios.post(
        `${baseURL}/vouchers/addnewvoucher`,
        {
          voucherName: voucherName.trim(),
          signaturesRequired: parseInt(signaturesRequired, 10),
        },
        { withCredentials: true }
      );

      if (result.status === 200 || result.status === 201) {
        navigate("/vouchers");
      }
    } catch (error) {
      console.error("Failed to create voucher", error);
      setErrorMessage(
        error.response?.data?.message || "Failed to create voucher type. Please try again."
      );
    }
  };

  return (
    <Container maxWidth="sm" sx={{ py: 4 }}>
      <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, mb: 3 }}>
        <Tooltip title="Back to Vouchers">
          <IconButton onClick={() => navigate("/vouchers")} size="small">
            <ArrowBackIcon />
          </IconButton>
        </Tooltip>
        <Box>
          <Typography variant="h4" fontWeight={800} sx={{ letterSpacing: "-0.02em" }}>
            Create Voucher Type
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Define a document category and configure the number of approval signatures required
          </Typography>
        </Box>
      </Box>

      <Card sx={{ p: 4, borderRadius: 3 }}>
        {errorMessage && (
          <Alert severity="error" sx={{ mb: 3 }}>
            {errorMessage}
          </Alert>
        )}

        <form onSubmit={handleSubmit}>
          <Box sx={{ mb: 3 }}>
            <TextField
              required
              fullWidth
              size="small"
              label="Voucher / Document Type Name"
              placeholder="e.g. Purchase Order, Expense Claim, Vendor Contract"
              value={voucherName}
              onChange={(e) => setVoucherName(e.target.value)}
              error={!!errors.voucherName}
              helperText={errors.voucherName}
            />
          </Box>

          <Box sx={{ mb: 3 }}>
            <TextField
              required
              fullWidth
              size="small"
              type="number"
              label="Signatures Required"
              inputProps={{ min: 1, max: 10 }}
              value={signaturesRequired}
              onChange={(e) => setSignaturesRequired(e.target.value)}
              error={!!errors.signaturesRequired}
              helperText={
                errors.signaturesRequired ||
                "Number of distinct team approvals required on the ladder"
              }
            />
          </Box>

          <Button
            variant="contained"
            color="primary"
            type="submit"
            fullWidth
            size="large"
            startIcon={<AddCardIcon />}
            sx={{ fontWeight: 700 }}
          >
            Create Voucher Type
          </Button>
        </form>
      </Card>
    </Container>
  );
};

export default CreateVoucher;
