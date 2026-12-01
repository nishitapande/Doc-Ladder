import React, { useCallback, useContext, useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Container, Box, Typography, Button } from "@mui/material";
import PersonAddAlt1Icon from "@mui/icons-material/PersonAddAlt1";
import axios from "axios";

import SearchBar from "../components/SearchBar";
import ReusableTable from "../components/ReusableTable";
import { baseURL } from "../baseURL";
import AuthContext from "../Context";
import { useNotification } from "../context/NotificationContext";

const columns = [
  { id: "NAME", label: "Employee Name" },
  { id: "EMAIL", label: "Email" },
  { id: "DEPARTMENT_NAME", label: "Department" },
  { id: "MANAGER_NAME", label: "Direct Manager" },
  { id: "ROLE", label: "Role" },
];

const DisplayAllUsers = () => {
  const [data, setData] = useState([]);
  const [refreshKey, setRefreshKey] = useState(0);

  const { user, isAuthenticated } = useContext(AuthContext);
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
  }, [user, navigate, isAuthenticated, isAdmin]);

  const refreshData = useCallback(() => {
    setRefreshKey((prevKey) => prevKey + 1);
  }, []);

  const actions = [
    {
      label: "Edit",
      handler: (row) => navigate(`/edit-employee/${row.EMPLOYEE_ID || row.id}`),
    },
    {
      label: "Delete",
      handler: async (row) => {
        const empId = row.EMPLOYEE_ID || row.id;
        const confirmDelete = await confirm({
          title: "Deactivate Employee",
          message: `Are you sure you want to deactivate ${row.NAME || "this employee"}?`,
          confirmText: "Deactivate",
          severity: "error",
        });

        if (confirmDelete) {
          try {
            await axios.delete(`${baseURL}/users/deleteemployee/${empId}`, {
              withCredentials: true,
            });
            notify.success(`Employee ${row.NAME || ""} deactivated successfully.`);
            refreshData();
          } catch (error) {
            console.error("Error deleting user: ", error);
            notify.error("Error in deleting the user. Please try again.");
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
            Employee Directory
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Manage organization team members, department assignments, and manager ladders.
          </Typography>
        </Box>
        <Button
          variant="contained"
          startIcon={<PersonAddAlt1Icon />}
          onClick={() => navigate("/signup")}
          sx={{ fontWeight: 700 }}
        >
          Add New Employee
        </Button>
      </Box>

      {/* SEARCH BAR */}
      <SearchBar
        endpoint={`${baseURL}/users/getallemployees`}
        setData={setData}
        refreshKey={refreshKey}
        filterKeys={["NAME", "DEPARTMENT_NAME", "EMAIL"]}
        placeholder="Search employees by name, department, or email..."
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

export default DisplayAllUsers;
