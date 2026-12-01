import React, { useContext, useState, useCallback, useEffect } from "react";
import axios from "axios";
import { Container, Box, Typography, Button } from "@mui/material";
import { useNavigate } from "react-router-dom";
import AddBusinessIcon from "@mui/icons-material/AddBusiness";

import AuthContext from "../Context";
import { baseURL } from "../baseURL";
import SearchBar from "../components/SearchBar";
import ReusableTable from "../components/ReusableTable";
import { useNotification } from "../context/NotificationContext";

const columns = [
  { id: "DEPARTMENT_NAME", label: "Department Name" },
  { id: "TOTAL_EMPLOYEES", label: "Total Members" },
  { id: "HOD_NAME", label: "Head of Department (HOD)" },
];

const ViewDepartments = () => {
  const { user, isAuthenticated } = useContext(AuthContext);
  const [data, setData] = useState([]);
  const [refreshKey, setRefreshKey] = useState(0);
  const { notify, confirm } = useNotification();
  const navigate = useNavigate();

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

  const refreshData = useCallback(() => {
    setRefreshKey((prevKey) => prevKey + 1);
  }, []);

  const actions = [
    {
      label: "Edit",
      handler: (row) => navigate(`/edit-department/${row.DEPARTMENT_ID || row.id}`),
    },
    {
      label: "Delete",
      handler: async (row) => {
        const deptId = row.DEPARTMENT_ID || row.id;
        const confirmDelete = await confirm({
          title: "Delete Department",
          message: `Are you sure you want to delete ${row.DEPARTMENT_NAME || "this department"}?`,
          confirmText: "Delete Department",
          severity: "error",
        });
        if (confirmDelete) {
          try {
            await axios.delete(
              `${baseURL}/departments/deletedepartment/${deptId}`,
              { withCredentials: true }
            );
            notify.success(`Department ${row.DEPARTMENT_NAME || ""} deleted successfully.`);
            refreshData();
          } catch (error) {
            console.error("Error deleting department:", error);
            notify.error("Failed to delete department");
          }
        }
      },
    },
  ];

  const conditionalActions = () => ["Edit", "Delete"];

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      {/* HEADER */}
      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 3 }}>
        <Box>
          <Typography variant="h4" fontWeight={800} sx={{ letterSpacing: "-0.02em", mb: 0.5 }}>
            Departments
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Manage organization departments, member counts, and designated department heads.
          </Typography>
        </Box>
        <Button
          variant="contained"
          startIcon={<AddBusinessIcon />}
          onClick={() => navigate("/add-department")}
          sx={{ fontWeight: 700 }}
        >
          Add Department
        </Button>
      </Box>

      {/* SEARCH BAR */}
      <SearchBar
        setData={setData}
        endpoint={`${baseURL}/departments/alldepartments`}
        refreshKey={refreshKey}
        fileterKeys={["DEPARTMENT_NAME", "HOD_NAME"]}
        placeholder="Filter by department or HOD name..."
      />

      {/* TABLE */}
      <ReusableTable
        columns={columns}
        rows={data}
        actions={actions}
        conditionalActions={conditionalActions}
      />
    </Container>
  );
};

export default ViewDepartments;
