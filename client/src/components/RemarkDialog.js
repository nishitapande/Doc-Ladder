import React, { useState } from "react";
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  TextField,
  Typography,
  Box,
} from "@mui/material";
import CancelOutlinedIcon from "@mui/icons-material/CancelOutlined";

const RemarkDialog = ({ open, handleClose, handleSubmit }) => {
  const [remarks, setRemarks] = useState("");
  const [error, setError] = useState(false);

  const maxLength = 500;

  const onSubmit = () => {
    if (remarks.trim() === "") {
      setError(true);
    } else {
      handleSubmit(remarks);
      setRemarks("");
      setError(false);
    }
  };

  const handleChange = (e) => {
    const newValue = e.target.value;
    if (newValue.length <= maxLength) {
      setRemarks(newValue);
      setError(false);
    }
  };

  const onCancel = () => {
    setRemarks("");
    setError(false);
    handleClose();
  };

  return (
    <Dialog
      open={open}
      onClose={onCancel}
      maxWidth="xs"
      fullWidth
      PaperProps={{ sx: { borderRadius: 3, p: 1 } }}
    >
      <DialogTitle sx={{ pb: 1 }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          <CancelOutlinedIcon color="error" />
          <Typography variant="h6" fontWeight={700}>
            Decline Document
          </Typography>
        </Box>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          Provide the reason for declining or describe required revisions.
        </Typography>
      </DialogTitle>

      <DialogContent sx={{ pt: 1 }}>
        <TextField
          autoFocus
          multiline
          rows={4}
          label="Decline Reason / Revision Notes"
          placeholder="e.g. Budget exceeds approved departmental ceiling. Please revise item 4..."
          fullWidth
          variant="outlined"
          value={remarks}
          onChange={handleChange}
          error={error}
          required
          helperText={error ? "Remarks field is required" : `${remarks.length} / ${maxLength}`}
        />
      </DialogContent>

      <DialogActions sx={{ p: 2, pt: 1 }}>
        <Button onClick={onCancel} color="inherit">
          Cancel
        </Button>
        <Button
          onClick={onSubmit}
          variant="contained"
          color="error"
          disabled={!remarks.trim()}
          sx={{ fontWeight: 700 }}
        >
          Confirm Decline
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default RemarkDialog;
