import React, { useCallback, useContext, useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Container, Box, Typography, Button } from "@mui/material";
import AddCardIcon from "@mui/icons-material/AddCard";
import axios from "axios";

import { baseURL } from "../baseURL";
import AuthContext from "../Context";
import SearchBar from "../components/SearchBar";
import ReusableTable from "../components/ReusableTable";
import { useNotification } from "../context/NotificationContext";

const columns = [
  { id: "VOUCHER_NAME", label: "Voucher / Document Type" },
  { id: "SIGNATURES_REQUIRED", label: "Signatures Required on Ladder" },
];

const DisplayAllVouchers = () => {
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
  }, [user, navigate, isAuthenticated, isAdmin]);

  const refreshData = useCallback(() => {
    setRefreshKey((prevKey) => prevKey + 1);
  }, []);

  const actions = [
    {
      label: "Edit",
      handler: (row) => navigate(`/edit-voucher/${row.VOUCHER_ID || row.id}`),
    },
    {
      label: "Delete",
      handler: async (row) => {
        const voucherId = row.VOUCHER_ID || row.id;
        const confirmDelete = await confirm({
          title: "Delete Voucher Type",
          message: `Are you sure you want to delete ${row.VOUCHER_NAME || "this voucher type"}? Documents using this voucher type will retain their history.`,
          confirmText: "Delete Voucher",
          severity: "error",
        });

        if (confirmDelete) {
          try {
            await axios.delete(
              `${baseURL}/vouchers/deletevoucher/${voucherId}`,
              { withCredentials: true }
            );
            notify.success(`Voucher type ${row.VOUCHER_NAME || ""} deleted successfully.`);
            refreshData();
          } catch (error) {
            console.error("Error in deleting voucher: ", error);
            notify.error("Error in deleting the voucher. Please try again later.");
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
            Voucher & Document Types
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Configure document categories, audit requirements, and approval ladder signature steps.
          </Typography>
        </Box>
        <Button
          variant="contained"
          startIcon={<AddCardIcon />}
          onClick={() => navigate("/add-voucher")}
          sx={{ fontWeight: 700 }}
        >
          Add Voucher Type
        </Button>
      </Box>

      {/* SEARCH BAR */}
      <SearchBar
        endpoint={`${baseURL}/vouchers/getvouchers`}
        setData={setData}
        refreshKey={refreshKey}
        filterKeys={["VOUCHER_NAME", "name"]}
        placeholder="Filter by voucher type..."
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

export default DisplayAllVouchers;
