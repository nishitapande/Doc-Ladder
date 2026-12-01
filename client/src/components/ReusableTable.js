import React from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Button,
  Paper,
  Box,
  Typography,
  Chip,
} from "@mui/material";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import CancelIcon from "@mui/icons-material/Cancel";
import VisibilityIcon from "@mui/icons-material/Visibility";
import InboxIcon from "@mui/icons-material/Inbox";

const ReusableTable = ({ columns = [], rows = [], actions = [], conditionalActions }) => {
  const getActionConfig = (label) => {
    switch (label?.toLowerCase()) {
      case "approve":
        return {
          color: "success",
          variant: "contained",
          icon: <CheckCircleIcon sx={{ fontSize: 16 }} />,
        };
      case "decline":
        return {
          color: "error",
          variant: "outlined",
          icon: <CancelIcon sx={{ fontSize: 16 }} />,
        };
      case "view":
        return {
          color: "primary",
          variant: "outlined",
          icon: <VisibilityIcon sx={{ fontSize: 16 }} />,
        };
      case "delete":
        return {
          color: "error",
          variant: "outlined",
        };
      case "edit":
        return {
          color: "primary",
          variant: "outlined",
        };
      default:
        return {
          color: "primary",
          variant: "contained",
        };
    }
  };

  const formatCellValue = (val, colId) => {
    if (val === null || val === undefined || val === "") {
      return <Typography variant="caption" color="text.secondary">—</Typography>;
    }

    // Format ISO date strings
    if (
      typeof val === "string" &&
      (colId.toLowerCase().includes("date") ||
        colId.toLowerCase().includes("created") ||
        colId.toLowerCase().includes("at")) &&
      val.length >= 10 &&
      !isNaN(Date.parse(val))
    ) {
      const d = new Date(val);
      return (
        <Typography variant="body2" sx={{ fontSize: "0.8125rem", color: "#334155" }}>
          {d.toLocaleDateString(undefined, {
            year: "numeric",
            month: "short",
            day: "numeric",
          })}
        </Typography>
      );
    }

    // Format boolean or status
    if (typeof val === "boolean") {
      return (
        <Chip
          label={val ? "Yes" : "No"}
          size="small"
          color={val ? "success" : "default"}
          sx={{ height: 20, fontSize: "11px", fontWeight: 600 }}
        />
      );
    }

    return String(val);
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
            {columns.map((column) => (
              <TableCell key={column.id} sx={{ py: 1.5, fontWeight: 700 }}>
                {column.label}
              </TableCell>
            ))}
            <TableCell align="right" sx={{ py: 1.5, fontWeight: 700, pr: 3 }}>
              Actions
            </TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.length === 0 ? (
            <TableRow>
              <TableCell colSpan={columns.length + 2} align="center" sx={{ py: 6 }}>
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
                    No records found
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ fontSize: "13px" }}>
                    There are no documents or entries to display at this time.
                  </Typography>
                </Box>
              </TableCell>
            </TableRow>
          ) : (
            rows.map((row, index) => {
              const activeActionLabels = conditionalActions
                ? conditionalActions(row)
                : actions.map((a) => a.label);

              return (
                <TableRow
                  key={row.id || row.FILE_ID || index}
                  sx={{
                    transition: "background-color 0.15s ease",
                    "&:hover": { backgroundColor: "#f8fafc" },
                  }}
                >
                  <TableCell sx={{ color: "#94a3b8", fontWeight: 600, fontSize: "0.8125rem" }}>
                    {index + 1}
                  </TableCell>
                  {columns.map((column) => (
                    <TableCell key={column.id} sx={{ fontWeight: 500 }}>
                      {formatCellValue(row[column.id], column.id)}
                    </TableCell>
                  ))}

                  <TableCell align="right" sx={{ pr: 3, whiteSpace: "nowrap" }}>
                    <Box sx={{ display: "inline-flex", gap: 1, justifyContent: "flex-end" }}>
                      {activeActionLabels.map((actionLabel, i) => {
                        const action = actions.find((a) => a.label === actionLabel);
                        const isDisabled = action?.disabled ? action.disabled(row) : false;
                        const config = getActionConfig(actionLabel);

                        return (
                          <Button
                            key={i}
                            size="small"
                            variant={config.variant}
                            color={config.color}
                            startIcon={config.icon}
                            disabled={isDisabled}
                            onClick={() => !isDisabled && action?.handler(row)}
                            sx={{
                              fontSize: "12px",
                              py: 0.5,
                              px: 1.2,
                              borderRadius: "6px",
                            }}
                          >
                            {actionLabel}
                          </Button>
                        );
                      })}
                    </Box>
                  </TableCell>
                </TableRow>
              );
            })
          )}
        </TableBody>
      </Table>
    </TableContainer>
  );
};

export default ReusableTable;
