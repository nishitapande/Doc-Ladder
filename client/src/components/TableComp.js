import React from "react";
import {
  Button,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Box,
  Typography,
} from "@mui/material";
import { Link as RouterLink } from "react-router-dom";
import VisibilityIcon from "@mui/icons-material/Visibility";
import InboxIcon from "@mui/icons-material/Inbox";

const TableComp = ({ data = [] }) => {
  const formatDate = (val) => {
    if (!val) return "—";
    const d = new Date(val);
    return isNaN(d)
      ? String(val)
      : d.toLocaleDateString(undefined, {
          year: "numeric",
          month: "short",
          day: "numeric",
        });
  };

  return (
    <TableContainer
      component={Paper}
      elevation={0}
      sx={{
        borderRadius: 3,
        border: "1px solid #e2e8f0",
        overflow: "hidden",
        backgroundColor: "#ffffff",
        boxShadow: "0 1px 3px rgba(0, 0, 0, 0.04), 0 1px 2px rgba(0, 0, 0, 0.02)",
      }}
    >
      <Table sx={{ minWidth: 650 }}>
        <TableHead>
          <TableRow sx={{ backgroundColor: "#f8fafc" }}>
            <TableCell sx={{ width: 70, py: 1.5, fontWeight: 700 }}>#</TableCell>
            <TableCell sx={{ py: 1.5, fontWeight: 700 }}>File Name</TableCell>
            <TableCell sx={{ py: 1.5, fontWeight: 700 }}>Created Date</TableCell>
            <TableCell sx={{ py: 1.5, fontWeight: 700 }}>Created By</TableCell>
            <TableCell sx={{ py: 1.5, fontWeight: 700 }}>Remarks</TableCell>
            <TableCell align="right" sx={{ py: 1.5, fontWeight: 700, pr: 3 }}>
              Action
            </TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {data.length === 0 ? (
            <TableRow>
              <TableCell colSpan={6} align="center" sx={{ py: 6 }}>
                <Box
                  sx={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 1,
                  }}
                >
                  <InboxIcon sx={{ fontSize: 44, color: "#cbd5e1" }} />
                  <Typography variant="subtitle1" fontWeight={600} color="text.secondary">
                    No documents found
                  </Typography>
                </Box>
              </TableCell>
            </TableRow>
          ) : (
            data.map((item, index) => (
              <TableRow
                key={item.FILE_ID || item.id || index}
                sx={{
                  transition: "background-color 0.15s ease",
                  "&:hover": { backgroundColor: "#f8fafc" },
                }}
              >
                <TableCell sx={{ color: "#94a3b8", fontWeight: 600, fontSize: "0.8125rem" }}>
                  {index + 1}
                </TableCell>
                <TableCell sx={{ fontWeight: 600, color: "#0f172a" }}>
                  {item.FILE_NAME || item.fileName}
                </TableCell>
                <TableCell sx={{ fontSize: "0.8125rem", color: "#475569" }}>
                  {formatDate(item.CREATED_ON || item.createdAt)}
                </TableCell>
                <TableCell sx={{ color: "#475569" }}>
                  {item.NAME || item.creatorName || "—"}
                </TableCell>
                <TableCell sx={{ color: "#64748b", fontSize: "0.8125rem" }}>
                  {item.REMARKS || item.remarks || item.REAMRKS || "—"}
                </TableCell>
                <TableCell align="right" sx={{ pr: 3 }}>
                  <Button
                    size="small"
                    variant="outlined"
                    color="primary"
                    startIcon={<VisibilityIcon sx={{ fontSize: 16 }} />}
                    component={RouterLink}
                    to={`/viewpdf/${item.FILE_ID || item.id}`}
                    sx={{ fontSize: "12px", py: 0.5, px: 1.2, borderRadius: "6px" }}
                  >
                    View
                  </Button>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </TableContainer>
  );
};

export default TableComp;
