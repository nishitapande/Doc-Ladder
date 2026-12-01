import React, { useContext, useEffect, useState, useCallback } from "react";
import { useNavigate, useParams } from "react-router-dom";
import axios from "axios";
import {
  Container,
  Box,
  InputLabel,
  Select,
  Pagination,
  Button,
  FormControl,
  MenuItem,
  TextField,
  Typography,
  Card,
  Chip,
  IconButton,
  Tooltip,
} from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import FilterAltOutlinedIcon from "@mui/icons-material/FilterAltOutlined";

import { baseURL } from "../baseURL";
import AuthContext from "../Context";
import TableComp from "../components/TableComp";

const DocumentListPage = () => {
  const { id } = useParams();
  const { isAuthenticated } = useContext(AuthContext);
  const navigate = useNavigate();

  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [data, setData] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize] = useState(10);
  const [createdBy, setCreatedBy] = useState("");
  const [employees, setEmployees] = useState([]);

  useEffect(() => {
    if (!isAuthenticated) {
      navigate("/login");
    }
  }, [isAuthenticated, navigate]);

  const getAllEmployees = useCallback(async () => {
    try {
      const result = await axios.get(`${baseURL}/users/employeesname`, {
        withCredentials: true,
      });
      setEmployees(result.data.data || result.data.recordsets?.[0] || result.data || []);
    } catch (error) {
      console.error(error);
    }
  }, []);

  const handleSearch = useCallback(async () => {
    try {
      const response = await axios.get(`${baseURL}/files/getFiles`, {
        params: {
          department_id: id,
          start_date: startDate || null,
          end_date: endDate || null,
          created_by: createdBy && createdBy !== 0 ? createdBy : null,
          page: parseInt(currentPage, 10) || 1,
          page_size: parseInt(pageSize, 10) || 10,
        },
        withCredentials: true,
      });

      setData(response.data.data || []);
      setTotalCount(response.data.totalCount || 0);
    } catch (error) {
      console.error(error);
    }
  }, [id, startDate, endDate, createdBy, currentPage, pageSize]);

  useEffect(() => {
    getAllEmployees();
  }, [getAllEmployees]);

  useEffect(() => {
    handleSearch();
  }, [handleSearch]);

  const handlePageChange = (event, value) => {
    setCurrentPage(value);
  };

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      {/* HEADER */}
      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 3 }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
          <Tooltip title="Back to Departments">
            <IconButton onClick={() => navigate("/allfiles")} size="small">
              <ArrowBackIcon />
            </IconButton>
          </Tooltip>
          <Box>
            <Typography variant="h4" fontWeight={800} sx={{ letterSpacing: "-0.02em" }}>
              Department Records
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Viewing all archived and approved documents for this department
            </Typography>
          </Box>
        </Box>
        <Chip
          label={`${totalCount} Total Documents`}
          color="primary"
          variant="outlined"
          sx={{ fontWeight: 700 }}
        />
      </Box>

      {/* FILTER BAR CARD */}
      <Card sx={{ p: 2.5, mb: 3, borderRadius: 3 }}>
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 2,
            flexWrap: "wrap",
          }}
        >
          <TextField
            size="small"
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            label="From Date"
            InputLabelProps={{ shrink: true }}
            sx={{ minWidth: 160 }}
          />
          <TextField
            size="small"
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            label="To Date"
            InputLabelProps={{ shrink: true }}
            sx={{ minWidth: 160 }}
          />
          <FormControl size="small" sx={{ minWidth: 200 }}>
            <InputLabel>Created By</InputLabel>
            <Select
              value={createdBy || ""}
              onChange={(e) => setCreatedBy(e.target.value)}
              label="Created By"
            >
              <MenuItem value="">
                <em>All Employees</em>
              </MenuItem>
              {employees.map((employee) => (
                <MenuItem
                  key={employee.EMPLOYEE_ID || employee.id}
                  value={employee.EMPLOYEE_ID || employee.id}
                >
                  {employee.NAME || employee.name}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <Button
            variant="contained"
            startIcon={<FilterAltOutlinedIcon />}
            onClick={() => {
              setCurrentPage(1);
              handleSearch();
            }}
            sx={{ height: 40 }}
          >
            Apply Filters
          </Button>
          {(startDate || endDate || createdBy) && (
            <Button
              variant="text"
              color="inherit"
              onClick={() => {
                setStartDate("");
                setEndDate("");
                setCreatedBy("");
                setCurrentPage(1);
              }}
              sx={{ height: 40 }}
            >
              Clear
            </Button>
          )}
        </Box>
      </Card>

      {/* TABLE */}
      <TableComp data={data} />

      {/* PAGINATION */}
      {totalCount > pageSize && (
        <Box display="flex" justifyContent="center" mt={3}>
          <Pagination
            count={Math.ceil(totalCount / pageSize)}
            page={currentPage}
            onChange={handlePageChange}
            color="primary"
            shape="rounded"
          />
        </Box>
      )}
    </Container>
  );
};

export default DocumentListPage;
