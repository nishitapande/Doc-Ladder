import axios from "axios";
import React, { useEffect, useState, useCallback } from "react";
import { baseURL } from "../baseURL";
import { Box, Button, Card, Typography, Chip, CircularProgress } from "@mui/material";
import DrawIcon from "@mui/icons-material/Draw";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import DigitalSignature from "./DigitalSignature";

const DisplaySignature = () => {
  const [imageSrc, setImageSrc] = useState("");
  const [hasSignature, setHasSignature] = useState(false);
  const [loading, setLoading] = useState(true);
  const [showUploadForm, setShowUploadForm] = useState(false);
  const [formProp, setFormProp] = useState(0);

  const fetchSignature = useCallback(async () => {
    try {
      setLoading(true);
      const response = await axios.get(
        `${baseURL}/digitalsignatures/getSignature`,
        {
          responseType: "arraybuffer",
          withCredentials: true,
        }
      );
      if (response.status !== 200) {
        throw new Error("Failed to fetch signature");
      }

      const base64toString = arrayBufferToBase64(response.data);
      setImageSrc(`data:image/png;base64,${base64toString}`);
      setHasSignature(true);
    } catch (error) {
      setImageSrc("");
      setHasSignature(false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSignature();
  }, [fetchSignature]);

  const arrayBufferToBase64 = (buffer) => {
    let binary = "";
    let bytes = new Uint8Array(buffer);
    for (let i = 0; i < bytes.byteLength; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return window.btoa(binary);
  };

  const handleEditClick = () => {
    setShowUploadForm(true);
    setFormProp(hasSignature ? 1 : 0);
  };

  const handleCancelEdit = () => {
    setShowUploadForm(false);
    fetchSignature();
  };

  return (
    <Card
      sx={{
        p: 4,
        borderRadius: 3,
        boxShadow: "0 2px 8px rgba(0,0,0,0.06)",
        border: "1px solid #e2e8f0",
        maxWidth: 640,
        mx: "auto",
      }}
    >
      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 3 }}>
        <Box>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            <Typography variant="h6" fontWeight={700} color="#0f172a">
              Digital Signature
            </Typography>
            {hasSignature && !showUploadForm && (
              <Chip
                icon={<CheckCircleOutlineIcon sx={{ fontSize: 16 }} />}
                label="Active"
                color="success"
                size="small"
                sx={{ height: 22, fontSize: "11px", fontWeight: 700 }}
              />
            )}
          </Box>
          <Typography variant="body2" color="text.secondary">
            Used to stamp signed PDF vouchers and document approval steps
          </Typography>
        </Box>

        {!showUploadForm && hasSignature && (
          <Button
            variant="outlined"
            size="small"
            onClick={handleEditClick}
            sx={{ fontWeight: 600, textTransform: "none", borderRadius: 2 }}
          >
            Replace Signature
          </Button>
        )}
      </Box>

      {loading ? (
        <Box sx={{ display: "flex", justifyContent: "center", py: 6 }}>
          <CircularProgress size={28} />
        </Box>
      ) : showUploadForm ? (
        <DigitalSignature onCancel={handleCancelEdit} formProp={formProp} />
      ) : hasSignature ? (
        <Box
          sx={{
            p: 3,
            backgroundColor: "#f8fafc",
            borderRadius: 2,
            border: "1px dashed #cbd5e1",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            minHeight: 180,
          }}
        >
          <img
            src={imageSrc}
            alt="Digital Signature"
            style={{
              maxWidth: "100%",
              maxHeight: "180px",
              objectFit: "contain",
            }}
          />
        </Box>
      ) : (
        <Box
          sx={{
            p: 4,
            textAlign: "center",
            backgroundColor: "#f8fafc",
            borderRadius: 2,
            border: "1px dashed #cbd5e1",
          }}
        >
          <DrawIcon sx={{ fontSize: 44, color: "#94a3b8", mb: 1.5 }} />
          <Typography variant="subtitle1" fontWeight={700} color="#334155" sx={{ mb: 0.5 }}>
            No Signature Uploaded Yet
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2.5, maxWidth: 360, mx: "auto" }}>
            Upload an image of your signature (PNG or JPG with transparent/white background) to enable single-click document signing.
          </Typography>
          <Button
            variant="contained"
            onClick={handleEditClick}
            sx={{ fontWeight: 600, textTransform: "none" }}
          >
            Upload Signature Now
          </Button>
        </Box>
      )}
    </Card>
  );
};

export default DisplaySignature;
