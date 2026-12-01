import axios from "axios";
import React, { useEffect, useState, useContext } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  Container,
  Card,
  Box,
  TextField,
  Button,
  Typography,
  Alert,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  IconButton,
  Tooltip,
} from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";

import { baseURL } from "../baseURL";
import AuthContext from "../Context";
import { useNotification } from "../context/NotificationContext";

const EditDepartmentPage = () => {
  const { isAuthenticated, user } = useContext(AuthContext);
  const { departmentId } = useParams();
  const { notify } = useNotification();
  const navigate = useNavigate();

  const [departmentName, setDepartmentName] = useState("");
  const [hodId, setHodId] = useState("");
  const [managers, setManagers] = useState([]);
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
    const fetchDepartment = async () => {
      try {
        const response = await axios.get(
          `${baseURL}/departments/getdepartment/${departmentId}`,
          { withCredentials: true }
        );
        const dept = response.data.data || response.data.recordset?.[0] || response.data;
        if (dept) {
          setDepartmentName(dept.DEPARTMENT_NAME || dept.departmentName || dept.name || "");
          setHodId(dept.HOD_ID || dept.hodId || "");
        }
      } catch (err) {
        setError("Failed to fetch department details");
        console.error(err);
      }
    };

    const getAllEmployees = async () => {
      try {
        const result = await axios.get(`${baseURL}/users/employeesname`, {
          withCredentials: true,
        });
        setManagers(result.data.data || result.data.recordsets?.[0] || result.data || []);
      } catch (err) {
        setError("Failed to fetch employee names");
        console.error(err);
      }
    };

    fetchDepartment();
    getAllEmployees();
  }, [departmentId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    try {
      await axios.patch(
        `${baseURL}/departments/updatedepartment/${departmentId}`,
        {
          departmentName: departmentName.trim(),
          hodId,
        },
        { withCredentials: true }
      );
      notify.success("Department updated successfully!");
      navigate(`/departments`);
    } catch (err) {
      const msg = err.response?.data?.message || "Failed to update department";
      setError(msg);
      notify.error(msg);
      console.error(err);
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
            Edit Department
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Update department title or reassign the department head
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
              fullWidth
              size="small"
              label="Department Name"
              value={departmentName}
              onChange={(e) => setDepartmentName(e.target.value)}
              required
            />
          </Box>

          <Box sx={{ mb: 3 }}>
            <FormControl fullWidth size="small" required>
              <InputLabel>Head of Department</InputLabel>
              <Select
                label="Head of Department"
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
            </FormControl>
          </Box>

          <Button
            variant="contained"
            color="primary"
            type="submit"
            fullWidth
            size="large"
            sx={{ fontWeight: 700 }}
          >
            Update Department
          </Button>
        </form>
      </Card>
    </Container>
  );
};

export default EditDepartmentPage;
