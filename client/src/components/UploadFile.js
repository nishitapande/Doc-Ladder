import React, { useContext, useEffect, useState } from "react";
import {
  Box,
  Card,
  Grid,
  FormControl,
  InputLabel,
  Typography,
  FormHelperText,
  Radio,
  FormLabel,
  RadioGroup,
  FormControlLabel,
  TextField,
  Button,
  Select,
  MenuItem,
  CircularProgress,
  Alert,
} from "@mui/material";
import CloudUploadIcon from "@mui/icons-material/CloudUpload";
import PictureAsPdfIcon from "@mui/icons-material/PictureAsPdf";
import CloseIcon from "@mui/icons-material/Close";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import axios from "axios";

import { baseURL } from "../baseURL";
import AuthContext from "../Context";

const UploadFile = () => {
  const { user } = useContext(AuthContext);
  const userDeptId = user?.DEPARTMENT_ID || user?.departmentId || "";
  const userManagerId = user?.MANAGER_ID || user?.managerId || "";

  const [file, setFile] = useState(null);
  const [fileName, setFileName] = useState("");
  const [departments, setDepartments] = useState([]);
  const [vouchers, setVouchers] = useState([]);
  const [voucherId, setVoucherId] = useState("");
  const [departemntId, setDepartmentId] = useState(userDeptId);
  const [remarks, setRemarks] = useState("");
  const [errors, setErrors] = useState({});
  const [fileUploadValue, setFileUploadValue] = useState(3); // default to Sign & Forward
  const [sendToEmployeeId, setSendToEmployeeId] = useState(userManagerId);
  const [managers, setManagers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [isDragOver, setIsDragOver] = useState(false);

  useEffect(() => {
    if (userDeptId && !departemntId) {
      setDepartmentId(userDeptId);
    }
    if (userManagerId && !sendToEmployeeId) {
      setSendToEmployeeId(userManagerId);
    }
  }, [userDeptId, userManagerId, departemntId, sendToEmployeeId]);

  useEffect(() => {
    let isCancelled = false;

    const getDepartments = async () => {
      try {
        const res = await axios.get(`${baseURL}/departments/alldepartments`, {
          withCredentials: true,
        });
        const depts = res.data.data || res.data.recordsets?.[0] || res.data || [];
        if (!isCancelled) {
          setDepartments(depts);
          if (!departemntId && depts.length > 0) {
            setDepartmentId(userDeptId || depts[0].DEPARTMENT_ID || depts[0].id);
          }
        }
      } catch (error) {
        console.error(error);
      }
    };

    const getVouchers = async () => {
      try {
        const res = await axios.get(`${baseURL}/vouchers/getvouchers`, {
          withCredentials: true,
        });
        if (!isCancelled) {
          setVouchers(res.data.data || res.data.recordsets?.[0] || res.data || []);
        }
      } catch (error) {
        console.error(error);
      }
    };

    const getManagers = async () => {
      try {
        const res = await axios.get(`${baseURL}/users/employeesname`, {
          withCredentials: true,
        });
        if (!isCancelled) {
          setManagers(res.data.data || res.data.recordsets?.[0] || res.data || []);
        }
      } catch (error) {
        console.error(error);
      }
    };

    getDepartments();
    getVouchers();
    getManagers();

    return () => {
      isCancelled = true;
    };
  }, [userDeptId, departemntId]);

  const validateForm = () => {
    let errs = {};
    if (!file) errs.file = "Please select a PDF document";
    if (!fileName) errs.fileName = "Document name is required";
    if (!departemntId) errs.departmentId = "Please select a department";
    if (!voucherId) errs.voucherId = "Please select a voucher type";
    if (fileUploadValue === 0) errs.fileUploadValue = "Upload action is required";
    if (fileUploadValue === 3 && !sendToEmployeeId)
      errs.sendToEmployeeId = "Please select a recipient manager";
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const uploadFileHandler = async (e) => {
    e.preventDefault();
    setSuccessMessage("");
    if (!validateForm()) return;

    setLoading(true);
    const formData = new FormData();
    formData.append("file", file);
    formData.append("fileName", fileName);
    formData.append("departmentId", departemntId);
    formData.append("voucherId", voucherId);
    formData.append("remarks", remarks);
    formData.append("fileUploadValue", parseInt(fileUploadValue, 10));
    if (fileUploadValue === 3 && sendToEmployeeId) {
      formData.append("sendFileTo", sendToEmployeeId);
    }

    try {
      const res = await axios.post(`${baseURL}/files/uploadfile`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
        withCredentials: true,
      });

      if (res.status === 200 || res.status === 201) {
        setSuccessMessage("Document uploaded and initiated into approval ladder successfully!");
        setFile(null);
        setFileName("");
        setVoucherId("");
        setRemarks("");
        setErrors({});
      }
    } catch (error) {
      console.error(error);
      const msg =
        error.response?.data?.message ||
        error.response?.data?.error ||
        "Failed to upload document";
      setErrors({ form: msg });
    } finally {
      setLoading(false);
    }
  };

  const handleFileSelection = (selectedFile) => {
    if (selectedFile) {
      if (selectedFile.type !== "application/pdf" && !selectedFile.name.endsWith(".pdf")) {
        setErrors({ file: "Only PDF documents are supported" });
        return;
      }
      setFile(selectedFile);
      setFileName(selectedFile.name.replace(/\.pdf$/i, ""));
      setErrors((prev) => ({ ...prev, file: null }));
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileSelection(e.dataTransfer.files[0]);
    }
  };

  return (
    <Card sx={{ p: 4, borderRadius: 3 }}>
      {successMessage && (
        <Alert severity="success" sx={{ mb: 3 }} icon={<CheckCircleIcon />}>
          {successMessage}
        </Alert>
      )}

      {errors.form && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {errors.form}
        </Alert>
      )}

      <form onSubmit={uploadFileHandler}>
        <Grid container spacing={3}>
          {/* DRAG AND DROP ZONE */}
          <Grid item xs={12}>
            <Box
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragOver(true);
              }}
              onDragLeave={() => setIsDragOver(false)}
              onDrop={handleDrop}
              sx={{
                border: "2px dashed",
                borderColor: isDragOver ? "#2563eb" : errors.file ? "#ef4444" : "#cbd5e1",
                backgroundColor: isDragOver ? "#eff6ff" : "#f8fafc",
                borderRadius: 3,
                p: 4,
                textAlign: "center",
                cursor: "pointer",
                transition: "all 0.2s ease",
                position: "relative",
                "&:hover": {
                  borderColor: "#2563eb",
                  backgroundColor: "#eff6ff",
                },
              }}
            >
              <input
                type="file"
                accept=".pdf,application/pdf"
                id="pdf-file-input"
                style={{
                  position: "absolute",
                  top: 0,
                  left: 0,
                  width: "100%",
                  height: "100%",
                  opacity: 0,
                  cursor: "pointer",
                }}
                onChange={(e) => handleFileSelection(e.target.files[0])}
              />

              {file ? (
                <Box sx={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 2 }}>
                  <PictureAsPdfIcon sx={{ fontSize: 40, color: "#ef4444" }} />
                  <Box sx={{ textAlign: "left" }}>
                    <Typography variant="subtitle1" fontWeight={700}>
                      {file.name}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {(file.size / (1024 * 1024)).toFixed(2)} MB • Ready to upload
                    </Typography>
                  </Box>
                  <Button
                    size="small"
                    variant="text"
                    color="inherit"
                    onClick={(e) => {
                      e.preventDefault();
                      setFile(null);
                      setFileName("");
                    }}
                    sx={{ minWidth: "auto", p: 0.5, ml: 2, zIndex: 2 }}
                  >
                    <CloseIcon fontSize="small" />
                  </Button>
                </Box>
              ) : (
                <Box sx={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 1 }}>
                  <CloudUploadIcon sx={{ fontSize: 48, color: "#94a3b8" }} />
                  <Typography variant="subtitle1" fontWeight={700}>
                    Click or drag PDF here to upload
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Supports high-resolution PDF documents up to 25 MB
                  </Typography>
                </Box>
              )}
            </Box>
            {errors.file && (
              <FormHelperText error sx={{ mt: 1, ml: 1 }}>
                {errors.file}
              </FormHelperText>
            )}
          </Grid>

          {/* DOCUMENT NAME */}
          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              size="small"
              label="Document Title"
              value={fileName}
              onChange={(e) => setFileName(e.target.value)}
              error={!!errors.fileName}
              helperText={errors.fileName}
              required
            />
          </Grid>

          {/* VOUCHER / DOCUMENT TYPE */}
          <Grid item xs={12} sm={6}>
            <FormControl fullWidth size="small" error={!!errors.voucherId} required>
              <InputLabel>Voucher / Document Type</InputLabel>
              <Select
                value={voucherId}
                label="Voucher / Document Type"
                onChange={(e) => setVoucherId(e.target.value)}
              >
                <MenuItem value="" disabled>
                  Select Document Voucher
                </MenuItem>
                {vouchers.map((v) => (
                  <MenuItem key={v.VOUCHER_ID || v.id} value={v.VOUCHER_ID || v.id}>
                    {v.VOUCHER_NAME || v.name} ({v.SIGNATURES_REQUIRED || v.signaturesRequired || 1} sigs)
                  </MenuItem>
                ))}
              </Select>
              {errors.voucherId && <FormHelperText>{errors.voucherId}</FormHelperText>}
            </FormControl>
          </Grid>

          {/* DEPARTMENT */}
          <Grid item xs={12} sm={6}>
            <FormControl fullWidth size="small" error={!!errors.departmentId} required>
              <InputLabel>Department</InputLabel>
              <Select
                value={departemntId}
                label="Department"
                onChange={(e) => setDepartmentId(e.target.value)}
              >
                <MenuItem value="" disabled>
                  Select Department
                </MenuItem>
                {departments.map((d) => (
                  <MenuItem key={d.DEPARTMENT_ID || d.id} value={d.DEPARTMENT_ID || d.id}>
                    {d.DEPARTMENT_NAME || d.name}
                  </MenuItem>
                ))}
              </Select>
              {errors.departmentId && <FormHelperText>{errors.departmentId}</FormHelperText>}
            </FormControl>
          </Grid>

          {/* RECIPIENT (IF SIGN & FORWARD) */}
          {fileUploadValue === 3 && (
            <Grid item xs={12} sm={6}>
              <FormControl fullWidth size="small" error={!!errors.sendToEmployeeId} required>
                <InputLabel>Forward to Next Signer</InputLabel>
                <Select
                  value={sendToEmployeeId}
                  label="Forward to Next Signer"
                  onChange={(e) => setSendToEmployeeId(e.target.value)}
                >
                  <MenuItem value="" disabled>
                    Select Next Signer
                  </MenuItem>
                  {managers
                    .filter((m) => {
                      const uid = user?.id || user?.ID || user?.employeeId || user?.EMPLOYEE_ID;
                      return (m.EMPLOYEE_ID || m.id) !== uid;
                    })
                    .map((m) => (
                      <MenuItem key={m.EMPLOYEE_ID || m.id} value={m.EMPLOYEE_ID || m.id}>
                        {m.NAME || m.name} ({m.EMAIL || m.email || "Staff"})
                      </MenuItem>
                    ))}
                </Select>
                {errors.sendToEmployeeId && (
                  <FormHelperText>{errors.sendToEmployeeId}</FormHelperText>
                )}
              </FormControl>
            </Grid>
          )}

          {/* REMARKS */}
          <Grid item xs={12}>
            <TextField
              fullWidth
              multiline
              rows={3}
              label="Remarks / Submission Note (Optional)"
              placeholder="Add review notes, budget code, or urgency details..."
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
            />
          </Grid>

          {/* UPLOAD ACTION OPTIONS */}
          <Grid item xs={12}>
            <FormControl component="fieldset">
              <FormLabel component="legend" sx={{ fontWeight: 700, fontSize: "0.875rem", mb: 1 }}>
                Workflow Action
              </FormLabel>
              <RadioGroup
                row
                value={fileUploadValue}
                onChange={(e) => setFileUploadValue(parseInt(e.target.value, 10))}
              >
                <FormControlLabel
                  value={1}
                  control={<Radio size="small" />}
                  label="Save as Draft (No sign-off)"
                />
                <FormControlLabel
                  value={2}
                  control={<Radio size="small" />}
                  label="Sign & Save Locally"
                />
                <FormControlLabel
                  value={3}
                  control={<Radio size="small" />}
                  label="Sign & Forward to Ladder"
                />
              </RadioGroup>
            </FormControl>
          </Grid>

          {/* SUBMIT BUTTON */}
          <Grid item xs={12}>
            <Button
              type="submit"
              variant="contained"
              size="large"
              disabled={loading || !file || !voucherId || !fileName}
              startIcon={loading ? <CircularProgress size={20} color="inherit" /> : <CloudUploadIcon />}
              sx={{ px: 4, py: 1.2, fontWeight: 700 }}
            >
              {loading ? "Processing Document..." : "Submit to Document Ladder"}
            </Button>
          </Grid>
        </Grid>
      </form>
    </Card>
  );
};

export default UploadFile;
