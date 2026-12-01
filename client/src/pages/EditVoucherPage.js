import React, { useContext, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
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
import axios from "axios";

import { baseURL } from "../baseURL";
import AuthContext from "../Context";
import { useNotification } from "../context/NotificationContext";

const EditVoucherPage = () => {
  const { isAuthenticated, user } = useContext(AuthContext);
  const { voucherId } = useParams();
  const { notify } = useNotification();
  const navigate = useNavigate();

  const [voucherName, setVoucherName] = useState("");
  const [signaturesRequired, setSignaturesRequired] = useState(1);
  const [error, setError] = useState("");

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
  }, [isAuthenticated, isAdmin, navigate]);

  useEffect(() => {
    const fetchVoucher = async () => {
      try {
        const response = await axios.get(
          `${baseURL}/vouchers/getvoucher/${voucherId}`,
          { withCredentials: true }
        );
        const voucher = response.data.data || response.data.recordset?.[0] || response.data;
        if (voucher) {
          setVoucherName(voucher.VOUCHER_NAME || voucher.voucherName || voucher.name || "");
          setSignaturesRequired(voucher.SIGNATURES_REQUIRED || voucher.signaturesRequired || 1);
        }
      } catch (err) {
        console.error("Error fetching voucher: ", err.message);
        setError("Failed to fetch voucher details");
      }
    };
    fetchVoucher();
  }, [voucherId]);

  const validateForm = () => {
    if (!voucherName.trim()) {
      setError("Voucher Name is required");
      return false;
    }

    const signaturesNum = parseInt(signaturesRequired, 10);
    if (!signaturesNum || signaturesNum < 1 || signaturesNum > 10) {
      setError("Signatures Required must be between 1 and 10");
      return false;
    }
    setError("");
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    try {
      await axios.patch(
        `${baseURL}/vouchers/updatevoucher/${voucherId}`,
        {
          voucherName: voucherName.trim(),
          signaturesRequired: parseInt(signaturesRequired, 10),
        },
        { withCredentials: true }
      );
      notify.success("Voucher type updated successfully!");
      navigate("/vouchers");
    } catch (err) {
      console.error("Error updating voucher: ", err);
      const msg = err.response?.data?.message || "Failed to update voucher";
      setError(msg);
      notify.error(msg);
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
            Edit Voucher Type
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Update voucher title and review ladder signature steps
          </Typography>
        </Box>
      </Box>

      <Card sx={{ p: 4, borderRadius: 3 }}>
        {error && (
          <Alert severity="error" sx={{ mb: 3 }}>
            {error}
          </Alert>
        )}

        <form onSubmit={handleSubmit}>
          <Box sx={{ mb: 3 }}>
            <TextField
              required
              fullWidth
              size="small"
              label="Voucher Name"
              value={voucherName}
              onChange={(e) => setVoucherName(e.target.value)}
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
              helperText="Number of distinct approval signatures required on the ladder"
            />
          </Box>

          <Button
            variant="contained"
            color="primary"
            type="submit"
            fullWidth
            size="large"
            sx={{ fontWeight: 700 }}
          >
            Update Voucher Type
          </Button>
        </form>
      </Card>
    </Container>
  );
};

export default EditVoucherPage;
