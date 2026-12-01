import React, { useEffect, useState } from "react";
import { Box, Stack, Typography, Button, Alert } from "@mui/material";
import CloudUploadIcon from "@mui/icons-material/CloudUpload";
import axios from "axios";
import { baseURL } from "../baseURL";

const DigitalSignature = ({ onCancel, formProp }) => {
  const [file, setFile] = useState(null);
  const [fileName, setFileName] = useState("");
  const [imageURL, setImageURL] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    return () => {
      if (imageURL) {
        URL.revokeObjectURL(imageURL);
      }
    };
  }, [imageURL]);

  const handleFileChange = (event) => {
    const selectedFile = event.target.files[0];
    if (selectedFile) {
      if (!selectedFile.type.startsWith("image/")) {
        setError("Please select a valid image file (PNG, JPG, or SVG)");
        return;
      }
      setError("");
      setFile(selectedFile);
      setFileName(selectedFile.name);
      const url = URL.createObjectURL(selectedFile);
      setImageURL(url);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!file) {
      setError("Please select an image file to upload");
      return;
    }
    setError("");
    setSubmitting(true);

    const formData = new FormData();
    formData.append("file", file);
    formData.append("fileName", fileName);

    try {
      if (formProp === 0) {
        await axios.post(`${baseURL}/digitalsignatures/addsignature`, formData, {
          headers: { "Content-Type": "multipart/form-data" },
          withCredentials: true,
        });
      } else {
        await axios.patch(`${baseURL}/digitalsignatures/editsignature`, formData, {
          headers: { "Content-Type": "multipart/form-data" },
          withCredentials: true,
        });
      }
      onCancel();
    } catch (err) {
      console.error("Error in uploading signature: ", err);
      setError(err.response?.data?.message || "Failed to upload signature. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <Stack spacing={2.5}>
        {error && <Alert severity="error">{error}</Alert>}

        <Box
          sx={{
            textAlign: "center",
            position: "relative",
            border: "2px dashed #93c5fd",
            backgroundColor: "#eff6ff",
            borderRadius: 2,
            p: 3,
            cursor: "pointer",
            transition: "all 0.15s ease",
            "&:hover": {
              borderColor: "#2563eb",
              backgroundColor: "#dbeafe",
            },
          }}
        >
          <input
            accept="image/png, image/jpeg, image/jpg"
            type="file"
            id="file"
            onChange={handleFileChange}
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              width: "100%",
              height: "100%",
              opacity: 0,
              cursor: "pointer",
            }}
          />

          {file ? (
            <Box>
              <Typography variant="subtitle2" fontWeight={700} color="#1e293b">
                Selected: {fileName}
              </Typography>
              {imageURL && (
                <Box
                  sx={{
                    mt: 2,
                    p: 2,
                    backgroundColor: "#ffffff",
                    borderRadius: 1.5,
                    border: "1px solid #e2e8f0",
                    display: "inline-block",
                  }}
                >
                  <img
                    src={imageURL}
                    alt="Preview"
                    style={{
                      maxHeight: "140px",
                      maxWidth: "100%",
                      objectFit: "contain",
                    }}
                  />
                </Box>
              )}
              <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 1 }}>
                Click or drop another file to replace
              </Typography>
            </Box>
          ) : (
            <Box>
              <CloudUploadIcon sx={{ fontSize: 44, color: "#2563eb", mb: 1 }} />
              <Typography variant="subtitle1" fontWeight={700} color="#1e293b">
                Click or Drag to Upload Signature Image
              </Typography>
              <Typography variant="caption" color="text.secondary">
                PNG or JPEG with a clean transparent or white background recommended
              </Typography>
            </Box>
          )}
        </Box>

        <Box sx={{ display: "flex", gap: 1.5, justifyContent: "flex-end", mt: 1 }}>
          <Button
            variant="outlined"
            onClick={onCancel}
            disabled={submitting}
            sx={{ fontWeight: 600, textTransform: "none" }}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="contained"
            disabled={submitting || !file}
            sx={{ fontWeight: 600, textTransform: "none" }}
          >
            {submitting ? "Saving..." : formProp === 0 ? "Save Signature" : "Update Signature"}
          </Button>
        </Box>
      </Stack>
    </form>
  );
};

export default DigitalSignature;
