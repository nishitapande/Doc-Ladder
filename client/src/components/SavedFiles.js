import React, { useCallback, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { baseURL } from "../baseURL";
import ReusableTable from "./ReusableTable";
import SearchBar from "./SearchBar";
import SelectManager from "./SelectManager";
import { useNotification } from "../context/NotificationContext";

const columns = [
  {
    id: "FILE_NAME",
    label: "File Name",
  },
  {
    id: "VOUCHER_NAME",
    label: "Voucher Type",
  },
  {
    id: "CREATED_ON",
    label: "Created On",
  },
  {
    id: "REMARKS",
    label: "Remarks",
  },
];

const SavedFiles = () => {
  const [data, setData] = useState([]);
  const [managerDialogOpen, setManagerDialogOpen] = useState(false);
  const [signaturesRequired, setSignaturesRequired] = useState(0);
  const [selectedRow, setSelectedRow] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const { notify, confirm } = useNotification();
  const navigate = useNavigate();
  const refreshData = useCallback(() => {
    setRefreshKey((prevKey) => prevKey + 1);
  }, []);

  const handleOpenManagerDialog = (row) => {
    setSelectedRow(row);
    setManagerDialogOpen(true);
    setSignaturesRequired(row.SIGNATURES_REQUIRED);
  };

  const handleCloseManagerDialog = () => {
    setManagerDialogOpen(false);
  };

  const handleManagerSubmit = async (manager) => {
    if (!selectedRow) return;

    try {
      const result = await axios.post(
        `${baseURL}/files/sendfile/${selectedRow.FILE_ID}`,
        {
          sendTo: manager,
        },
        {
          withCredentials: true,
        }
      );

      if (result.status === 200) {
        notify.success("Document forwarded for approval successfully!");
        refreshData();
      }
    } catch (error) {
      console.log("Error in sending file to manager: ", error);
      notify.error("Error in forwarding file. Please try again later");
    }

    handleCloseManagerDialog();
  };
  const actions = [
    {
      label: "View",
      color: "Blue",
      handler: (row) => navigate(`/viewpdf/${row.FILE_ID}`),
    },
    {
      label: "Sign",
      color: "Blue",
      disabled: (row) => row.SIGNED_BY_UPLOADER === true,
      handler: async (row) => {
        try {
          const result = await axios.patch(`${baseURL}/files/${row.FILE_ID}`, {}, { withCredentials: true });
          if (result.status === 200) {
            notify.success("Document signed successfully!");
            refreshData();
          }
        } catch (err) {
          notify.error("Failed to sign document: " + (err.response?.data?.message || err.message));
        }
      },
    },
    {
      label: "Send",
      color: "Blue",
      disabled: (row) => row.SIGNED_BY_UPLOADER === false,
      handler: (row) => handleOpenManagerDialog(row),
    },
    {
      label: "Delete",
      color: "Red",
      handler: async (row) => {
        const ok = await confirm({
          title: "Delete Draft",
          message: `Are you sure you want to delete ${row.FILE_NAME || "this file"}? This action cannot be undone.`,
          confirmText: "Delete Draft",
          severity: "error",
        });
        if (!ok) return;

        try {
          await axios.delete(`${baseURL}/files/deletefile/${row.FILE_ID}`, { withCredentials: true });
          notify.success("Draft deleted successfully");
          refreshData();
        } catch (err) {
          notify.error("Failed to delete draft: " + (err.response?.data?.message || err.message));
        }
      },
    },
  ];

  const conditionalActions = (row) => {
    const availableActions = [];
    availableActions.push("View");
    availableActions.push("Sign");
    availableActions.push("Send");
    availableActions.push("Delete");

    return availableActions;
  };
  return (
    <div>
      <SearchBar
        endpoint={`${baseURL}/files/savedfiles`}
        setData={setData}
        filterKeys={["FILE_NAME", "VOUCHER_NAME"]}
        placeholder="Search File name or voucher"
        refreshKey={refreshKey}
      />
      <ReusableTable
        columns={columns}
        rows={data}
        actions={actions}
        conditionalActions={conditionalActions}
      />
      <SelectManager
        open={managerDialogOpen}
        handleClose={handleCloseManagerDialog}
        handleSubmit={handleManagerSubmit}
        signaturesRequired={signaturesRequired}
      />
    </div>
  );
};

export default SavedFiles;
