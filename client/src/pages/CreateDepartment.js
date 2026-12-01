import React, { useContext, useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import {
  Container,
  Card,
  Box,
  TextField,
  Button,
  Typography,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  FormHelperText,
  IconButton,
  Tooltip,
} from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import AddBusinessIcon from "@mui/icons-material/AddBusiness";

import AuthContext from "../Context";
import { baseURL } from "../baseURL";
import { useNotification } from "../context/NotificationContext";

const CreateDepartment = () => {
  const { user, isAuthenticated } = useContext(AuthContext);
  const { notify } = useNotification();
  const navigate = useNavigate();
  const [departmentName, setDepartmentName] = useState("");
  const [hodId, setHodId] = useState("");
  const [managers, setManagers] = useState([]);
  const [errors, setErrors] = useState({});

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

  useEffect(() => {
    const getManagers = async () => {
      try {
        const res = await axios.get(`${baseURL}/users/employeesname`, {
          withCredentials: true,
        });
        setManagers(res.data.data || res.data.recordsets?.[0] || res.data || []);
      } catch (error) {
        console.error("Failed to get managers", error);
      }
    };

    getManagers();
  }, []);

  const validateForm = () => {
    let errs = {};
    if (!departmentName.trim()) {
      errs.departmentName = "Department name is required";
    }
    if (!hodId) {
      errs.hodId = "Head of Department is required";
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    try {
      const result = await axios.post(
        `${baseURL}/departments/createdepartment`,
        {
          departmentName: departmentName.trim(),
          hodId: hodId,
        },
        { withCredentials: true }
      );
      if (result.status === 200 || result.status === 201) {
        notify.success("Department created successfully!");
        navigate("/departments");
      }
    } catch (error) {
      console.error("Failed to create department", error);
      notify.error("Failed to create department: " + (error.response?.data?.message || error.message));
    }
  };

  return (
    <Container maxWidth="sm" sx={{ py: 4 }}>
      <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, mb: 3 }}>
        <Tooltip title="Back to Departments">
          <IconButton onClick={() => navigate("/departments")} size="small">
            <ArrowBackIcon />
          </IconButton>
        </Tooltip>
        <Box>
          <Typography variant="h4" fontWeight={800} sx={{ letterSpacing: "-0.02em" }}>
            Create Department
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Set up a new organizational unit and assign a department head
          </Typography>
        </Box>
      </Box>

      <Card sx={{ p: 4, borderRadius: 3 }}>
        <form onSubmit={handleSubmit}>
          <Box sx={{ mb: 3 }}>
            <TextField
              required
              fullWidth
              size="small"
              label="Department Name"
              placeholder="e.g. Finance & Accounting"
              value={departmentName}
              onChange={(e) => setDepartmentName(e.target.value)}
              error={!!errors.departmentName}
              helperText={errors.departmentName}
            />
          </Box>

          <Box sx={{ mb: 3 }}>
            <FormControl fullWidth size="small" error={!!errors.hodId} required>
              <InputLabel>Head of Department (HOD)</InputLabel>
              <Select
                label="Head of Department (HOD)"
                value={hodId || ""}
                onChange={(e) => setHodId(e.target.value)}
              >
                <MenuItem value="" disabled>
                  Select Head of Department
                </MenuItem>
                {managers.map((manager) => (
                  <MenuItem
                    key={manager.EMPLOYEE_ID || manager.id}
                    value={manager.EMPLOYEE_ID || manager.id}
                  >
                    {manager.NAME || manager.name}
                  </MenuItem>
                ))}
              </Select>
              {errors.hodId && <FormHelperText>{errors.hodId}</FormHelperText>}
            </FormControl>
          </Box>

          <Button
            variant="contained"
            color="primary"
            type="submit"
            fullWidth
            size="large"
            startIcon={<AddBusinessIcon />}
            sx={{ fontWeight: 700 }}
          >
            Create Department
          </Button>
        </form>
      </Card>
    </Container>
  );
};

export default CreateDepartment;
