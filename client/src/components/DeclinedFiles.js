import axios from "axios";
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { baseURL } from "../baseURL";
import SearchBar from "./SearchBar";
import ReusableTable from "./ReusableTable";
import { useNotification } from "../context/NotificationContext";

const columns = [
  { id: "FILE_NAME", label: "File Name" },
  { id: "VOUCHER_NAME", label: "Voucher Type" },
  { id: "PERSON_WHO_DECLINED", label: "Declined By" },
  { id: "REMARKS", label: "Remarks" },
];

const DeclinedFiles = () => {
  const [data, setData] = useState([]);
  const { notify, confirm } = useNotification();
  const navigate = useNavigate();
  const actions = [
    {
      label: "View",
      color: "Blue",
      handler: (row) => navigate(`/viewpdf/${row.FILE_ID}`),
    },
    {
      label: "Delete",
      color: "Red",
      handler: async (row) => {
        const ok = await confirm({
          title: "Delete Declined File",
          message: `Are you sure you want to remove ${row.FILE_NAME || "this file"}?`,
          confirmText: "Delete",
          severity: "error",
        });
        if (!ok) return;

        try {
          const res = await axios.delete(
            `${baseURL}/files/deletefile/${row.FILE_ID}`,
            { withCredentials: true }
          );
          if (res.status === 200) {
            notify.success("File deleted successfully");
            setData(data.filter((item) => item.FILE_ID !== row.FILE_ID));
          }
        } catch (err) {
          notify.error("Failed to delete file: " + (err.response?.data?.message || err.message));
        }
      },
    },
  ];

  const conditionalActions = (row) => {
    const availableActions = [];
    availableActions.push("View");
    availableActions.push("Delete");
    return availableActions;
  };

  return (
    <div>
      <SearchBar
        endpoint={`${baseURL}/files/declinedfiles`}
        setData={setData}
        filterKeys={["FILE_NAME", "VOUCHER_NAME", "PERSON_WHO_DECLINED"]}
        placeholder="Search Departments"
      />
      <ReusableTable
        columns={columns}
        rows={data}
        actions={actions}
        conditionalActions={conditionalActions}
      />
    </div>
  );
};

export default DeclinedFiles;
