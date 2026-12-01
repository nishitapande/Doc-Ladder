import axios from "axios";
import React, { useCallback, useContext, useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Container, Box, Typography } from "@mui/material";

import { baseURL } from "../baseURL";
import SearchBar from "../components/SearchBar";
import ReusableTable from "../components/ReusableTable";
import RemarkDialog from "../components/RemarkDialog";
import SelectManager from "../components/SelectManager";
import AuthContext from "../Context";

const columns = [
  { id: "FILE_NAME", label: "Document Name" },
  { id: "VOUCHER_NAME", label: "Voucher Type" },
  { id: "CREATED_ON", label: "Submitted On" },
  { id: "NAME", label: "Submitted By" },
  { id: "REMARKS", label: "Remarks" },
];

const DocumentsToSignPage = () => {
  const { isAuthenticated } = useContext(AuthContext);
  const [data, setData] = useState([]);
  const [remarkDialogOpen, setRemarkDialogOpen] = useState(false);
  const [selectedRow, setSelectedRow] = useState(null);
  const [managerDialogOpen, setManagerDialogOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [signaturesRequired, setSignaturesRequired] = useState(0);
  const [managerData, setManagerData] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!isAuthenticated) {
      navigate("/login");
    }
  }, [isAuthenticated, navigate]);

  const refreshData = useCallback(() => {
    setRefreshKey((prevKey) => prevKey + 1);
  }, []);

  const handleOpenRemarkDialog = (row) => {
    setSelectedRow(row);
    setRemarkDialogOpen(true);
  };

  const handleCloseRemarkDialog = () => {
    setSelectedRow(null);
    setRemarkDialogOpen(false);
  };

  const handleOpenManagerDialog = (row) => {
    if (row && typeof row === "object") {
      setSelectedRow(row);
      setManagerDialogOpen(true);
      setSignaturesRequired(row.SIGNATURES_REQUIRED || row.signaturesRequired || 1);
      setManagerData(row);
    }
  };

  const handleCloseManagerDialog = () => {
    setManagerDialogOpen(false);
  };

  const handleSubmitRemarks = async (remarks) => {
    if (selectedRow) {
      try {
        const fileId = selectedRow.FILE_ID || selectedRow.id;
        await axios.patch(
          `${baseURL}/files/declinefile/${fileId}`,
          { remarks },
          { withCredentials: true }
        );
        refreshData();
      } catch (error) {
        console.error("Failed to decline file:", error.message);
      }
      handleCloseRemarkDialog();
    }
  };

  const handleMangerSubmit = async (manager) => {
    if (!selectedRow) return;
    try {
      const fileId = selectedRow.FILE_ID || selectedRow.id;
      const result = await axios.patch(
        `${baseURL}/files/${fileId}`,
        { sendTo: manager },
        { withCredentials: true }
      );
      if (result.status === 200) {
        refreshData();
      }
    } catch (error) {
      console.error("Failed to send file to manager:", error.message);
    }
    handleCloseManagerDialog();
  };

  const actions = [
    {
      label: "View",
      handler: (row) => navigate(`/viewpdf/${row.FILE_ID || row.id}`),
    },
    {
      label: "Approve",
      handler: async (row) => {
        const fileId = row.FILE_ID || row.id;
        const sigDone = row.SIGNATURES_DONE ?? row.signaturesDone ?? 0;
        const sigReq = row.SIGNATURES_REQUIRED ?? row.signaturesRequired ?? 1;

        if (sigReq === sigDone + 1) {
          try {
            const result = await axios.patch(
              `${baseURL}/files/${fileId}`,
              {},
              { withCredentials: true }
            );
            if (result.status === 200) {
              refreshData();
            }
          } catch (err) {
            console.error("Error approving file:", err);
          }
        } else {
          handleOpenManagerDialog(row);
        }
      },
    },
    {
      label: "Decline",
      handler: (row) => handleOpenRemarkDialog(row),
    },
  ];

  const conditionalActions = () => ["View", "Approve", "Decline"];

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      {/* PAGE HEADER */}
      <Box sx={{ mb: 3 }}>
        <Typography variant="h4" fontWeight={800} sx={{ letterSpacing: "-0.02em", mb: 0.5 }}>
          Pending Approvals
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Review documents awaiting your signature, stamp approvals, or return documents for revision.
        </Typography>
      </Box>

      {/* SEARCH BAR */}
      <SearchBar
        endpoint={`${baseURL}/files/unsignedfiles`}
        setData={setData}
        filterKeys={["FILE_NAME", "VOUCHER_NAME", "NAME"]}
        placeholder="Filter pending documents..."
        refreshKey={refreshKey}
      />

      {/* MODERN REUSABLE TABLE */}
      <ReusableTable
        columns={columns}
        rows={data}
        actions={actions}
        conditionalActions={conditionalActions}
      />

      {/* DECLINE REMARKS DIALOG */}
      <RemarkDialog
        open={remarkDialogOpen}
        handleClose={handleCloseRemarkDialog}
        handleSubmit={handleSubmitRemarks}
      />

      {/* FORWARD TO NEXT MANAGER DIALOG */}
      {managerData && (
        <SelectManager
          open={managerDialogOpen}
          handleClose={handleCloseManagerDialog}
          handleSubmit={handleMangerSubmit}
          signaturesRequired={signaturesRequired}
          managerData={managerData}
        />
      )}
    </Container>
  );
};

export default DocumentsToSignPage;
