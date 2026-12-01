import React, { useContext, useEffect, useMemo, useState } from "react";
import axios from "axios";
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  InputLabel,
  MenuItem,
  Typography,
  Select,
  Box,
} from "@mui/material";
import SendIcon from "@mui/icons-material/Send";

import { baseURL } from "../baseURL";
import AuthContext from "../Context";

const SelectManager = ({ open, handleClose, handleSubmit, managerData }) => {
  const { user } = useContext(AuthContext);
  const [selectedManagerId, setSelectedManagerId] = useState("");
  const [error, setError] = useState(false);
  const [managers, setManagers] = useState([]);

  useEffect(() => {
    let isCancelled = false;
    const getManagers = async () => {
      try {
        const result = await axios.get(`${baseURL}/users/employeesname`, {
          withCredentials: true,
        });
        if (!isCancelled) {
          setManagers(result.data.data || result.data.recordsets?.[0] || result.data || []);
        }
      } catch (err) {
        console.error("Error in fetching managers: ", err);
      }
    };

    getManagers();
    return () => {
      isCancelled = true;
    };
  }, []);

  const currentUserId = user?.id || user?.ID || user?.employeeId || user?.EMPLOYEE_ID;

  // Filter out any user who has already signed or is already assigned to this document
  const alreadySignedOrAssignedIds = useMemo(() => {
    const ids = new Set();
    if (currentUserId) {
      ids.add(currentUserId);
    }
    if (managerData) {
      if (managerData.createdById && (managerData.signedByUploader || managerData.SIGNED_BY_UPLOADER)) {
        ids.add(managerData.createdById);
      }
      if (managerData.EMPLOYEE_ID && (managerData.signedByUploader || managerData.SIGNED_BY_UPLOADER)) {
        ids.add(managerData.EMPLOYEE_ID);
      }
      if (Array.isArray(managerData.signatureLogs)) {
        managerData.signatureLogs.forEach((log) => {
          if (log.employeeId) ids.add(log.employeeId);
          if (log.EMPLOYEE_ID) ids.add(log.EMPLOYEE_ID);
        });
      }
    }
    return ids;
  }, [currentUserId, managerData]);

  const eligibleManagers = useMemo(() => {
    return managers.filter((m) => {
      const id = m.EMPLOYEE_ID || m.id;
      return id && !alreadySignedOrAssignedIds.has(id);
    });
  }, [managers, alreadySignedOrAssignedIds]);

  useEffect(() => {
    const defaultId = managerData?.MANAGER_ID || managerData?.managerId || user?.MANAGER_ID || user?.managerId;
    if (defaultId && !alreadySignedOrAssignedIds.has(defaultId)) {
      setSelectedManagerId(defaultId);
    } else {
      setSelectedManagerId("");
    }
  }, [managerData, user, alreadySignedOrAssignedIds]);

  const onSubmit = () => {
    if (!selectedManagerId) {
      setError(true);
    } else {
      handleSubmit(selectedManagerId);
      setError(false);
    }
  };

  const handleChange = (e) => {
    setSelectedManagerId(e.target.value);
    setError(false);
  };

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      maxWidth="xs"
      fullWidth
      PaperProps={{ sx: { borderRadius: 3, p: 1 } }}
    >
      <DialogTitle sx={{ pb: 1 }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          <SendIcon color="primary" />
          <Typography variant="h6" fontWeight={700}>
            Forward to Next Signer
          </Typography>
        </Box>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          This document requires additional sign-offs. Select the person who will sign next:
        </Typography>
      </DialogTitle>

      <DialogContent sx={{ pt: 1.5 }}>
        <FormControl fullWidth error={error} size="small" required>
          <InputLabel>Person Who Will Sign Next</InputLabel>
          <Select
            value={selectedManagerId || ""}
            onChange={handleChange}
            label="Person Who Will Sign Next"
          >
            <MenuItem value="" disabled>
              Select Next Signer
            </MenuItem>
            {eligibleManagers.length === 0 ? (
              <MenuItem value="" disabled>
                No other eligible signers available
              </MenuItem>
            ) : (
              eligibleManagers.map((manager) => (
                <MenuItem
                  key={manager.EMPLOYEE_ID || manager.id}
                  value={manager.EMPLOYEE_ID || manager.id}
                >
                  {manager.NAME || manager.name} ({manager.EMAIL || manager.email || "Staff"})
                </MenuItem>
              ))
            )}
          </Select>
          {error && (
            <Typography variant="caption" color="error" sx={{ mt: 0.5 }}>
              Please select the person who will sign next
            </Typography>
          )}
        </FormControl>
      </DialogContent>

      <DialogActions sx={{ p: 2, pt: 1 }}>
        <Button onClick={handleClose} color="inherit">
          Cancel
        </Button>
        <Button
          onClick={onSubmit}
          variant="contained"
          disabled={!selectedManagerId}
          startIcon={<SendIcon sx={{ fontSize: 16 }} />}
          sx={{ fontWeight: 700 }}
        >
          Forward to Next Signer
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default SelectManager;
